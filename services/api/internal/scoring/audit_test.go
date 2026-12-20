package scoring

import (
	"slices"
	"testing"
)

func TestAnalyzeDetailedClaimVsProofAndGeneralMode(t *testing.T) {
	resume := `Alex Rivera · alex@example.com · github.com/alex
Summary
Backend engineer with 4 years of experience building APIs.

Experience
- Built Golang REST API services reducing p95 latency by 38% across 15000 requests.
- Responsible for deploying Docker containers with CI/CD pipelines.

Skills
Go, Docker, Kubernetes, Redis, PostgreSQL

Education
B.Tech Computer Science`

	res := AnalyzeDetailed(resume, "", nil)
	if res.Mode != "general" {
		t.Fatalf("expected general mode, got %s", res.Mode)
	}
	if len(res.Pillars) != 5 {
		t.Fatalf("expected 5 pillars, got %d", len(res.Pillars))
	}
	if !slices.Contains(res.ClaimedNotProven, "kubernetes") || !slices.Contains(res.ClaimedNotProven, "redis") {
		t.Fatalf("expected kubernetes and redis in ClaimedNotProven, got %v", res.ClaimedNotProven)
	}
	if len(res.WeakBullets) == 0 {
		t.Fatalf("expected passive bullet detection for 'Responsible for...'")
	}
}

func TestAnalyzeDetailedTargetedMatch(t *testing.T) {
	resume := `Jordan Lee · jordan@example.com · +1 415 555 0199
Experience
- Designed PostgreSQL schemas and Go REST API microservices serving 20000 users with 99.9% uptime.
- Managed Kubernetes clusters and Terraform deployments with GitHub Actions CI/CD.`
	jd := `Requirements:
- Strong experience in Golang, Postgres, K8s, Docker, Redis, and CI/CD.`

	res := AnalyzeDetailed(resume, jd, []string{"Go", "PostgreSQL"})
	if res.Mode != "targeted" {
		t.Fatalf("expected targeted mode, got %s", res.Mode)
	}
	if res.OverallScore < 65 {
		t.Fatalf("expected strong targeted score, got %d", res.OverallScore)
	}
	if !slices.Contains(res.MissingSkills, "redis") {
		t.Fatalf("expected redis to be missing, got %v", res.MissingSkills)
	}
}
