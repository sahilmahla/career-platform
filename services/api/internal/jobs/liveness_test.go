package jobs

import "testing"

func TestValidateExternalFetchURLBlocksSSRF(t *testing.T) {
	blocked := []string{
		"http://127.0.0.1:8080/healthz",
		"http://localhost/admin",
		"http://169.254.169.254/latest/meta-data/",
		"http://10.0.0.5/internal",
		"http://192.168.1.1/router",
		"http://172.16.0.1/secret",
		"file:///etc/passwd",
		"ftp://example.com/file",
		"http://service.internal/api",
	}
	for _, raw := range blocked {
		if err := ValidateExternalFetchURL(raw); err == nil {
			t.Fatalf("expected SSRF guard to block %q", raw)
		}
	}

	allowed := []string{
		"https://acme.example.com/careers/backend-engineer",
		"https://remotive.com/remote-jobs/software-dev/test-123",
	}
	for _, raw := range allowed {
		if err := ValidateExternalFetchURL(raw); err != nil {
			t.Fatalf("expected SSRF guard to allow %q, got %v", raw, err)
		}
	}
}
