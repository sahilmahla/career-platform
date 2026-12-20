package httpapi

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/sahilmahla/career-platform/services/api/internal/auth"
	"github.com/sahilmahla/career-platform/services/api/internal/billing"
	"github.com/sahilmahla/career-platform/services/api/internal/config"
	"github.com/sahilmahla/career-platform/services/api/internal/resumes"
	"github.com/sahilmahla/career-platform/services/api/internal/scoring"
	"github.com/sahilmahla/career-platform/services/api/internal/tailoring"
)

// Server bundles dependencies for the HTTP API.
type Server struct {
	cfg     config.Config
	pool    *pgxpool.Pool
	logger  *slog.Logger
	limiter *auth.RateLimiter
}

// NewServer constructs a configured HTTP router with security headers, CORS, and rate limiting.
func NewServer(cfg config.Config, pool *pgxpool.Pool, logger *slog.Logger) http.Handler {
	s := &Server{
		cfg:     cfg,
		pool:    pool,
		logger:  logger,
		limiter: auth.NewRateLimiter(60, time.Minute),
	}

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(30 * time.Second))
	r.Use(middleware.Compress(5))
	r.Use(s.requestLogMiddleware)
	r.Use(s.securityHeaders)
	r.Use(s.corsMiddleware)

	r.Get("/healthz", s.handleHealthz)
	r.Get("/readyz", s.handleReadyz)

	r.Route("/v1", func(v1 chi.Router) {
		// Public read/stateless routes
		v1.Get("/pricing", s.handlePricing)
		v1.Get("/companies/{slug}/public", s.handleGetPublicCompany)
		v1.Get("/jobs", s.handleListPublicJobs)
		v1.Post("/jobs/{id}/report", s.handleReportPublicJob)
		v1.Post("/ats/analyze", s.handleAtsAnalyze)
		v1.Post("/ats/audit", s.handleAtsAudit)
		v1.Post("/tailor", s.handleTailorResume)
		v1.Post("/employer/shortlist", s.handleShortlistBatch)
		v1.Post("/billing/webhooks/paddle", s.handlePaddleWebhook)

		// Auth routes
		v1.Post("/auth/register", s.handleRegister)
		v1.Post("/auth/login", s.handleLogin)
		v1.Post("/auth/logout", s.handleLogout)

		// Authenticated & tenant-scoped B2B routes
		v1.Group(func(authed chi.Router) {
			authed.Use(s.requireAuth)
			authed.Get("/auth/me", s.handleMe)

			authed.Get("/companies", s.handleListCompanies)
			authed.Post("/companies", s.handleCreateCompany)
			authed.Get("/companies/{companyID}/overview", s.handleCompanyOverview)
			authed.Get("/companies/{companyID}/audit-logs", s.handleListCompanyAuditLogs)
			authed.Get("/companies/{companyID}/jobs", s.handleListCompanyJobs)
			authed.Post("/companies/{companyID}/jobs", s.handleCreateCompanyJob)
			authed.Patch("/companies/{companyID}/jobs/{jobID}", s.handleUpdateCompanyJobStatus)
			authed.Get("/companies/{companyID}/applicants", s.handleListCompanyApplicants)
			authed.Patch("/companies/{companyID}/applicants/{applicantID}", s.handleUpdateApplicantStage)
			authed.Put("/companies/{companyID}/applicants/{applicantID}/scorecard", s.handleUpsertScorecard)
			authed.Post("/companies/{companyID}/batches", s.handleEnqueueShortlistBatch)
		})
	})

	return r
}

func (s *Server) requestLogMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		ww := middleware.NewWrapResponseWriter(w, r.ProtoMajor)
		next.ServeHTTP(ww, r)
		s.logger.Info("http_request",
			"request_id", middleware.GetReqID(r.Context()),
			"method", r.Method,
			"path", r.URL.Path,
			"status", ww.Status(),
			"duration_ms", time.Since(start).Milliseconds(),
		)
	})
}

func (s *Server) securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		next.ServeHTTP(w, r)
	})
}

func (s *Server) corsMiddleware(next http.Handler) http.Handler {
	allowed := make(map[string]bool, len(s.cfg.AllowedOrigins))
	for _, o := range s.cfg.AllowedOrigins {
		allowed[o] = true
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if allowed[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Idempotency-Key")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, r *http.Request, status int, code, msg string) {
	writeJSON(w, status, map[string]any{
		"error": map[string]string{
			"code":      code,
			"message":   msg,
			"requestId": middleware.GetReqID(r.Context()),
		},
	})
}

func (s *Server) handleHealthz(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "ok",
		"time":   time.Now().UTC().Format(time.RFC3339),
	})
}

