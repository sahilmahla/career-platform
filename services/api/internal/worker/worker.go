package worker

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/sahilmahla/career-platform/services/api/internal/queue"
	"github.com/sahilmahla/career-platform/services/api/internal/scoring"
)

// ParseScorePayload matches background_jobs.payload_json for kind="parse_score_cv".
type ParseScorePayload struct {
	ApplicantID    uuid.UUID `json:"applicantId"`
	BatchID        uuid.UUID `json:"batchId"`
	JobDescription string    `json:"jobDescription"`
	MustHaveSkills []string  `json:"mustHaveSkills"`
	Blind          bool      `json:"blind"`
}

// Handlers returns the registered background worker handlers keyed by job kind.
func Handlers(pool *pgxpool.Pool) map[string]queue.Handler {
	return map[string]queue.Handler{
		"noop":              func(_ context.Context, _ queue.Job) error { return nil },
		"parse_score_cv":    NewParseScoreHandler(pool),
		"expire_jobs":       NewExpireJobsHandler(pool),
		"retention_cleanup": NewRetentionCleanupHandler(pool),
	}
}

// NewRetentionCleanupHandler enforces GDPR/DPDP retention by removing expired sessions
// and unactioned candidate records older than 180 days (configurable later per tenant).
func NewRetentionCleanupHandler(pool *pgxpool.Pool) queue.Handler {
	return func(ctx context.Context, _ queue.Job) error {
		if pool == nil {
			return nil
		}
		if _, err := pool.Exec(ctx, `delete from sessions where expires_at < now()`); err != nil {
			return fmt.Errorf("purge expired sessions: %w", err)
		}
		if _, err := pool.Exec(ctx, `
			delete from job_applicants
			where stage in ('new', 'rejected')
			  and updated_at < now() - interval '180 days'
		`); err != nil {
			return fmt.Errorf("purge stale applicants: %w", err)
		}
		return nil
	}
}

// NewExpireJobsHandler deactivates stale jobs past expires_at or 30-day TTL.
func NewExpireJobsHandler(pool *pgxpool.Pool) queue.Handler {
	return func(ctx context.Context, _ queue.Job) error {
		_, err := pool.Exec(ctx, `
			update jobs
			set is_active = false,
			    status = case when apply_mode = 'direct' then 'closed' else status end,
			    updated_at = now()
			where is_active = true
			  and (
			    (expires_at is not null and expires_at < now())
			    or (posted_at is not null and posted_at < now() - interval '30 days' and source <> 'usajobs')
			    or (posted_at is not null and posted_at < now() - interval '45 days' and source = 'usajobs')
			  )
		`)
		return err
	}
}

// NewParseScoreHandler evaluates an applicant's stored resume text against the batch rubric
// and updates both job_applicants and shortlist_batches progress counters atomically.
func NewParseScoreHandler(pool *pgxpool.Pool) queue.Handler {
	return func(ctx context.Context, job queue.Job) error {
		var p ParseScorePayload
		if err := json.Unmarshal(job.Payload, &p); err != nil {
			return fmt.Errorf("decode parse_score_cv payload: %w", err)
		}
		if p.ApplicantID == uuid.Nil {
			return fmt.Errorf("parse_score_cv missing applicantId")
		}

		var fullName, rawText string
		err := pool.QueryRow(ctx, `
			select full_name, resume_raw_text
			from job_applicants
			where id = $1
		`, p.ApplicantID).Scan(&fullName, &rawText)
		if err != nil {
			return fmt.Errorf("load applicant %s: %w", p.ApplicantID, err)
		}

		res := scoring.Evaluate(fullName, rawText, p.JobDescription, p.MustHaveSkills, p.Blind)
		breakdownJSON, _ := json.Marshal(res.Breakdown)

		tx, err := pool.Begin(ctx)
		if err != nil {
			return err
		}
		defer func() { _ = tx.Rollback(ctx) }()

		if _, err := tx.Exec(ctx, `
			update job_applicants
			set match_score = $2,
			    verdict = $3,
			    breakdown_json = $4,
			    matched_skills = $5,
			    missing_must_haves = $6,
			    missing_skills = $7,
			    evidence_snippets = $8,
			    updated_at = now()
			where id = $1
		`, p.ApplicantID, res.MatchScore, res.Verdict, breakdownJSON,
			res.MatchedSkills, res.MissingMustHaves, res.MissingSkills, res.EvidenceSnippets); err != nil {
			return fmt.Errorf("update applicant score: %w", err)
		}

		if p.BatchID != uuid.Nil {
			if _, err := tx.Exec(ctx, `
				update shortlist_batches
				set processed_files = processed_files + 1,
				    status = case
				        when processed_files + failed_files + 1 >= total_files then 'completed'
				        else 'processing'
				    end,
				    updated_at = now()
				where id = $1
			`, p.BatchID); err != nil {
				return fmt.Errorf("update batch progress: %w", err)
			}
		}

		return tx.Commit(ctx)
	}
}
