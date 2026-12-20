package jobs

import (
	"crypto/sha256"
	"encoding/hex"
	"net/url"
	"strings"
	"time"
)

// SourceKind identifies a permitted job ingestion channel.
type SourceKind string

const (
	SourceDirect      SourceKind = "direct"
	SourceEmployerATS SourceKind = "employer_ats_sync"
	SourceCurated     SourceKind = "curated_direct"
	SourcePublicAPI   SourceKind = "public_api"
	SourceLicensed    SourceKind = "licensed_feed"
)

// TrustPriority orders duplicate resolution so direct listings always beat syndicated copies.
var TrustPriority = map[SourceKind]int{
	SourceDirect:      100,
	SourceEmployerATS: 85,
	SourceCurated:     70,
	SourceLicensed:    55,
	SourcePublicAPI:   40,
}

// WhiteCollarCategories defines the multi-category taxonomy supported from day one.
var WhiteCollarCategories = []string{
	"engineering",
	"data-ai",
	"product",
	"design",
	"marketing",
	"sales",
	"finance",
	"operations",
	"hr",
	"support",
	"other",
}

// Listing is the normalized representation shared across all source adapters.
type Listing struct {
	Source          SourceKind `json:"source"`
	SourceJobID     string     `json:"sourceJobId"`
	SourceURL       string     `json:"sourceUrl"`
	CompanyName     string     `json:"companyName"`
	Title           string     `json:"title"`
	Location        string     `json:"location"`
	WorkMode        string     `json:"workMode"`
	Category        string     `json:"category"`
	SalaryMin       int        `json:"salaryMin,omitempty"`
	SalaryMax       int        `json:"salaryMax,omitempty"`
	SalaryCurrency  string     `json:"salaryCurrency,omitempty"`
	DescriptionText string     `json:"descriptionText"`
	PostedAt        *time.Time `json:"postedAt,omitempty"`
	ExpiresAt       *time.Time `json:"expiresAt,omitempty"`
	CompanyVerified bool       `json:"companyVerified"`
	MissingRuns     int        `json:"missingRuns"`
	AbuseReports    int        `json:"abuseReports"`
	DedupKey        string     `json:"dedupKey"`
	QualityScore    int        `json:"qualityScore"`
	FreshnessBadge  string     `json:"freshnessBadge"`
}

// DisallowedMiddlemanHosts blocks redirect chains through competing aggregator boards.
var DisallowedMiddlemanHosts = []string{
	"indeed.com",
	"jooble.org",
	"ziprecruiter.com",
	"glassdoor.com",
	"simplyhired.com",
}

// IsSafeDirectURL verifies HTTP(S) scheme and blocks known middleman aggregator redirect hosts.
func IsSafeDirectURL(raw string, allowPublicAPI bool) bool {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") || u.Host == "" {
		return false
	}
	host := strings.ToLower(u.Hostname())
	if !allowPublicAPI {
		for _, blocked := range DisallowedMiddlemanHosts {
			if host == blocked || strings.HasSuffix(host, "."+blocked) {
				return false
			}
		}
	}
	return true
}

// ClassifyCategory assigns a normalized white-collar category from role title and description.
func ClassifyCategory(title, description string) string {
	text := strings.ToLower(title + " " + description)
	titleLower := strings.ToLower(title)

	checks := []struct {
		category string
		terms    []string
	}{
		{"data-ai", []string{"data scientist", "machine learning", "ml engineer", "ai engineer", "analytics", "data analyst", "data engineer", "bi analyst"}},
		{"engineering", []string{"software", "backend", "frontend", "full-stack", "fullstack", "devops", "sre", "platform engineer", "cloud engineer", "cloud architect", "security engineer", "go engineer", "systems engineer", "site reliability", "mobile", "qa engineer", "sdet", "developer", "golang", "python", "kubernetes", "postgresql"}},
		{"product", []string{"product manager", "product owner", "head of product", "group pm"}},
		{"design", []string{"product designer", "ux", "ui designer", "brand designer", "graphic designer", "design lead"}},
		{"marketing", []string{"marketing", "seo", "content strategist", "growth manager", "demand gen", "social media"}},
		{"sales", []string{"account executive", "sales", "sdr", "bdr", "partnerships", "business development"}},
		{"finance", []string{"finance", "accountant", "controller", "fp&a", "financial analyst", "audit"}},
		{"hr", []string{"recruiter", "talent acquisition", "people ops", "human resources", "hrbp"}},
		{"support", []string{"customer support", "customer success", "technical support", "support specialist"}},
		{"operations", []string{"operations", "program manager", "project manager", "supply chain", "chief of staff"}},
	}

	for _, c := range checks {
		for _, term := range c.terms {
			if strings.Contains(titleLower, term) {
				return c.category
			}
		}
	}
	for _, c := range checks {
		for _, term := range c.terms {
			if strings.Contains(text, term) {
				return c.category
			}
		}
	}
	return "other"
}

