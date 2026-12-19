package audit

import (
	"context"
	"encoding/json"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Event captures an immutable security or B2B workflow event.
type Event struct {
	CompanyID   *uuid.UUID
	ActorUserID *uuid.UUID
	Action      string
	TargetType  string
	TargetID    string
	Metadata    map[string]any
}

// Record inserts an audit event safely without failing the parent request on nil pool.
func Record(ctx context.Context, pool *pgxpool.Pool, ev Event) error {
	if pool == nil {
		return nil
	}
	meta, err := json.Marshal(ev.Metadata)
	if err != nil {
		meta = []byte("{}")
	}
	_, err = pool.Exec(ctx, `
		insert into audit_logs (company_id, actor_user_id, action, target_type, target_id, metadata_json)
		values ($1, $2, $3, $4, $5, $6)
	`, ev.CompanyID, ev.ActorUserID, ev.Action, ev.TargetType, ev.TargetID, meta)
	return err
}
