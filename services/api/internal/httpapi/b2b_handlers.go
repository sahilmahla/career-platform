package httpapi

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"regexp"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/sahilmahla/career-platform/services/api/internal/audit"
	"github.com/sahilmahla/career-platform/services/api/internal/auth"
	"github.com/sahilmahla/career-platform/services/api/internal/queue"
	"github.com/sahilmahla/career-platform/services/api/internal/worker"
)

var nonSlugChars = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(s string) string {
	out := nonSlugChars.ReplaceAllString(strings.ToLower(strings.TrimSpace(s)), "-")
	return strings.Trim(out, "-")
}

func sha256Hex(s string) string {
	sum := sha256.Sum256([]byte(s))
	return hex.EncodeToString(sum[:])
}

// checkCompanyAccess verifies that userID belongs to companyID and holds at least requiredRole.
func (s *Server) checkCompanyAccess(r *http.Request, userID, companyID uuid.UUID, requiredRole string) (string, bool) {
	var role string
	err := s.pool.QueryRow(r.Context(), `
		select role from company_members where company_id = $1 and user_id = $2
	`, companyID, userID).Scan(&role)
	if err != nil {
		return "", false
	}
	return role, auth.RoleAllows(role, requiredRole)
}

func (s *Server) parseCompanyID(w http.ResponseWriter, r *http.Request) (uuid.UUID, bool) {
	id, err := uuid.Parse(chi.URLParam(r, "companyID"))
	if err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_id", "Invalid company ID.")
		return uuid.Nil, false
	}
	return id, true
}

func (s *Server) handleListCompanies(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	rows, err := s.pool.Query(r.Context(), `
		select c.id, c.name, c.slug, c.website, c.verification_status, c.region_code, cm.role
		from company_members cm
		join companies c on c.id = cm.company_id
		where cm.user_id = $1
		order by c.created_at desc
	`, u.ID)
	if err != nil {
		s.logger.Error("list companies failed", "error", err)
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not list companies.")
		return
	}
	defer rows.Close()

	type companyItem struct {
		ID                 uuid.UUID `json:"id"`
		Name               string    `json:"name"`
		Slug               string    `json:"slug"`
		Website            *string   `json:"website"`
		VerificationStatus string    `json:"verificationStatus"`
		RegionCode         string    `json:"regionCode"`
		Role               string    `json:"role"`
	}
	items := make([]companyItem, 0)
	for rows.Next() {
		var it companyItem
		if err := rows.Scan(&it.ID, &it.Name, &it.Slug, &it.Website, &it.VerificationStatus, &it.RegionCode, &it.Role); err != nil {
			continue
		}
		items = append(items, it)
	}
	writeJSON(w, http.StatusOK, map[string]any{"companies": items})
}

