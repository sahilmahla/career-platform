package tailoring

import (
	"regexp"
	"strings"

	"github.com/sahilmahla/career-platform/services/api/internal/resumes"
	"github.com/sahilmahla/career-platform/services/api/internal/scoring"
)

// BulletDiff links every tailored suggestion directly to a verbatim source fact ID.
type BulletDiff struct {
	SourceFactID string `json:"sourceFactId"`
	Section      string `json:"section"`
	Original     string `json:"original"`
	Proposed     string `json:"proposed"`
	Reason       string `json:"reason"`
	NeedsMetric  bool   `json:"needsMetric"`
}

// Result is the deterministic, zero-hallucination tailoring output.
type Result struct {
	EngineVersion string       `json:"engineVersion"`
	BaselineScore int          `json:"baselineScore"`
	MatchedSkills []string     `json:"matchedSkills"`
	HonestGaps    []string     `json:"honestGaps"`
	Diffs         []BulletDiff `json:"diffs"`
	Notes         []string     `json:"notes"`
}

var (
	weakVerbRe = regexp.MustCompile(`(?i)^(worked on|helped with|helped to|responsible for|assisted with|assisted in|did|made|handled|involved in)\s+`)
	hasNumRe   = regexp.MustCompile(`\b\d+(?:[.,]\d+)?%?\b`)
)

// Build produces evidence-locked suggestions grounded strictly in existing resume text.
// It never invents metrics, employers, titles, or unverified skills.
func Build(resumeText, jobDescription string) Result {
	clean := strings.TrimSpace(resumeText)
	parsed := resumes.ParseStructured(clean)
	eval := scoring.Evaluate("", clean, jobDescription, nil, false)

	diffs := make([]BulletDiff, 0, len(parsed.Bullets))
	for _, fact := range parsed.Bullets {
		if len(diffs) >= 12 {
			break
		}
		orig := strings.TrimSpace(fact.Text)
		if len(orig) < 18 {
			continue
		}
		proposed := orig
		var reasons []string

		if weakVerbRe.MatchString(proposed) {
			proposed = weakVerbRe.ReplaceAllString(proposed, "Delivered ")
			reasons = append(reasons, "Replaced passive opener with an active verb.")
		}
		needsMetric := !hasNumRe.MatchString(orig)
		if needsMetric {
			proposed = strings.TrimRight(proposed, ".") + " — resulting in [ADD METRIC: verified outcome]."
			reasons = append(reasons, "No verified metric found; added a prompt instead of inventing numbers.")
		}
		if len(reasons) == 0 {
			reasons = append(reasons, "Strong concrete phrasing; verify exact terminology matches the target JD.")
		}

		diffs = append(diffs, BulletDiff{
			SourceFactID: fact.ID,
			Section:      fact.Section,
			Original:     orig,
			Proposed:     proposed,
			Reason:       strings.Join(reasons, " "),
			NeedsMetric:  needsMetric,
		})
	}

	notes := []string{
		"Every suggestion maps strictly to a sourceFactId from your original resume.",
		"No metrics, employers, dates, or tools are invented.",
	}
	if len(eval.MissingSkills) > 0 {
		notes = append(notes, "Honest gaps listed below must only be added if you genuinely have hands-on experience.")
	}

	return Result{
		EngineVersion: "det-v1",
		BaselineScore: eval.MatchScore,
		MatchedSkills: eval.MatchedSkills,
		HonestGaps:    eval.MissingSkills,
		Diffs:         diffs,
		Notes:         notes,
	}
}
