package jobs

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"
)

func mockJSONClient(body string) *http.Client {
	return &http.Client{
		Transport: roundTripFunc(func(_ *http.Request) (*http.Response, error) {
			return &http.Response{
				StatusCode: http.StatusOK,
				Body:       io.NopCloser(strings.NewReader(body)),
				Header:     http.Header{"Content-Type": []string{"application/json"}},
			}, nil
		}),
	}
}

func TestFetchGreenhouseLeverAshby(t *testing.T) {
	if _, err := FetchGreenhouseBoard(context.Background(), nil, "../bad/slug", "Bad"); err == nil {
		t.Fatal("expected invalid slug rejection")
	}

	gh := mockJSONClient(`{"jobs":[{"id":42,"title":"Senior Go Engineer","absolute_url":"https://boards.greenhouse.io/acme/jobs/42","updated_at":"2026-12-19T10:00:00Z","content":"<p>Build <b>Go</b> &amp; PostgreSQL APIs.</p>","location":{"name":"Remote - EU"}}]}`)
	ghJobs, err := FetchGreenhouseBoard(context.Background(), gh, "acme", "Acme")
	if err != nil || len(ghJobs) != 1 || ghJobs[0].WorkMode != "remote" || ghJobs[0].Category != "engineering" {
		t.Fatalf("unexpected greenhouse output: err=%v jobs=%+v", err, ghJobs)
	}
	if strings.Contains(ghJobs[0].DescriptionText, "<p>") {
		t.Errorf("HTML not stripped: %q", ghJobs[0].DescriptionText)
	}

	lv := mockJSONClient(`[{"id":"abc","text":"Product Designer","hostedUrl":"https://jobs.lever.co/acme/abc","createdAt":1766138400000,"descriptionPlain":"Design systems in Figma","categories":{"location":"London Hybrid"}}]`)
	lvJobs, err := FetchLeverBoard(context.Background(), lv, "acme", "Acme")
	if err != nil || len(lvJobs) != 1 || lvJobs[0].Category != "design" || lvJobs[0].WorkMode != "hybrid" {
		t.Fatalf("unexpected lever output: err=%v jobs=%+v", err, lvJobs)
	}

	as := mockJSONClient(`{"jobs":[{"id":"xyz","title":"Data Analyst","location":"New York","jobUrl":"https://jobs.ashbyhq.com/acme/xyz","publishedAt":"2026-12-19T10:00:00Z","isRemote":true,"descriptionPlain":"SQL and Python analytics"}]}`)
	asJobs, err := FetchAshbyBoard(context.Background(), as, "acme", "Acme")
	if err != nil || len(asJobs) != 1 || asJobs[0].Category != "data-ai" || asJobs[0].WorkMode != "remote" {
		t.Fatalf("unexpected ashby output: err=%v jobs=%+v", err, asJobs)
	}
}