func (s *Server) handleCreateCompany(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	var req struct {
		Name       string `json:"name"`
		Website    string `json:"website"`
		Location   string `json:"location"`
		RegionCode string `json:"regionCode"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 64*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	name := strings.TrimSpace(req.Name)
	if len(name) < 2 || len(name) > 120 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Company name must be 2–120 characters.")
		return
	}
	slug := slugify(name)
	if slug == "" {
		slug = "company-" + uuid.NewString()[:8]
	}
	region := strings.ToUpper(strings.TrimSpace(req.RegionCode))
	if region == "" {
		region = u.RegionCode
	}
	var website, location *string
	if v := strings.TrimSpace(req.Website); v != "" {
		website = &v
	}
	if v := strings.TrimSpace(req.Location); v != "" {
		location = &v
	}

	tx, err := s.pool.Begin(r.Context())
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not start transaction.")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()

	var companyID uuid.UUID
	err = tx.QueryRow(r.Context(), `
		insert into companies (owner_user_id, name, slug, website, location, region_code)
		values ($1, $2, $3, $4, $5, $6)
		returning id
	`, u.ID, name, slug, website, location, region).Scan(&companyID)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			writeError(w, r, http.StatusConflict, "slug_exists", "A company with this slug already exists.")
			return
		}
		s.logger.Error("create company failed", "error", err)
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not create company.")
		return
	}

	if _, err := tx.Exec(r.Context(), `
		insert into company_members (company_id, user_id, role)
		values ($1, $2, 'owner')
	`, companyID, u.ID); err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not assign owner membership.")
		return
	}
	if err := tx.Commit(r.Context()); err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not save company.")
		return
	}

	_ = audit.Record(r.Context(), s.pool, audit.Event{
		CompanyID:   &companyID,
		ActorUserID: &u.ID,
		Action:      "company.created",
		TargetType:  "company",
		TargetID:    companyID.String(),
	})

	writeJSON(w, http.StatusCreated, map[string]any{
		"company": map[string]any{
			"id":     companyID,
			"name":   name,
			"slug":   slug,
			"region": region,
			"role":   "owner",
		},
	})
}

func (s *Server) handleListCompanyJobs(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "viewer"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "You do not have access to this company.")
		return
	}

	rows, err := s.pool.Query(r.Context(), `
		select id, slug, title, department, location, work_mode, status, is_active, posted_at
		from jobs
		where company_id = $1
		order by created_at desc
	`, companyID)
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not list company jobs.")
		return
	}
	defer rows.Close()

	type jobItem struct {
		ID         uuid.UUID `json:"id"`
		Slug       *string   `json:"slug"`
		Title      string    `json:"title"`
		Department *string   `json:"department"`
		Location   *string   `json:"location"`
		WorkMode   *string   `json:"workMode"`
		Status     string    `json:"status"`
		IsActive   bool      `json:"isActive"`
		PostedAt   *string   `json:"postedAt"`
	}
	jobs := make([]jobItem, 0)
	for rows.Next() {
		var j jobItem
		var posted any
		if err := rows.Scan(&j.ID, &j.Slug, &j.Title, &j.Department, &j.Location, &j.WorkMode, &j.Status, &j.IsActive, &posted); err != nil {
			continue
		}
		jobs = append(jobs, j)
	}
	writeJSON(w, http.StatusOK, map[string]any{"jobs": jobs})
}

func (s *Server) handleCreateCompanyJob(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "recruiter"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "Recruiter or owner role required.")
		return
	}

	var req struct {
		Title          string   `json:"title"`
		Department     string   `json:"department"`
		Location       string   `json:"location"`
		WorkMode       string   `json:"workMode"`
		EmploymentType string   `json:"employmentType"`
		SalaryCurrency string   `json:"salaryCurrency"`
		SalaryMin      *int     `json:"salaryMin"`
		SalaryMax      *int     `json:"salaryMax"`
		MustHaveSkills []string `json:"mustHaveSkills"`
		Description    string   `json:"descriptionText"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 512*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	title := strings.TrimSpace(req.Title)
	desc := strings.TrimSpace(req.Description)
	if len(title) < 3 || len(desc) < 60 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Provide a role title and description (min 60 characters).")
		return
	}

	var companyName string
	if err := s.pool.QueryRow(r.Context(), `select name from companies where id = $1`, companyID).Scan(&companyName); err != nil {
		writeError(w, r, http.StatusNotFound, "not_found", "Company not found.")
		return
	}

	slug := slugify(companyName+"-"+title) + "-" + uuid.NewString()[:6]
	dedup := sha256Hex("direct:" + companyID.String() + ":" + title + ":" + desc)
	descHash := sha256Hex(desc)
	if req.MustHaveSkills == nil {
		req.MustHaveSkills = []string{}
	}

	var jobID uuid.UUID
	err := s.pool.QueryRow(r.Context(), `
		insert into jobs (
			company_id, owner_user_id, slug, source, source_url, apply_mode, status,
			department, dedup_hash, company_name, title, location, work_mode,
			employment_type, salary_min, salary_max, salary_currency,
			must_have_skills, description_text, description_hash, allow_public_index, posted_at
		)
		values (
			$1, $2, $3, 'direct', $4, 'direct', 'live',
			nullif($5, ''), $6, $7, $8, nullif($9, ''), nullif($10, ''),
			nullif($11, ''), $12, $13, nullif($14, ''),
			$15, $16, $17, true, now()
		)
		returning id
	`, companyID, u.ID, slug, "/jobs/"+slug,
		req.Department, dedup, companyName, title, req.Location, req.WorkMode,
		req.EmploymentType, req.SalaryMin, req.SalaryMax, req.SalaryCurrency,
		req.MustHaveSkills, desc, descHash).Scan(&jobID)
	if err != nil {
		s.logger.Error("create job failed", "error", err)
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not create job posting.")
		return
	}

	_ = audit.Record(r.Context(), s.pool, audit.Event{
		CompanyID:   &companyID,
		ActorUserID: &u.ID,
		Action:      "job.created",
		TargetType:  "job",
		TargetID:    jobID.String(),
	})

	writeJSON(w, http.StatusCreated, map[string]any{
		"job": map[string]any{
			"id":   jobID,
			"slug": slug,
			"url":  "/jobs/" + slug,
		},
	})
}