func (s *Server) handleReadyz(w http.ResponseWriter, r *http.Request) {
	dbReady := false
	if s.pool != nil {
		if err := s.pool.Ping(r.Context()); err == nil {
			dbReady = true
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":      "ready",
		"dbConnected": dbReady,
		"storage":     s.cfg.StorageBackend,
	})
}

func (s *Server) handlePricing(w http.ResponseWriter, r *http.Request) {
	country := r.URL.Query().Get("country")
	if country == "" {
		country = r.Header.Get("CF-IPCountry")
	}
	regionCode := r.URL.Query().Get("region")
	if regionCode == "" {
		regionCode = billing.RegionForCountry(country)
	}
	w.Header().Set("Cache-Control", "public, max-age=300")
	writeJSON(w, http.StatusOK, map[string]any{
		"detectedRegion": regionCode,
		"selected":       billing.LookupRegion(regionCode),
		"regions":        billing.AllRegions(),
	})
}

func (s *Server) handleAtsAnalyze(w http.ResponseWriter, r *http.Request) {
	if !s.limiter.Allow("ats:" + r.RemoteAddr) {
		writeError(w, r, http.StatusTooManyRequests, "rate_limited", "Too many requests. Please wait a minute.")
		return
	}

	var req struct {
		ResumeText     string   `json:"resumeText"`
		JobDescription string   `json:"jobDescription"`
		MustHaveSkills []string `json:"mustHaveSkills"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 512*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Request body must be valid JSON.")
		return
	}
	if len(strings.TrimSpace(req.ResumeText)) < 30 || len(strings.TrimSpace(req.JobDescription)) < 30 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Resume and job description must each be at least 30 characters.")
		return
	}

	result := scoring.Evaluate("", req.ResumeText, req.JobDescription, req.MustHaveSkills, false)
	writeJSON(w, http.StatusOK, result)
}

func (s *Server) handleAtsAudit(w http.ResponseWriter, r *http.Request) {
	if !s.limiter.Allow("ats:" + r.RemoteAddr) {
		writeError(w, r, http.StatusTooManyRequests, "rate_limited", "Too many requests. Please wait a minute.")
		return
	}

	var req struct {
		ResumeText     string   `json:"resumeText"`
		JobDescription string   `json:"jobDescription"`
		MustHaveSkills []string `json:"mustHaveSkills"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 512*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Request body must be valid JSON.")
		return
	}
	if len(strings.TrimSpace(req.ResumeText)) < 30 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Resume text must be at least 30 characters.")
		return
	}

	result := scoring.AnalyzeDetailed(req.ResumeText, req.JobDescription, req.MustHaveSkills)
	writeJSON(w, http.StatusOK, result)
}

