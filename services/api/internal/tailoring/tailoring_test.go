package tailoring

import (
	"regexp"
	"strings"
	"testing"
)

func TestBuildNeverInventsNumbers(t *testing.T) {
	resume := `Summary
Backend engineer experienced in Go and PostgreSQL.
Experience
- Worked on payment API endpoints and database migrations
- Reduced API p95 latency by 42% using PostgreSQL composite indexes
Skills
Go, PostgreSQL`
	jd := "Hiring Backend Engineer skilled in Go, PostgreSQL, Redis, and Kubernetes."

	res := Build(resume, jd)
	if len(res.Diffs) < 2 {
		t.Fatalf("expected at least 2 diffs, got %d", len(res.Diffs))
	}

	digitsRe := regexp.MustCompile(`\d+`)
	for _, d := range res.Diffs {
		if d.SourceFactID == "" {
			t.Fatal("diff missing sourceFactId")
		}
		if strings.Contains(d.Original, "Worked on") && !strings.Contains(d.Proposed, "Delivered") {
			t.Errorf("expected weak verb rewrite, got %q", d.Proposed)
		}
		if !digitsRe.MatchString(d.Original) {
			if digitsRe.MatchString(d.Proposed) {
				t.Errorf("fabricated number detected in proposed bullet: %q", d.Proposed)
			}
			if !d.NeedsMetric || !strings.Contains(d.Proposed, "[ADD METRIC:") {
				t.Errorf("expected metric prompt for unquantified bullet, got %+v", d)
			}
		}
	}
	if len(res.HonestGaps) == 0 {
		t.Errorf("expected honest gaps for Redis/Kubernetes, got none")
	}
}
