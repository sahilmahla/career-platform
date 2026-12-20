package jobs

import (
	"context"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// ValidateExternalFetchURL enforces SSRF safety before any background liveness request.
// Rejects non-HTTP(S) schemes, localhost, link-local metadata endpoints, and private IP ranges.
func ValidateExternalFetchURL(raw string) error {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil {
		return ErrUnsafeURL
	}
	if u.Scheme != "https" && u.Scheme != "http" {
		return ErrUnsafeURL
	}
	host := strings.ToLower(u.Hostname())
	if host == "" || host == "localhost" || strings.HasSuffix(host, ".local") || strings.HasSuffix(host, ".internal") {
		return ErrUnsafeURL
	}
	if ip := net.ParseIP(host); ip != nil {
		if ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsUnspecified() {
			return ErrUnsafeURL
		}
	}
	return nil
}

// LivenessResult reports whether an external employer posting URL appears live or expired.
type LivenessResult struct {
	Alive      bool
	StatusCode int
	Reason     string
}

// CheckJobURLAlive performs an SSRF-safe HEAD (fallback GET byte-range) check with a short timeout.
// Every redirect hop is re-validated via ValidateExternalFetchURL.
func CheckJobURLAlive(ctx context.Context, client *http.Client, rawURL string) LivenessResult {
	if err := ValidateExternalFetchURL(rawURL); err != nil {
		return LivenessResult{Alive: false, Reason: err.Error()}
	}
	reqCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()

	c := &http.Client{
		Timeout:   3 * time.Second,
		Transport: http.DefaultTransport,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 4 {
				return ErrUnsafeURL
			}
			return ValidateExternalFetchURL(req.URL.String())
		},
	}
	if client != nil && client.Transport != nil {
		c.Transport = client.Transport
	}

	req, err := http.NewRequestWithContext(reqCtx, http.MethodHead, rawURL, nil)
	if err != nil {
		return LivenessResult{Alive: false, Reason: "invalid request"}
	}
	req.Header.Set("User-Agent", "ProofFit-LivenessCheck/1.0")

	resp, err := c.Do(req)
	if err == nil {
		_ = resp.Body.Close()
		if resp.StatusCode == http.StatusMethodNotAllowed || resp.StatusCode == http.StatusForbidden {
			return fallbackRangeGet(reqCtx, c, rawURL)
		}
		if resp.StatusCode == http.StatusNotFound || resp.StatusCode == http.StatusGone {
			return LivenessResult{Alive: false, StatusCode: resp.StatusCode, Reason: "expired_status"}
		}
		return LivenessResult{Alive: resp.StatusCode < 500, StatusCode: resp.StatusCode, Reason: "ok"}
	}
	return LivenessResult{Alive: false, Reason: err.Error()}
}

func fallbackRangeGet(ctx context.Context, c *http.Client, rawURL string) LivenessResult {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return LivenessResult{Alive: false, Reason: "invalid fallback request"}
	}
	req.Header.Set("Range", "bytes=0-0")
	req.Header.Set("User-Agent", "ProofFit-LivenessCheck/1.0")
	resp, err := c.Do(req)
	if err != nil {
		return LivenessResult{Alive: false, Reason: err.Error()}
	}
	_ = resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound || resp.StatusCode == http.StatusGone {
		return LivenessResult{Alive: false, StatusCode: resp.StatusCode, Reason: "expired_status"}
	}
	return LivenessResult{Alive: resp.StatusCode < 500, StatusCode: resp.StatusCode, Reason: "ok"}
}

// ErrUnsafeURL is returned when an external job URL violates SSRF safety policy.
var ErrUnsafeURL = &urlError{msg: "url rejected by SSRF safety policy"}

type urlError struct {
	msg string
}

func (e *urlError) Error() string { return e.msg }