func (s *Server) handleTailorResume(w http.ResponseWriter, r *http.Request) {
	if !s.limiter.Allow("tailor:" + r.RemoteAddr) {
		writeError(w, r, http.StatusTooManyRequests, "rate_limited", "Too many requests. Please wait a minute.")
		return
	}
	var req struct {
		ResumeText     string `json:"resumeText"`
		JobDescription string `json:"jobDescription"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 512*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Request body must be valid JSON.")
		return
	}
	if len(strings.TrimSpace(req.ResumeText)) < 30 || len(strings.TrimSpace(req.JobDescription)) < 30 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Resume and job description must each be at least 30 characters.")
		return
	}
	writeJSON(w, http.StatusOK, tailoring.Build(req.ResumeText, req.JobDescription))
}

func (s *Server) handleShortlistBatch(w http.ResponseWriter, r *http.Request) {
	if !s.limiter.Allow("shortlist:" + r.RemoteAddr) {
		writeError(w, r, http.StatusTooManyRequests, "rate_limited", "Too many requests. Please wait a minute.")
		return
	}

	ct := r.Header.Get("Content-Type")
	if strings.HasPrefix(ct, "multipart/form-data") {
		if err := r.ParseMultipartForm(s.cfg.MaxUploadBytes * 10); err != nil {
			writeError(w, r, http.StatusBadRequest, "invalid_multipart", "Could not read uploaded files.")
			return
		}
		jd := strings.TrimSpace(r.FormValue("jobDescription"))
		if len(jd) < 30 {
			writeError(w, r, http.StatusBadRequest, "validation_error", "Job description must be at least 30 characters.")
			return
		}
		var mustHaves []string
		for _, part := range strings.Split(r.FormValue("mustHaveSkills"), ",") {
			if trimmed := strings.TrimSpace(part); trimmed != "" {
				mustHaves = append(mustHaves, trimmed)
			}
		}
		blind := strings.EqualFold(r.FormValue("blind"), "true")

		files := r.MultipartForm.File["files"]
		if len(files) == 0 {
			writeError(w, r, http.StatusBadRequest, "missing_files", "Attach at least 1 DOCX or TXT file.")
			return
		}
		if len(files) > 30 {
			writeError(w, r, http.StatusBadRequest, "too_many_files", "Maximum 30 files per shortlist batch.")
			return
		}
		var results []scoring.CandidateResult
		var parseErrors []map[string]string
		for _, fh := range files {
			f, err := fh.Open()
			if err != nil {
				parseErrors = append(parseErrors, map[string]string{"filename": fh.Filename, "reason": "open failed"})
				continue
			}
			data, err := io.ReadAll(io.LimitReader(f, resumes.MaxUploadBytes+1))
			_ = f.Close()
			if err != nil {
				parseErrors = append(parseErrors, map[string]string{"filename": fh.Filename, "reason": "read failed"})
				continue
			}
			kind, err := resumes.DetectFileKind(fh.Filename, data)
			if err != nil {
				parseErrors = append(parseErrors, map[string]string{"filename": fh.Filename, "reason": err.Error()})
				continue
			}
			var text string
			switch kind {
			case resumes.KindTXT:
				text = string(data)
			case resumes.KindDOCX:
				text, err = resumes.ExtractDOCXText(data)
				if err != nil {
					parseErrors = append(parseErrors, map[string]string{"filename": fh.Filename, "reason": err.Error()})
					continue
				}
			case resumes.KindPDF:
				parseErrors = append(parseErrors, map[string]string{"filename": fh.Filename, "reason": "PDF extraction requires pdftotext sidecar on Go API; use web uploader or DOCX/TXT"})
				continue
			}
			results = append(results, scoring.Evaluate("", text, jd, mustHaves, blind))
		}
		sort.Slice(results, func(i, j int) bool {
			return results[i].MatchScore > results[j].MatchScore
		})
		writeJSON(w, http.StatusOK, map[string]any{
			"totalParsed": len(results),
			"parseErrors": parseErrors,
			"candidates":  results,
		})
		return
	}

	var req struct {
		JobDescription string   `json:"jobDescription"`
		MustHaveSkills []string `json:"mustHaveSkills"`
		Blind          bool     `json:"blind"`
		Candidates     []struct {
			FullName   string `json:"fullName"`
			ResumeText string `json:"resumeText"`
		} `json:"candidates"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 2*1024*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	if len(strings.TrimSpace(req.JobDescription)) < 30 || len(req.Candidates) == 0 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Provide a job description and at least 1 candidate.")
		return
	}
	if len(req.Candidates) > 100 {
		writeError(w, r, http.StatusBadRequest, "too_many_candidates", "Maximum 100 candidates per synchronous batch. Use async /v1/companies/{id}/batches for larger runs.")
		return
	}
	results := make([]scoring.CandidateResult, 0, len(req.Candidates))
	for _, c := range req.Candidates {
		results = append(results, scoring.Evaluate(c.FullName, c.ResumeText, req.JobDescription, req.MustHaveSkills, req.Blind))
	}
	sort.Slice(results, func(i, j int) bool {
		return results[i].MatchScore > results[j].MatchScore
	})
	writeJSON(w, http.StatusOK, map[string]any{
		"totalParsed": len(results),
		"candidates":  results,
	})
}

func (s *Server) handlePaddleWebhook(w http.ResponseWriter, r *http.Request) {
	if s.cfg.PaddleWebhookSecret == "" {
		writeError(w, r, http.StatusServiceUnavailable, "webhook_unconfigured", "PADDLE_WEBHOOK_SECRET is not configured.")
		return
	}
	body, err := io.ReadAll(io.LimitReader(r.Body, 1024*1024))
	if err != nil {
		writeError(w, r, http.StatusBadRequest, "read_error", "Could not read webhook body.")
		return
	}
	sig := r.Header.Get("Paddle-Signature")
	if !billing.VerifyHMACSignature(s.cfg.PaddleWebhookSecret, body, sig) {
		writeError(w, r, http.StatusUnauthorized, "invalid_signature", "Webhook signature verification failed.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"received": true})
}
