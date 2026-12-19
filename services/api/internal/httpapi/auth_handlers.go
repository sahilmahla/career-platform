package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/sahilmahla/career-platform/services/api/internal/audit"
	"github.com/sahilmahla/career-platform/services/api/internal/auth"
)

const sessionCookieName = "pf_session"
const sessionTTL = 30 * 24 * time.Hour

type ctxKey string

const userCtxKey ctxKey = "auth_user"

// AuthUser represents the authenticated caller loaded from PostgreSQL sessions.
type AuthUser struct {
	ID          uuid.UUID `json:"id"`
	Email       string    `json:"email"`
	DisplayName *string   `json:"displayName"`
	RegionCode  string    `json:"regionCode"`
	Plan        string    `json:"plan"`
	IsAdmin     bool      `json:"isAdmin"`
}

func userFromCtx(ctx context.Context) (*AuthUser, bool) {
	u, ok := ctx.Value(userCtxKey).(*AuthUser)
	return u, ok && u != nil
}

func extractSessionToken(r *http.Request) string {
	if c, err := r.Cookie(sessionCookieName); err == nil && c.Value != "" {
		return c.Value
	}
	authz := r.Header.Get("Authorization")
	if strings.HasPrefix(authz, "Bearer ") {
		return strings.TrimSpace(strings.TrimPrefix(authz, "Bearer "))
	}
	return ""
}

func (s *Server) setSessionCookie(w http.ResponseWriter, r *http.Request, token string) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		Secure:   r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https"),
		SameSite: http.SameSiteLaxMode,
		MaxAge:   int(sessionTTL.Seconds()),
	})
}

func (s *Server) clearSessionCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
}

func (s *Server) requireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if s.pool == nil {
			writeError(w, r, http.StatusServiceUnavailable, "db_unconfigured", "Database is not configured.")
			return
		}
		raw := extractSessionToken(r)
		if raw == "" {
			writeError(w, r, http.StatusUnauthorized, "unauthorized", "Authentication required.")
			return
		}
		hash := auth.HashToken(raw)
		var u AuthUser
		err := s.pool.QueryRow(r.Context(), `
			select u.id, u.email, u.display_name, u.region_code, u.plan, u.is_admin
			from sessions s
			join users u on u.id = s.user_id
			where s.token_hash = $1 and s.expires_at > now()
		`, hash).Scan(&u.ID, &u.Email, &u.DisplayName, &u.RegionCode, &u.Plan, &u.IsAdmin)
		if err != nil {
			if errors.Is(err, pgx.ErrNoRows) {
				writeError(w, r, http.StatusUnauthorized, "unauthorized", "Invalid or expired session.")
				return
			}
			s.logger.Error("session lookup failed", "error", err)
			writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not verify session.")
			return
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), userCtxKey, &u)))
	})
}

func (s *Server) handleRegister(w http.ResponseWriter, r *http.Request) {
	if s.pool == nil {
		writeError(w, r, http.StatusServiceUnavailable, "db_unconfigured", "Database is not configured.")
		return
	}
	if !s.limiter.Allow("register:" + r.RemoteAddr) {
		writeError(w, r, http.StatusTooManyRequests, "rate_limited", "Too many registration attempts.")
		return
	}
	var req struct {
		Email       string `json:"email"`
		Password    string `json:"password"`
		DisplayName string `json:"displayName"`
		RegionCode  string `json:"regionCode"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 64*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if !strings.Contains(email, "@") || len(email) > 254 {
		writeError(w, r, http.StatusBadRequest, "validation_error", "Provide a valid email address.")
		return
	}
	pwHash, err := auth.HashPassword(req.Password)
	if err != nil {
		writeError(w, r, http.StatusBadRequest, "validation_error", err.Error())
		return
	}
	region := strings.ToUpper(strings.TrimSpace(req.RegionCode))
	if region == "" {
		region = "US"
	}
	var displayName *string
	if trimmed := strings.TrimSpace(req.DisplayName); trimmed != "" {
		displayName = &trimmed
	}

	var u AuthUser
	err = s.pool.QueryRow(r.Context(), `
		insert into users (email, display_name, password_hash, region_code)
		values ($1, $2, $3, $4)
		returning id, email, display_name, region_code, plan, is_admin
	`, email, displayName, pwHash, region).Scan(&u.ID, &u.Email, &u.DisplayName, &u.RegionCode, &u.Plan, &u.IsAdmin)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			writeError(w, r, http.StatusConflict, "email_exists", "An account with this email already exists.")
			return
		}
		s.logger.Error("register failed", "error", err)
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not create account.")
		return
	}

	token, err := auth.GenerateSessionToken()
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not start session.")
		return
	}
	_, err = s.pool.Exec(r.Context(), `
		insert into sessions (user_id, token_hash, expires_at)
		values ($1, $2, $3)
	`, u.ID, auth.HashToken(token), time.Now().UTC().Add(sessionTTL))
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not persist session.")
		return
	}

	_ = audit.Record(r.Context(), s.pool, audit.Event{
		ActorUserID: &u.ID,
		Action:      "user.registered",
		TargetType:  "user",
		TargetID:    u.ID.String(),
	})

	s.setSessionCookie(w, r, token)
	writeJSON(w, http.StatusCreated, map[string]any{"user": u})
}

func (s *Server) handleLogin(w http.ResponseWriter, r *http.Request) {
	if s.pool == nil {
		writeError(w, r, http.StatusServiceUnavailable, "db_unconfigured", "Database is not configured.")
		return
	}
	if !s.limiter.Allow("login:" + r.RemoteAddr) {
		writeError(w, r, http.StatusTooManyRequests, "rate_limited", "Too many sign-in attempts.")
		return
	}
	var req struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 64*1024)).Decode(&req); err != nil {
		writeError(w, r, http.StatusBadRequest, "invalid_json", "Invalid JSON payload.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))

	var u AuthUser
	var pwHash *string
	err := s.pool.QueryRow(r.Context(), `
		select id, email, display_name, region_code, plan, is_admin, password_hash
		from users
		where email = $1
	`, email).Scan(&u.ID, &u.Email, &u.DisplayName, &u.RegionCode, &u.Plan, &u.IsAdmin, &pwHash)
	if err != nil || pwHash == nil || !auth.VerifyPassword(req.Password, *pwHash) {
		writeError(w, r, http.StatusUnauthorized, "invalid_credentials", "Invalid email or password.")
		return
	}

	token, err := auth.GenerateSessionToken()
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not start session.")
		return
	}
	_, err = s.pool.Exec(r.Context(), `
		insert into sessions (user_id, token_hash, expires_at)
		values ($1, $2, $3)
	`, u.ID, auth.HashToken(token), time.Now().UTC().Add(sessionTTL))
	if err != nil {
		writeError(w, r, http.StatusInternalServerError, "internal_error", "Could not persist session.")
		return
	}

	s.setSessionCookie(w, r, token)
	writeJSON(w, http.StatusOK, map[string]any{"user": u})
}

func (s *Server) handleLogout(w http.ResponseWriter, r *http.Request) {
	if s.pool != nil {
		if raw := extractSessionToken(r); raw != "" {
			_, _ = s.pool.Exec(r.Context(), `delete from sessions where token_hash = $1`, auth.HashToken(raw))
		}
	}
	s.clearSessionCookie(w)
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleMe(w http.ResponseWriter, r *http.Request) {
	u, ok := userFromCtx(r.Context())
	if !ok {
		writeError(w, r, http.StatusUnauthorized, "unauthorized", "Authentication required.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"user": u})
}
