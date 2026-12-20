package httpapi

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/sahilmahla/career-platform/services/api/internal/auth"
	"github.com/sahilmahla/career-platform/services/api/internal/config"
)

func newTestServer() http.Handler {
	cfg := config.Config{
		Port:           "0",
		StorageBackend: "local",
		AllowedOrigins: []string{"http://127.0.0.1:3000"},
		MaxUploadBytes: 5 * 1024 * 1024,
	}
	logger := slog.New(slog.NewJSONHandler(io.Discard, nil))
	return NewServer(cfg, nil, logger)
}

func TestProtectedRoutesRejectWithoutDatabase(t *testing.T) {
	srv := newTestServer()
	paths := []struct {
		method string
		path   string
	}{
		{http.MethodGet, "/v1/auth/me"},
		{http.MethodGet, "/v1/companies"},
		{http.MethodPost, "/v1/companies"},
		{http.MethodGet, "/v1/companies/11111111-1111-1111-1111-111111111111/overview"},
		{http.MethodGet, "/v1/companies/11111111-1111-1111-1111-111111111111/audit-logs"},
		{http.MethodGet, "/v1/companies/11111111-1111-1111-1111-111111111111/jobs"},
		{http.MethodPatch, "/v1/companies/11111111-1111-1111-1111-111111111111/jobs/22222222-2222-2222-2222-222222222222"},
		{http.MethodGet, "/v1/companies/11111111-1111-1111-1111-111111111111/applicants"},
	}

	for _, tc := range paths {
		req := httptest.NewRequest(tc.method, tc.path, nil)
		rec := httptest.NewRecorder()
		srv.ServeHTTP(rec, req)
		if rec.Code != http.StatusServiceUnavailable && rec.Code != http.StatusUnauthorized {
			t.Fatalf("%s %s returned %d, expected 401 or 503", tc.method, tc.path, rec.Code)
		}
	}
}

func TestSecurityHeadersAndPricing(t *testing.T) {
	srv := newTestServer()
	req := httptest.NewRequest(http.MethodGet, "/v1/pricing?country=IN", nil)
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	if rec.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatalf("missing nosniff header")
	}
	if rec.Header().Get("X-Frame-Options") != "DENY" {
		t.Fatalf("missing X-Frame-Options DENY")
	}
	if rec.Header().Get("Cache-Control") != "public, max-age=300" {
		t.Fatalf("expected Cache-Control public, max-age=300, got %q", rec.Header().Get("Cache-Control"))
	}

	var body struct {
		DetectedRegion string `json:"detectedRegion"`
		Selected       struct {
			Currency string `json:"currency"`
		} `json:"selected"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode pricing response: %v", err)
	}
	if body.DetectedRegion != "IN" || body.Selected.Currency != "INR" {
		t.Fatalf("unexpected pricing response: %+v", body)
	}
}

func TestShortlistBlindModeRedactsIdentity(t *testing.T) {
	srv := newTestServer()
	payload := map[string]any{
		"jobDescription": "We are hiring a Senior Backend Engineer with strong Go, PostgreSQL, Docker, and Kubernetes experience.",
		"mustHaveSkills": []string{"Go", "PostgreSQL"},
		"blind":          true,
		"candidates": []map[string]string{
			{
				"fullName":   "Jane Doe",
				"resumeText": "Jane Doe\njane@example.com\nBuilt Golang and Postgres APIs deployed in K8s and Docker containers for 5 years.",
			},
		},
	}
	raw, _ := json.Marshal(payload)
	req := httptest.NewRequest(http.MethodPost, "/v1/employer/shortlist", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if bytes.Contains(rec.Body.Bytes(), []byte("jane@example.com")) {
		t.Fatalf("blind mode leaked email address: %s", rec.Body.String())
	}
}

func TestRBACHierarchyForTenantIsolation(t *testing.T) {
	cases := []struct {
		memberRole   string
		requiredRole string
		want         bool
	}{
		{"owner", "recruiter", true},
		{"recruiter", "hiring_manager", true},
		{"hiring_manager", "recruiter", false},
		{"viewer", "hiring_manager", false},
		{"viewer", "viewer", true},
		{"", "viewer", false},
		{"outsider", "viewer", false},
	}
	for _, tc := range cases {
		if got := auth.RoleAllows(tc.memberRole, tc.requiredRole); got != tc.want {
			t.Fatalf("RoleAllows(%q, %q) = %v, want %v", tc.memberRole, tc.requiredRole, got, tc.want)
		}
	}
}

func TestShortlistCapsSyncBatchSize(t *testing.T) {
	srv := newTestServer()
	candidates := make([]map[string]string, 101)
	for i := range candidates {
		candidates[i] = map[string]string{"fullName": "Cand", "resumeText": "Go PostgreSQL experience across 3 years building APIs."}
	}
	raw, _ := json.Marshal(map[string]any{
		"jobDescription": "Hiring a Backend Engineer skilled in Go, PostgreSQL, Docker, and Kubernetes.",
		"candidates":     candidates,
	})
	req := httptest.NewRequest(http.MethodPost, "/v1/employer/shortlist", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for >100 candidates, got %d", rec.Code)
	}
}

func TestPublicCompanyStatelessMode(t *testing.T) {
	srv := newTestServer()
	req := httptest.NewRequest(http.MethodGet, "/v1/companies/acme-corp/public", nil)
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 in stateless mode, got %d", rec.Code)
	}
}

func TestTailorEndpointEvidenceLocked(t *testing.T) {
	srv := newTestServer()
	raw, _ := json.Marshal(map[string]string{
		"resumeText":     "Experience\n- Worked on Go APIs and PostgreSQL migrations for customer billing\nSkills\nGo, PostgreSQL",
		"jobDescription": "Hiring Backend Engineer with Go, PostgreSQL, Redis, and Kubernetes experience.",
	})
	req := httptest.NewRequest(http.MethodPost, "/v1/tailor", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
	}
	if !bytes.Contains(rec.Body.Bytes(), []byte("[ADD METRIC:")) {
		t.Fatalf("expected [ADD METRIC: prompt in tailor output: %s", rec.Body.String())
	}
}
