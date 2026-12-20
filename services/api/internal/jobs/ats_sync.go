package jobs

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"
)

const maxBoardResponseBytes = 2 * 1024 * 1024

var (
	validBoardSlug = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9_-]{0,80}$`)
	htmlTagRe      = regexp.MustCompile(`<[^>]+>`)
)

func stripTags(s string) string {
	clean := htmlTagRe.ReplaceAllString(s, " ")
	clean = strings.ReplaceAll(clean, "&nbsp;", " ")
	clean = strings.ReplaceAll(clean, "&amp;", "&")
	clean = strings.ReplaceAll(clean, "&lt;", "<")
	clean = strings.ReplaceAll(clean, "&gt;", ">")
	return strings.Join(strings.Fields(clean), " ")
}

func inferWorkMode(location, text string) string {
	combined := strings.ToLower(location + " " + text)
	if strings.Contains(combined, "remote") {
		return "remote"
	}
	if strings.Contains(combined, "hybrid") {
		return "hybrid"
	}
	return "onsite"
}

func safeJSONGet(ctx context.Context, client *http.Client, rawURL string, dest any) error {
	if err := ValidateExternalFetchURL(rawURL); err != nil {
		return err
	}
	reqCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	c := &http.Client{
		Timeout:   5 * time.Second,
		Transport: http.DefaultTransport,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 3 {
				return ErrUnsafeURL
			}
			return ValidateExternalFetchURL(req.URL.String())
		},
	}
	if client != nil && client.Transport != nil {
		c.Transport = client.Transport
	}

	req, err := http.NewRequestWithContext(reqCtx, http.MethodGet, rawURL, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "ProofFit-ATSSync/1.0")

	resp, err := c.Do(req)
	if err != nil {
		return err
	}
	defer func() { _ = resp.Body.Close() }()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("ats feed returned HTTP %d", resp.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, maxBoardResponseBytes))
	if err != nil {
		return err
	}
	return json.Unmarshal(body, dest)
}

// FetchGreenhouseBoard fetches an opted-in employer's public Greenhouse job board JSON.
func FetchGreenhouseBoard(ctx context.Context, client *http.Client, companySlug, companyName string) ([]Listing, error) {
	if !validBoardSlug.MatchString(companySlug) {
		return nil, fmt.Errorf("invalid greenhouse board slug")
	}
	var payload struct {
		Jobs []struct {
			ID          int64  `json:"id"`
			Title       string `json:"title"`
			AbsoluteURL string `json:"absolute_url"`
			UpdatedAt   string `json:"updated_at"`
			Content     string `json:"content"`
			Location    struct {
				Name string `json:"name"`
			} `json:"location"`
		} `json:"jobs"`
	}
	endpoint := "https://boards-api.greenhouse.io/v1/boards/" + companySlug + "/jobs?content=true"
	if err := safeJSONGet(ctx, client, endpoint, &payload); err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	out := make([]Listing, 0, len(payload.Jobs))
	for _, j := range payload.Jobs {
		if !IsSafeDirectURL(j.AbsoluteURL, false) {
			continue
		}
		desc := stripTags(j.Content)
		var posted *time.Time
		if t, err := time.Parse(time.RFC3339, j.UpdatedAt); err == nil {
			posted = &t
		}
		l := Listing{
			Source:          SourceEmployerATS,
			SourceJobID:     fmt.Sprintf("gh-%d", j.ID),
			SourceURL:       j.AbsoluteURL,
			CompanyName:     companyName,
			Title:           strings.TrimSpace(j.Title),
			Location:        strings.TrimSpace(j.Location.Name),
			WorkMode:        inferWorkMode(j.Location.Name, desc),
			DescriptionText: desc,
			PostedAt:        posted,
			CompanyVerified: true,
		}
		l.Category = ClassifyCategory(l.Title, l.DescriptionText)
		l.DedupKey = CanonicalDedupKey(l.CompanyName, l.Title, l.Location)
		l.QualityScore, l.FreshnessBadge = ComputeQualityScore(l, now)
		out = append(out, l)
	}
	return out, nil
}

// FetchLeverBoard fetches an opted-in employer's public Lever postings JSON.
func FetchLeverBoard(ctx context.Context, client *http.Client, companySlug, companyName string) ([]Listing, error) {
	if !validBoardSlug.MatchString(companySlug) {
		return nil, fmt.Errorf("invalid lever board slug")
	}
	var payload []struct {
		ID               string `json:"id"`
		Text             string `json:"text"`
		HostedURL        string `json:"hostedUrl"`
		CreatedAt        int64  `json:"createdAt"`
		DescriptionPlain string `json:"descriptionPlain"`
		Categories       struct {
			Location string `json:"location"`
		} `json:"categories"`
	}
	endpoint := "https://api.lever.co/v0/postings/" + companySlug + "?mode=json"
	if err := safeJSONGet(ctx, client, endpoint, &payload); err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	out := make([]Listing, 0, len(payload))
	for _, j := range payload {
		if !IsSafeDirectURL(j.HostedURL, false) {
			continue
		}
		desc := strings.TrimSpace(j.DescriptionPlain)
		var posted *time.Time
		if j.CreatedAt > 0 {
			t := time.UnixMilli(j.CreatedAt).UTC()
			posted = &t
		}
		l := Listing{
			Source:          SourceEmployerATS,
			SourceJobID:     "lv-" + j.ID,
			SourceURL:       j.HostedURL,
			CompanyName:     companyName,
			Title:           strings.TrimSpace(j.Text),
			Location:        strings.TrimSpace(j.Categories.Location),
			WorkMode:        inferWorkMode(j.Categories.Location, desc),
			DescriptionText: desc,
			PostedAt:        posted,
			CompanyVerified: true,
		}
		l.Category = ClassifyCategory(l.Title, l.DescriptionText)
		l.DedupKey = CanonicalDedupKey(l.CompanyName, l.Title, l.Location)
		l.QualityScore, l.FreshnessBadge = ComputeQualityScore(l, now)
		out = append(out, l)
	}
	return out, nil
}

// FetchAshbyBoard fetches an opted-in employer's public Ashby job board JSON.
func FetchAshbyBoard(ctx context.Context, client *http.Client, companySlug, companyName string) ([]Listing, error) {
	if !validBoardSlug.MatchString(companySlug) {
		return nil, fmt.Errorf("invalid ashby board slug")
	}
	var payload struct {
		Jobs []struct {
			ID               string `json:"id"`
			Title            string `json:"title"`
			Location         string `json:"location"`
			JobURL           string `json:"jobUrl"`
			PublishedAt      string `json:"publishedAt"`
			IsRemote         bool   `json:"isRemote"`
			DescriptionPlain string `json:"descriptionPlain"`
		} `json:"jobs"`
	}
	endpoint := "https://api.ashbyhq.com/posting-api/job-board/" + companySlug
	if err := safeJSONGet(ctx, client, endpoint, &payload); err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	out := make([]Listing, 0, len(payload.Jobs))
	for _, j := range payload.Jobs {
		if !IsSafeDirectURL(j.JobURL, false) {
			continue
		}
		workMode := inferWorkMode(j.Location, j.DescriptionPlain)
		if j.IsRemote {
			workMode = "remote"
		}
		var posted *time.Time
		if t, err := time.Parse(time.RFC3339, j.PublishedAt); err == nil {
			posted = &t
		}
		l := Listing{
			Source:          SourceEmployerATS,
			SourceJobID:     "as-" + j.ID,
			SourceURL:       j.JobURL,
			CompanyName:     companyName,
			Title:           strings.TrimSpace(j.Title),
			Location:        strings.TrimSpace(j.Location),
			WorkMode:        workMode,
			DescriptionText: strings.TrimSpace(j.DescriptionPlain),
			PostedAt:        posted,
			CompanyVerified: true,
		}
		l.Category = ClassifyCategory(l.Title, l.DescriptionText)
		l.DedupKey = CanonicalDedupKey(l.CompanyName, l.Title, l.Location)
		l.QualityScore, l.FreshnessBadge = ComputeQualityScore(l, now)
		out = append(out, l)
	}
	return out, nil
}

// FetchSmartRecruitersBoard fetches an employer's public SmartRecruiters postings JSON.
// Optional countryCode (e.g. "in") narrows the slice to a target country for high-volume regional sync.
func FetchSmartRecruitersBoard(ctx context.Context, client *http.Client, companySlug, companyName, countryCode string, offset int) ([]Listing, int, error) {
	if !validBoardSlug.MatchString(companySlug) {
		return nil, 0, fmt.Errorf("invalid smartrecruiters board slug")
	}
	var payload struct {
		TotalFound int `json:"totalFound"`
		Content    []struct {
			ID           string `json:"id"`
			Name         string `json:"name"`
			ReleasedDate string `json:"releasedDate"`
			Location     struct {
				City    string `json:"city"`
				Region  string `json:"region"`
				Country string `json:"country"`
				Remote  bool   `json:"remote"`
				Hybrid  bool   `json:"hybrid"`
			} `json:"location"`
		} `json:"content"`
	}
	endpoint := fmt.Sprintf("https://api.smartrecruiters.com/v1/companies/%s/postings?limit=100&offset=%d", companySlug, offset)
	if cc := strings.ToLower(strings.TrimSpace(countryCode)); len(cc) == 2 {
		endpoint += "&country=" + cc
	}
	if err := safeJSONGet(ctx, client, endpoint, &payload); err != nil {
		return nil, 0, err
	}
	now := time.Now().UTC()
	out := make([]Listing, 0, len(payload.Content))
	for _, j := range payload.Content {
		if j.ID == "" || strings.TrimSpace(j.Name) == "" {
			continue
		}
		targetURL := "https://jobs.smartrecruiters.com/" + companySlug + "/" + j.ID
		if !IsSafeDirectURL(targetURL, false) {
			continue
		}
		locParts := []string{}
		if s := strings.TrimSpace(j.Location.City); s != "" {
			locParts = append(locParts, s)
		}
		if s := strings.TrimSpace(j.Location.Region); s != "" {
			locParts = append(locParts, s)
		}
		if s := strings.ToUpper(strings.TrimSpace(j.Location.Country)); s != "" {
			locParts = append(locParts, s)
		}
		loc := strings.Join(locParts, ", ")
		workMode := inferWorkMode(loc, "")
		if j.Location.Remote {
			workMode = "remote"
		} else if j.Location.Hybrid {
			workMode = "hybrid"
		}
		var posted *time.Time
		if t, err := time.Parse(time.RFC3339, j.ReleasedDate); err == nil {
			posted = &t
		}
		l := Listing{
			Source:          SourceEmployerATS,
			SourceJobID:     "sr-" + companySlug + "-" + j.ID,
			SourceURL:       targetURL,
			CompanyName:     companyName,
			Title:           strings.TrimSpace(j.Name),
			Location:        loc,
			WorkMode:        workMode,
			DescriptionText: fmt.Sprintf("%s is hiring a %s (%s).", companyName, strings.TrimSpace(j.Name), loc),
			PostedAt:        posted,
			CompanyVerified: true,
		}
		l.Category = ClassifyCategory(l.Title, l.DescriptionText)
		l.DedupKey = CanonicalDedupKey(l.CompanyName, l.Title, l.Location)
		l.QualityScore, l.FreshnessBadge = ComputeQualityScore(l, now)
		out = append(out, l)
	}
	return out, payload.TotalFound, nil
}