// CanonicalDedupKey computes a stable hash across sources for duplicate detection.
func CanonicalDedupKey(company, title, location string) string {
	norm := func(s string) string {
		s = strings.ToLower(strings.TrimSpace(s))
		return strings.Join(strings.Fields(s), " ")
	}
	raw := norm(company) + "|" + norm(title) + "|" + norm(location)
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])[:20]
}

// ComputeQualityScore scores a job listing (0-100) for ranking freshness and transparency.
func ComputeQualityScore(l Listing, now time.Time) (int, string) {
	score := 0
	if l.Source == SourceDirect {
		score += 35
	} else if l.Source == SourceEmployerATS {
		score += 25
	} else if l.Source == SourceCurated {
		score += 20
	} else {
		score += 10
	}
	if l.CompanyVerified {
		score += 15
	}
	if l.SalaryMin > 0 || l.SalaryMax > 0 {
		score += 20
	}
	if len(strings.Fields(l.DescriptionText)) >= 80 {
		score += 15
	}

	freshness := "Active"
	if l.PostedAt != nil {
		age := now.Sub(*l.PostedAt)
		switch {
		case age <= 24*time.Hour:
			score += 15
			freshness = "Posted today"
		case age <= 7*24*time.Hour:
			score += 10
			freshness = "This week"
		case age <= 14*24*time.Hour:
			score += 5
			freshness = "Recent"
		default:
			freshness = "Older"
		}
	}
	if score > 100 {
		score = 100
	}
	return score, freshness
}

// Deduplicate keeps the highest-trust, highest-quality copy of each canonical role.
func Deduplicate(items []Listing, now time.Time) []Listing {
	best := make(map[string]Listing, len(items))
	for _, item := range items {
		if item.Category == "" {
			item.Category = ClassifyCategory(item.Title, item.DescriptionText)
		}
		if item.DedupKey == "" {
			item.DedupKey = CanonicalDedupKey(item.CompanyName, item.Title, item.Location)
		}
		item.QualityScore, item.FreshnessBadge = ComputeQualityScore(item, now)

		existing, ok := best[item.DedupKey]
		if !ok {
			best[item.DedupKey] = item
			continue
		}
		newTrust := TrustPriority[item.Source]
		oldTrust := TrustPriority[existing.Source]
		if newTrust > oldTrust || (newTrust == oldTrust && item.QualityScore > existing.QualityScore) {
			best[item.DedupKey] = item
		}
	}

	out := make([]Listing, 0, len(best))
	for _, v := range best {
		out = append(out, v)
	}
	return out
}

// ExpiryDecision describes whether a job listing should be archived and why.
type ExpiryDecision struct {
	Expired bool
	Reason  string
}

// ShouldExpire applies the smart expiry policy across direct, synced, and external postings.
func ShouldExpire(l Listing, now time.Time) ExpiryDecision {
	if l.AbuseReports >= 2 {
		return ExpiryDecision{Expired: true, Reason: "paused_after_community_reports"}
	}
	if l.ExpiresAt != nil && now.After(*l.ExpiresAt) {
		return ExpiryDecision{Expired: true, Reason: "past_explicit_expiry"}
	}
	if (l.Source == SourceEmployerATS || l.Source == SourcePublicAPI || l.Source == SourceLicensed) && l.MissingRuns >= 2 {
		return ExpiryDecision{Expired: true, Reason: "missing_from_two_sync_runs"}
	}
	if l.PostedAt != nil {
		age := now.Sub(*l.PostedAt)
		maxTTL := 30 * 24 * time.Hour
		if l.Source == SourcePublicAPI && l.ExpiresAt != nil {
			maxTTL = 45 * 24 * time.Hour
		}
		if age > maxTTL {
			return ExpiryDecision{Expired: true, Reason: "ttl_exceeded"}
		}
	}
	return ExpiryDecision{Expired: false}
}
