package jobs

import (
	"context"
	"net/http"
	"testing"
)

func TestValidateExternalFetchURL(t *testing.T) {
	blocked := []string{
		"http://localhost/health",
		"http://127.0.0.1:8080/admin",
		"http://169.254.169.254/latest/meta-data/",
		"http://10.0.0.5/internal",
		"http://192.168.1.10/router",
		"http://172.16.0.1/metrics",
		"http://service.internal/jobs",
		"http://printer.local/",
		"file:///etc/passwd",
		"ftp://example.com/file",
		"",
	}
	for _, u := range blocked {
		if err := ValidateExternalFetchURL(u); err == nil {
			t.Errorf("expected SSRF block for %q, got nil", u)
		}
	}

	allowed := []string{
		"https://careers.example.com/jobs/backend-engineer",
		"https://jobs.lever.co/acme/1234",
	}
	for _, u := range allowed {
		if err := ValidateExternalFetchURL(u); err != nil {
			t.Errorf("expected allow for %q, got %v", u, err)
		}
	}
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestCheckJobURLAlive(t *testing.T) {
	// Blocked SSRF URL must fail without making any network call.
	res := CheckJobURLAlive(context.Background(), nil, "http://169.254.169.254/latest/meta-data/")
	if res.Alive {
		t.Fatal("expected SSRF target to be rejected")
	}

	// Simulated 410 Gone marks posting expired.
	goneClient := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			return &http.Response{StatusCode: http.StatusGone, Body: http.NoBody, Header: make(http.Header)}, nil
		}),
	}
	res = CheckJobURLAlive(context.Background(), goneClient, "https://careers.example.com/jobs/old")
	if res.Alive || res.StatusCode != http.StatusGone {
		t.Fatalf("expected expired 410 result, got %+v", res)
	}

	// Simulated 405 on HEAD falls back to ranged GET and succeeds.
	calls := 0
	fallbackClient := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			calls++
			if r.Method == http.MethodHead {
				return &http.Response{StatusCode: http.StatusMethodNotAllowed, Body: http.NoBody, Header: make(http.Header)}, nil
			}
			if r.Header.Get("Range") != "bytes=0-0" {
				t.Errorf("expected Range: bytes=0-0 header on fallback GET")
			}
			return &http.Response{StatusCode: http.StatusPartialContent, Body: http.NoBody, Header: make(http.Header)}, nil
		}),
	}
	res = CheckJobURLAlive(context.Background(), fallbackClient, "https://careers.example.com/jobs/live")
	if !res.Alive || calls != 2 {
		t.Fatalf("expected alive via fallback GET (2 calls), got %+v calls=%d", res, calls)
	}
}
