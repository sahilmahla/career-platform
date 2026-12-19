package scoring

import (
	"strings"
	"testing"
)

func TestEvaluateUsesAliasesMustHaveGatesAndBlindMode(t *testing.T) {
	jd := `
Senior Backend Engineer
Requirements:
- Production experience with Golang, Postgres, Docker, CI/CD, and Kubernetes
- REST API design and automated unit testing
`
	resume := `
Priya Nair | priya@example.com | +91-98765-43210
Summary
5 years experience shipping reliable backend systems.
Experience
- Built Go REST APIs with PostgreSQL and K8s reducing latency by 42% for 30000 users.
- Automated CI/CD with Docker and unit testing.
Skills
Go, PostgreSQL, Kubernetes, Docker, CI/CD
`
	normal := Evaluate("", resume, jd, []string{"golang", "postgres"}, false)
	if normal.MatchScore < 75 {
		t.Fatalf("expected strong match >= 75, got %d (%s)", normal.MatchScore, normal.Reason)
	}
	if normal.Verdict != "strong_shortlist" {
		t.Fatalf("expected strong_shortlist, got %s", normal.Verdict)
	}
	if len(normal.MissingMustHaves) != 0 {
		t.Fatalf("expected aliases golang/postgres to match Go/PostgreSQL, missing=%v", normal.MissingMustHaves)
	}

	blind := Evaluate("", resume, jd, []string{"golang", "postgres"}, true)
	if !blind.BlindMasked || blind.Email != "" || blind.Phone != "" || strings.Contains(blind.FullName, "Priya") {
		t.Fatalf("expected blind screening to mask identity, got %+v", blind)
	}
}