func (s *Server) handleListCompanyApplicants(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "viewer"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "You do not have access to this company.")
		return
	}

	rows, err := s.pool.Query(r.Context(), `
		select id, job_id, batch_id, full_name, match_score, verdict, stage, matched_skills, missing_must_haves
		from job_applicants
		where company_id = $1
		order by match_score desc, created_at desc
		limit 200
	`, companyID)
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not list applicants.")
		return
	}
	defer rows.Close()

	type applicantItem struct {
		ID               uuid.UUID  `json:"id"`
		JobID            *uuid.UUID `json:"jobId"`
		BatchID          *uuid.UUID `json:"batchId"`
		FullName         string     `json:"fullName"`
		MatchScore       int        `json:"matchScore"`
		Verdict          string     `json:"verdict"`
		Stage            string     `json:"stage"`
		MatchedSkills    []string   `json:"matchedSkills"`
		MissingMustHaves []string   `json:"missingMustHaves"`
	}
	list := make([]applicantItem, 0)
	for rows.Next() {
		var a applicantItem
		if err := rows.Scan(&a.ID, &a.JobID, &a.BatchID, &a.FullName, &a.MatchScore, &a.Verdict, &a.Stage, &a.MatchedSkills, &a.MissingMustHaves); err != nil {
			continue
		}
		list = append(list, a)
	}
	writeJSON(w, http.StatusOK, map[string]any{"applicants": list})
}

