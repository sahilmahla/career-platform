package queue

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Job represents a row in background_jobs.
type Job struct {
	ID          int64
	Kind        string
	Payload     json.RawMessage
	Attempts    int
	MaxAttempts int
}

// Handler executes a single claimed background job.
type Handler func(ctx context.Context, job Job) error

// Enqueue persists a new background job inside PostgreSQL.
func Enqueue(ctx context.Context, pool *pgxpool.Pool, kind string, payload any) (int64, error) {
	raw, err := json.Marshal(payload)
	if err != nil {
		return 0, fmt.Errorf("marshal job payload: %w", err)
	}
	var id int64
	err = pool.QueryRow(ctx, `
		insert into background_jobs (kind, payload_json, status, run_at)
		values ($1, $2, 'queued', now())
		returning id
	`, kind, raw).Scan(&id)
	return id, err
}

// Claim atomically claims the next runnable job using FOR UPDATE SKIP LOCKED.
func Claim(ctx context.Context, pool *pgxpool.Pool, workerID string) (*Job, error) {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var j Job
	err = tx.QueryRow(ctx, `
		select id, kind, payload_json, attempts, max_attempts
		from background_jobs
		where status = 'queued' and run_at <= now()
		order by run_at asc, id asc
		limit 1
		for update skip locked
	`).Scan(&j.ID, &j.Kind, &j.Payload, &j.Attempts, &j.MaxAttempts)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, err
	}

	if _, err := tx.Exec(ctx, `
		update background_jobs
		set status = 'running', attempts = attempts + 1, locked_by = $2, locked_at = now(), updated_at = now()
		where id = $1
	`, j.ID, workerID); err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	j.Attempts++
	return &j, nil
}

// Complete marks a job as completed.
func Complete(ctx context.Context, pool *pgxpool.Pool, id int64) error {
	_, err := pool.Exec(ctx, `
		update background_jobs set status = 'completed', locked_by = null, updated_at = now() where id = $1
	`, id)
	return err
}

// Fail reschedules a job with exponential backoff or marks it failed once max_attempts is reached.
func Fail(ctx context.Context, pool *pgxpool.Pool, j Job, cause error) error {
	nextStatus := "queued"
	backoffSec := 15 * (1 << max(0, j.Attempts-1))
	if j.Attempts >= j.MaxAttempts {
		nextStatus = "failed"
	}
	_, err := pool.Exec(ctx, `
		update background_jobs
		set status = $2,
		    last_error = $3,
		    locked_by = null,
		    run_at = now() + ($4::text || ' seconds')::interval,
		    updated_at = now()
		where id = $1
	`, j.ID, nextStatus, cause.Error(), backoffSec)
	return err
}

// RunLoop polls and processes background jobs until ctx is cancelled.
func RunLoop(ctx context.Context, pool *pgxpool.Pool, workerID string, logger *slog.Logger, handlers map[string]Handler) {
	ticker := time.NewTicker(1 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			j, err := Claim(ctx, pool, workerID)
			if err != nil {
				logger.Error("queue claim failed", "error", err)
				continue
			}
			if j == nil {
				continue
			}
			h, ok := handlers[j.Kind]
			if !ok {
				_ = Fail(ctx, pool, *j, fmt.Errorf("no handler for job kind %q", j.Kind))
				continue
			}
			if err := h(ctx, *j); err != nil {
				logger.Warn("job failed", "job_id", j.ID, "kind", j.Kind, "attempt", j.Attempts, "error", err)
				_ = Fail(ctx, pool, *j, err)
				continue
			}
			if err := Complete(ctx, pool, j.ID); err != nil {
				logger.Error("job complete update failed", "job_id", j.ID, "error", err)
			}
		}
	}
}
