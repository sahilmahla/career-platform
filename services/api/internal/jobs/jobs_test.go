package jobs

import (
	"testing"
	"time"
)

func TestDeduplicatePrefersDirectOverPublicAPI(t *testing.T) {
	now := time.Now().UTC()
	recent := now.Add(-2 * time.Hour)

	in := []Listing{
		{
			Source:          SourcePublicAPI,
			CompanyName:     "Acme Corp",
			Title:           "Senior Backend Engineer",
			Location:        "Remote",
			DescriptionText: "Build Go APIs.",
			PostedAt:        &recent,
		},
		{
			Source:          SourceDirect,
			CompanyName:     "acme corp ",
			Title:           "senior backend engineer",
			Location:        "remote",
			DescriptionText: "Build Go and PostgreSQL APIs with full ownership and great compensation.",
			SalaryMin:       120000,
			CompanyVerified: true,
			PostedAt:        &recent,
		},
	}

	out := Deduplicate(in, now)
	if len(out) != 1 {
		t.Fatalf("expected 1 deduplicated listing, got %d", len(out))
	}
	if out[0].Source != SourceDirect {
		t.Fatalf("expected direct listing to win dedup, got %s", out[0].Source)
	}
	if out[0].Category != "engineering" {
		t.Fatalf("expected engineering category, got %s", out[0].Category)
	}
	if out[0].FreshnessBadge != "Posted today" {
		t.Fatalf("expected Posted today badge, got %s", out[0].FreshnessBadge)
	}
}

func TestSmartExpiryRules(t *testing.T) {
	now := time.Now().UTC()
	old := now.Add(-35 * 24 * time.Hour)
	fresh := now.Add(-3 * 24 * time.Hour)

	if d := ShouldExpire(Listing{Source: SourcePublicAPI, PostedAt: &fresh, MissingRuns: 2}, now); !d.Expired {
		t.Fatalf("expected 2 missed sync runs to expire listing")
	}
	if d := ShouldExpire(Listing{Source: SourceDirect, PostedAt: &old}, now); !d.Expired {
		t.Fatalf("expected 35-day-old listing to expire")
	}
	if d := ShouldExpire(Listing{Source: SourceDirect, PostedAt: &fresh, AbuseReports: 2}, now); !d.Expired {
		t.Fatalf("expected 2 abuse reports to pause listing")
	}
	if d := ShouldExpire(Listing{Source: SourceDirect, PostedAt: &fresh}, now); d.Expired {
		t.Fatalf("did not expect fresh direct listing to expire: %+v", d)
	}
}

func TestMiddlemanHostBlocking(t *testing.T) {
	if IsSafeDirectURL("https://www.indeed.com/viewjob?jk=123", false) {
		t.Fatalf("expected indeed.com redirect to be blocked for direct URLs")
	}
	if !IsSafeDirectURL("https://acme.example.com/careers/backend", false) {
		t.Fatalf("expected direct company career URL to be allowed")
	}
}