func (s *Server) handleUpdateApplicantStage(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "hiring_manager"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "Hiring manager role or higher required.")
		return
	}
	applicantID, err := uuid.Parse(chi.URLParam(r, "applicantID"))
	if err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_id", "Invalid applicant ID.")
		return
	}
	var req struct {
		Stage   string `json:"stage"`
		HrNotes string `json:"hrNotes"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 64*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	allowedStages := map[string]bool{
		"new": true, "shortlisted": true, "screening": true,
		"interview": true, "offer": true, "rejected": true,
	}
	if !allowedStages[req.Stage] {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Invalid stage value.")
		return
	}

	var prevStage string
	err = s.pool.QueryRow(r.Context(), `
		select stage from job_applicants where id = $1 and company_id = $2
	`, applicantID, companyID).Scan(&prevStage)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, r, http.StatusNotFound, "not_found", "Applicant not found in this company.")
			return
		}
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not load applicant.")
		return
	}

	tx, err := s.pool.Begin(r.Context())
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not start transaction.")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()

	if _, err := tx.Exec(r.Context(), `
		update job_applicants
		set stage = $3, hr_notes = coalesce(nullif($4, ''), hr_notes), updated_at = now()
		where id = $1 and company_id = $2
	`, applicantID, companyID, req.Stage, req.HrNotes); err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not update applicant.")
		return
	}
	_, _ = tx.Exec(r.Context(), `
		insert into applicant_stage_history (applicant_id, changed_by, from_stage, to_stage)
		values ($1, $2, $3, $4)
	`, applicantID, u.ID, prevStage, req.Stage)
	if err := tx.Commit(r.Context()); err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not commit stage update.")
		return
	}

	_ = audit.Record(r.Context(), s.pool, audit.Event{
		CompanyID:   &companyID,
		ActorUserID: &u.ID,
		Action:      "applicant.stage_changed",
		TargetType:  "job_applicant",
		TargetID:    applicantID.String(),
		Metadata:    map[string]any{"from": prevStage, "to": req.Stage},
	})
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "stage": req.Stage})
}

func (s *Server) handleUpsertScorecard(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "hiring_manager"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "Hiring manager role or higher required.")
		return
	}
	applicantID, err := uuid.Parse(chi.URLParam(r, "applicantID"))
	if err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_id", "Invalid applicant ID.")
		return
	}
	var req struct {
		OverallRating int    `json:"overallRating"`
		Decision      string `json:"decision"`
		Notes         string `json:"notes"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 64*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	if req.OverallRating < 1 || req.OverallRating > 5 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Rating must be between 1 and 5.")
		return
	}
	allowedDecisions := map[string]bool{
		"strong_yes": true, "yes": true, "neutral": true, "no": true, "strong_no": true,
	}
	if !allowedDecisions[req.Decision] {
		req.Decision = "neutral"
	}

	var exists bool
	if err := s.pool.QueryRow(r.Context(), `
		select exists(select 1 from job_applicants where id = $1 and company_id = $2)
	`, applicantID, companyID).Scan(&exists); err != nil || !exists {
		writeError(w, r, http.StatusNotFound, "not_found", "Applicant not found in this company.")
		return
	}

	_, err = s.pool.Exec(r.Context(), `
		insert into applicant_scorecards (applicant_id, company_id, reviewer_user_id, overall_rating, decision, notes)
		values ($1, $2, $3, $4, $5, $6)
		on conflict (applicant_id, reviewer_user_id)
		do update set overall_rating = excluded.overall_rating,
		              decision = excluded.decision,
		              notes = excluded.notes
	`, applicantID, companyID, u.ID, req.OverallRating, req.Decision, req.Notes)
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not save scorecard.")
		return
	}

	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleEnqueueShortlistBatch(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "recruiter"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "Recruiter or owner role required.")
		return
	}
	var req struct {
		RoleTitle      string   `json:"roleTitle"`
		JobDescription string   `json:"jobDescription"`
		MustHaveSkills []string `json:"mustHaveSkills"`
		BlindScreening bool     `json:"blindScreening"`
		Candidates     []struct {
			FullName   string `json:"fullName"`
			Email      string `json:"email"`
			ResumeText string `json:"resumeText"`
		} `json:"candidates"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 4*1024*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	if len(strings.TrimSpace(req.RoleTitle)) < 2 || len(strings.TrimSpace(req.JobDescription)) < 30 || len(req.Candidates) == 0 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Provide roleTitle, jobDescription, and at least 1 candidate.")
		return
	}
	if len(req.Candidates) > 200 {
		writeError(w, r, http.StatusBadRequest, "too_many_candidates", "Maximum 200 candidates per async batch.")
		return
	}
	if req.MustHaveSkills == nil {
		req.MustHaveSkills = []string{}
	}

	var batchID uuid.UUID
	err := s.pool.QueryRow(r.Context(), `
		insert into shortlist_batches (owner_user_id, company_id, role_title, job_description, must_have_skills, blind_screening, status, total_files)
		values ($1, $2, $3, $4, $5, $6, 'queued', $7)
		returning id
	`, u.ID, companyID, strings.TrimSpace(req.RoleTitle), strings.TrimSpace(req.JobDescription), req.MustHaveSkills, req.BlindScreening, len(req.Candidates)).Scan(&batchID)
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not create shortlist batch.")
		return
	}

	enqueued := 0
	for _, c := range req.Candidates {
		name := strings.TrimSpace(c.FullName)
		if name == "" {
			name = "Candidate"
		}
		var applicantID uuid.UUID
		if err := s.pool.QueryRow(r.Context(), `
			insert into job_applicants (company_id, batch_id, full_name, email, resume_raw_text, match_score, verdict, source)
			values ($1, $2, $3, nullif($4, ''), $5, 0, 'review', 'hr_bulk_upload')
			returning id
		`, companyID, batchID, name, strings.TrimSpace(c.Email), c.ResumeText).Scan(&applicantID); err != nil {
			continue
		}
		if _, err := queue.Enqueue(r.Context(), s.pool, "parse_score_cv", worker.ParseScorePayload{
			ApplicantID:    applicantID,
			BatchID:        batchID,
			JobDescription: req.JobDescription,
			MustHaveSkills: req.MustHaveSkills,
			Blind:          req.BlindScreening,
		}); err == nil {
			enqueued++
		}
	}

	_ = audit.Record(r.Context(), s.pool, audit.Event{
		CompanyID:   &companyID,
		ActorUserID: &u.ID,
		Action:      "batch.enqueued",
		TargetType:  "shortlist_batch",
		TargetID:    batchID.String(),
		Metadata:    map[string]any{"total": len(req.Candidates), "enqueued": enqueued},
	})

	writeJSON(w, http.StatusAccepted, map[string]any{
		"batchId":  batchID,
		"enqueued": enqueued,
		"status":   "queued",
	})
}

func (s *Server) handleGetPublicCompany(w http.ResponseWriter, r *http.Request) {
	slug := slugify(chi.URLParam(r, "slug"))
	if slug == "" {
		writeError(w, r, http.StatusBadRequest, "invalid_slug", "Invalid company slug.")
		return
	}
	if s.pool == nil {
		writeJSON(w, http.StatusOK, map[string]any{"mode": "stateless", "company": nil, "jobs": []any{}})
		return
	}
	var id uuid.UUID
	var name, verification string
	var website, location, description *string
	err := s.pool.QueryRow(r.Context(), `
		select id, name, website, location, description, verification_status
		from companies where slug = $1 limit 1
	`, slug).Scan(&id, &name, &website, &location, &description, &verification)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			writeError(w, r, http.StatusNotFound, "not_found", "Company not found.")
			return
		}
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not load company.")
		return
	}

	rows, err := s.pool.Query(r.Context(), `
		select id, slug, title, department, location, work_mode, salary_min, salary_max, salary_currency
		from jobs
		where company_id = $1 and is_active = true and status = 'live'
		order by posted_at desc nulls last, created_at desc
		limit 50
	`, id)
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not load company roles.")
		return
	}
	defer rows.Close()

	type publicRole struct {
		ID             uuid.UUID `json:"id"`
		Slug           *string   `json:"slug"`
		Title          string    `json:"title"`
		Department     *string   `json:"department"`
		Location       *string   `json:"location"`
		WorkMode       *string   `json:"workMode"`
		SalaryMin      *int      `json:"salaryMin"`
		SalaryMax      *int      `json:"salaryMax"`
		SalaryCurrency *string   `json:"salaryCurrency"`
	}
	roles := make([]publicRole, 0)
	for rows.Next() {
		var jr publicRole
		if err := rows.Scan(&jr.ID, &jr.Slug, &jr.Title, &jr.Department, &jr.Location, &jr.WorkMode, &jr.SalaryMin, &jr.SalaryMax, &jr.SalaryCurrency); err == nil {
			roles = append(roles, jr)
		}
	}
	w.Header().Set("Cache-Control", "public, max-age=120")
	writeJSON(w, http.StatusOK, map[string]any{
		"mode": "postgres",
		"company": map[string]any{
			"id":                 id,
			"slug":               slug,
			"name":               name,
			"website":            website,
			"location":           location,
			"description":        description,
			"verificationStatus": verification,
		},
		"jobs": roles,
	})
}

func (s *Server) handleCompanyOverview(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "viewer"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "You do not have access to this company.")
		return
	}

	var liveJobs, pausedJobs, totalApplicants, shortlisted, interviews, batches int
	_ = s.pool.QueryRow(r.Context(), `
		select
			count(*) filter (where status = 'live' and is_active = true),
			count(*) filter (where status = 'paused')
		from jobs where company_id = $1
	`, companyID).Scan(&liveJobs, &pausedJobs)
	_ = s.pool.QueryRow(r.Context(), `
		select
			count(*),
			count(*) filter (where stage = 'shortlisted'),
			count(*) filter (where stage = 'interview')
		from job_applicants where company_id = $1
	`, companyID).Scan(&totalApplicants, &shortlisted, &interviews)
	_ = s.pool.QueryRow(r.Context(), `
		select count(*) from shortlist_batches where company_id = $1
	`, companyID).Scan(&batches)

	writeJSON(w, http.StatusOK, map[string]any{
		"liveJobs":        liveJobs,
		"pausedJobs":      pausedJobs,
		"totalApplicants": totalApplicants,
		"shortlisted":     shortlisted,
		"interviews":      interviews,
		"batchesRun":      batches,
	})
}

func (s *Server) handleUpdateCompanyJobStatus(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "recruiter"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "Recruiter or owner role required.")
		return
	}
	jobID, err := uuid.Parse(chi.URLParam(r, "jobID"))
	if err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_id", "Invalid job ID.")
		return
	}
	var req struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 16*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	allowedStatuses := map[string]bool{
		"live": true, "paused": true, "closed": true, "expired": true,
	}
	if !allowedStatuses[req.Status] {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Status must be live, paused, closed, or expired.")
		return
	}
	isActive := req.Status == "live"
	tag, err := s.pool.Exec(r.Context(), `
		update jobs set status = $3, is_active = $4, updated_at = now()
		where id = $1 and company_id = $2
	`, jobID, companyID, req.Status, isActive)
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not update job status.")
		return
	}
	if tag.RowsAffected() == 0 {
		writeError(w, r, http.StatusNotFound, "not_found", "Job not found in this company.")
		return
	}
	_ = audit.Record(r.Context(), s.pool, audit.Event{
		CompanyID:   &companyID,
		ActorUserID: &u.ID,
		Action:      "job.status_changed",
		TargetType:  "job",
		TargetID:    jobID.String(),
		Metadata:    map[string]any{"status": req.Status},
	})
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "status": req.Status, "isActive": isActive})
}

func (s *Server) handleListCompanyAuditLogs(w http.ResponseWriter, r *http.Request) {
	u, _ := userFromCtx(r.Context())
	companyID, ok := s.parseCompanyID(w, r)
	if !ok {
		return
	}
	if _, allowed := s.checkCompanyAccess(r, u.ID, companyID, "recruiter"); !allowed {
		writeError(w, r, http.StatusForbidden, "forbidden", "Recruiter or owner role required.")
		return
	}
	rows, err := s.pool.Query(r.Context(), `
		select id::text, action, target_type, target_id, created_at::text
		from audit_logs
		where company_id = $1
		order by created_at desc
		limit 100
	`, companyID)
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not query audit logs.")
		return
	}
	defer rows.Close()

	type logEntry struct {
		ID         string `json:"id"`
		Action     string `json:"action"`
		TargetType string `json:"targetType"`
		TargetID   string `json:"targetId"`
		CreatedAt  string `json:"createdAt"`
	}
	out := make([]logEntry, 0)
	for rows.Next() {
		var it logEntry
		if err := rows.Scan(&it.ID, &it.Action, &it.TargetType, &it.TargetID, &it.CreatedAt); err == nil {
			out = append(out, it)
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"logs": out})
}
