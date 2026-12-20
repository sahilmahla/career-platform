package httpapi

import (
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"

	"github.com/sahilmahla/career-platform/services/api/internal/jobs"
)

// handleListPublicJobs queries live active jobs from PostgreSQL using the GIN FTS index.
func (s *Server) handleListPublicJobs(w http.ResponseWriter, r *http.Request) {
	if s.pool == nil {
		writeJSON(w, http.StatusOK, map[string]any{
			"mode": "stateless",
			"jobs": []any{},
		})
		return
	}

	q := strings.TrimSpace(r.URL.Query().Get("q"))
	workMode := strings.TrimSpace(r.URL.Query().Get("workMode"))
	applyMode := strings.TrimSpace(r.URL.Query().Get("applyMode"))
	limit := 50
	if raw := r.URL.Query().Get("limit"); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n >= 1 && n <= 100 {
			limit = n
		}
	}

	clauses := []string{"is_active = true", "status = 'live'", "source <> 'user_paste'"}
	args := []any{}
	if q != "" {
		args = append(args, q)
		clauses = append(clauses, "search_tsv @@ plainto_tsquery('english', $"+strconv.Itoa(len(args))+")")
	}
	if workMode == "remote" || workMode == "hybrid" || workMode == "onsite" {
		args = append(args, workMode)
		clauses = append(clauses, "work_mode = $"+strconv.Itoa(len(args)))
	}
	if applyMode == "direct" || applyMode == "external" {
		args = append(args, applyMode)
		clauses = append(clauses, "apply_mode = $"+strconv.Itoa(len(args)))
	}
	args = append(args, limit)

	sql := `
		select id::text, slug, source, source_url, apply_mode, company_name, title,
		       location, work_mode, salary_min, salary_max, salary_currency,
		       extracted_skills, description_text, posted_at
		from jobs
		where ` + strings.Join(clauses, " and ") + `
		order by (case when apply_mode = 'direct' then 0 else 1 end), posted_at desc nulls last, created_at desc
		limit $` + strconv.Itoa(len(args))

	rows, err := s.pool.Query(r.Context(), sql, args...)
	if err != nil {
		s.logger.Error("list public jobs failed", "error", err)
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not query jobs.")
		return
	}
	defer rows.Close()

	now := time.Now().UTC()
	out := make([]jobs.Listing, 0)
	for rows.Next() {
		var id, source, sourceURL, applyModeVal, company, title, desc string
		var slug, location, workModeVal, currency *string
		var salMin, salMax *int
		var skills []string
		var postedAt *time.Time
		if err := rows.Scan(&id, &slug, &source, &sourceURL, &applyModeVal, &company, &title, &location, &workModeVal, &salMin, &salMax, &currency, &skills, &desc, &postedAt); err != nil {
			continue
		}
		l := jobs.Listing{
			Source:          jobs.SourceKind(source),
			SourceJobID:     id,
			SourceURL:       sourceURL,
			CompanyName:     company,
			Title:           title,
			DescriptionText: desc,
			PostedAt:        postedAt,
		}
		if location != nil {
			l.Location = *location
		}
		if workModeVal != nil {
			l.WorkMode = *workModeVal
		}
		if salMin != nil {
			l.SalaryMin = *salMin
		}
		if salMax != nil {
			l.SalaryMax = *salMax
		}
		if currency != nil {
			l.SalaryCurrency = *currency
		}
		l.Category = jobs.ClassifyCategory(title, desc)
		l.QualityScore, l.FreshnessBadge = jobs.ComputeQualityScore(l, now)
		out = append(out, l)
	}

	w.Header().Set("Cache-Control", "public, max-age=60")
	writeJSON(w, http.StatusOK, map[string]any{
		"mode": "postgres",
		"jobs": out,
	})
}

func (s *Server) handleReportPublicJob(w http.ResponseWriter, r *http.Request) {
	if !s.limiter.Allow("report:" + r.RemoteAddr) {
		writeError(w, r, http.StatusTooManyRequests, "rate_limited", "Too many reports. Please wait.")
		return
	}
	ref := strings.TrimSpace(chi.URLParam(r, "id"))
	var req struct {
		Reason  string `json:"reason"`
		Details string `json:"details"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 16*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	allowed := map[string]bool{
		"expired": true, "ghost_job": true, "spam_scam": true, "wrong_link": true, "other": true,
	}
	if !allowed[req.Reason] {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Choose a valid report reason.")
		return
	}
	if s.pool == nil {
		writeJSON(w, http.StatusAccepted, map[string]any{"persisted": false, "message": "Report queued locally (database offline)."})
		return
	}
	var jobID *string
	var found string
	if err := s.pool.QueryRow(r.Context(), `select id::text from jobs where id::text = $1 or slug = $1 limit 1`, ref).Scan(&found); err == nil {
		jobID = &found
	}
	_, err := s.pool.Exec(r.Context(), `insert into abuse_reports (job_id, reason, details) values ($1::uuid, $2, $3)`, jobID, req.Reason, strings.TrimSpace(req.Details))
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not record report.")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"persisted": true, "message": "Report recorded for review."})
}
