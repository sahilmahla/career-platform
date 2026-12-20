package jobs

import (
	"net"
	"net/url"
	"strings"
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

// ErrUnsafeURL is returned when an external job URL violates SSRF safety policy.
var ErrUnsafeURL = &urlError{msg: "url rejected by SSRF safety policy"}

type urlError struct {
	msg string
}

func (e *urlError) Error() string { return e.msg }
