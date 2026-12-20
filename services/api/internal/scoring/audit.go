package scoring

import (
	"regexp"
	"strings"

	"github.com/sahilmahla/career-platform/services/api/internal/resumes"
)

// PillarScore represents one transparent pillar of the v2 5-pillar ATS rubric.
type PillarScore struct {
	Key    string `json:"key"`
	Label  string `json:"label"`
	Score  int    `json:"score"`
	Max    int    `json:"max"`
	Status string `json:"status"` // strong | moderate | weak
	Detail string `json:"detail"`
}

// ParseIssue highlights a concrete readability/parser issue detected in the resume.
type ParseIssue struct {
	Severity string `json:"severity"` // high | medium | low
	Code     string `json:"code"`
	Message  string `json:"message"`
}

// AuditResult is the v2 F2 ATS Resume Checker output supporting both General Audit and JD Match.
type AuditResult struct {
	Mode              string        `json:"mode"` // general | targeted
	OverallScore      int           `json:"overallScore"`
	Pillars           []PillarScore `json:"pillars"`
	MatchedSkills     []string      `json:"matchedSkills"`
	MissingSkills     []string      `json:"missingSkills"`
	ClaimedNotProven  []string      `json:"claimedNotProven"`
	ParseIssues       []ParseIssue  `json:"parseIssues"`
	RawReadingPreview string        `json:"rawReadingPreview"`
	WeakBullets       []string      `json:"weakBullets"`
	ActionableFixes   []string      `json:"actionableFixes"`
	WordCount         int           `json:"wordCount"`
	MetricCount       int           `json:"metricCount"`
	EngineVersion     string        `json:"engineVersion"`
}

var (
	passiveStartRe  = regexp.MustCompile(`(?i)^(responsible for|helped with|worked on|assisted with|tasked with|participated in)\b`)
	skillsHeadingRe = regexp.MustCompile(`(?i)^(technical\s+)?skills\b`)
	expHeadingRe    = regexp.MustCompile(`(?i)^(work\s+)?experience|projects\b`)
	sectionStopRe   = regexp.MustCompile(`(?i)^(education|certifications?|awards?|languages?|summary|profile|projects|experience)\b`)
)

// AnalyzeDetailed runs the v2 5-pillar transparent ATS audit (General or JD-targeted).
func AnalyzeDetailed(resumeText, jobDescription string, mustHaveSkills []string) AuditResult {
	clean := strings.TrimSpace(resumeText)
	lower := strings.ToLower(clean)
	parsed := resumes.ParseStructured(clean)
	words := len(strings.Fields(clean))
	mode := "general"
	if len(strings.TrimSpace(jobDescription)) >= 30 {
		mode = "targeted"
	}

	// 1. Parseability & Format (20 pts)
	var parseIssues []ParseIssue
	formatScore := 20
	if words < 80 {
		formatScore -= 8
		parseIssues = append(parseIssues, ParseIssue{Severity: "high", Code: "very_short_text", Message: "Very little selectable text detected (possible scanned image PDF or incomplete paste)."})
	}
	if strings.Contains(clean, "\ufffd") {
		formatScore -= 4
		parseIssues = append(parseIssues, ParseIssue{Severity: "medium", Code: "encoding_glitch", Message: "Garbled Unicode characters found; switch to standard UTF-8 fonts."})
	}
	if strings.Count(clean, "|") >= 10 || strings.Count(clean, "\t") >= 8 {
		formatScore -= 4
		parseIssues = append(parseIssues, ParseIssue{Severity: "medium", Code: "column_or_table_risk", Message: "Dense tab/pipe separators suggest multi-column tables that can scramble ATS reading order."})
	}
	if len(parsed.Bullets) < 2 {
		formatScore -= 4
		parseIssues = append(parseIssues, ParseIssue{Severity: "medium", Code: "missing_bullets", Message: "Few clear bullet lines detected. Use simple bullet points under Experience."})
	}
	if formatScore < 0 {
		formatScore = 0
	}

	// 2. Hard Skills & Must-Have Match (35 pts)
	var targetSkills []string
	if mode == "targeted" {
		seen := make(map[string]bool)
		for _, mh := range mustHaveSkills {
			c := canonicalize(mh)
			if len(c) >= 2 && !seen[c] {
				seen[c] = true
				targetSkills = append(targetSkills, c)
			}
		}
		for _, kw := range ExtractWeightedJDKeywords(jobDescription, 20) {
			if !seen[kw] {
				seen[kw] = true
				targetSkills = append(targetSkills, kw)
			}
		}
	}

	var matched, missing []string
	skillsScore := 25
	skillsDetail := "No target job description provided — scoring general role keyword clarity."
	if mode == "targeted" && len(targetSkills) > 0 {
		for _, kw := range targetSkills {
			if expandAndMatch(lower, kw) {
				matched = append(matched, kw)
			} else {
				missing = append(missing, kw)
			}
		}
		skillsScore = (len(matched)*35 + len(targetSkills)/2) / len(targetSkills)
		skillsDetail = "Matched " + itoa(len(matched)) + " of " + itoa(len(targetSkills)) + " weighted skills (aliases normalized)."
	} else {
		// General audit checks whether candidate clearly states at least 6 recognizable skills.
		found := ExtractWeightedJDKeywords(clean, 20)
		matched = found
		switch {
		case len(found) >= 8:
			skillsScore = 35
		case len(found) >= 5:
			skillsScore = 27
		case len(found) >= 3:
			skillsScore = 18
		default:
			skillsScore = 10
		}
		skillsDetail = "Detected " + itoa(len(found)) + " recognizable skills without a target JD."
	}

	// Claim vs. Proof consistency check: listed in Skills section but never mentioned in Experience/Projects.
	skillsSectionText, bodyExpText := splitSkillsAndExperience(clean)
	var claimedNotProven []string
	if skillsSectionText != "" && bodyExpText != "" {
		skillsLower := strings.ToLower(skillsSectionText)
		expLower := strings.ToLower(bodyExpText)
		seenClaim := make(map[string]bool)
		for alias, canon := range DefaultAliases {
			if seenClaim[canon] {
				continue
			}
			if containsTerm(skillsLower, alias) && !expandAndMatch(expLower, canon) {
				seenClaim[canon] = true
				claimedNotProven = append(claimedNotProven, canon)
			}
		}
	}

	// 3. Role Alignment & Seniority (15 pts)
	alignScore := 10
	years := 0
	for _, m := range yearsExpRe.FindAllStringSubmatch(clean, -1) {
		if n := atoiSafe(m[1]); n > years {
			years = n
		}
	}
	if years >= 1 {
		alignScore = 15
	} else if len(parsed.Bullets) >= 3 && words >= 180 {
		alignScore = 12
	}
	alignDetail := "Experience timeline and role depth signals look readable."
	if years == 0 {
		alignDetail = "No explicit years-of-experience summary detected; consider stating scope in your summary."
	}

	// 4. Impact & Bullet Quality (20 pts)
	metrics := metricRe.FindAllString(clean, -1)
	var weakBullets []string
	for _, b := range parsed.Bullets {
		t := strings.TrimSpace(b.Text)
		if passiveStartRe.MatchString(t) {
			weakBullets = append(weakBullets, t)
		}
	}
	impactScore := 6
	if len(metrics) >= 3 {
		impactScore += 10
	} else if len(metrics) >= 1 {
		impactScore += 6
	}
	if len(weakBullets) == 0 && len(parsed.Bullets) >= 2 {
		impactScore += 4
	} else if len(weakBullets) > 2 {
		impactScore -= 2
	}
	if impactScore > 20 {
		impactScore = 20
	}
	if impactScore < 0 {
		impactScore = 0
	}
	impactDetail := "Found " + itoa(len(metrics)) + " quantified outcomes and " + itoa(len(weakBullets)) + " passive-phrased bullets."

	// 5. Completeness & Contact Hygiene (10 pts)
	completeScore := 0
	if emailRe.MatchString(clean) {
		completeScore += 4
	}
	if phoneRe.MatchString(clean) || urlRe.MatchString(clean) {
		completeScore += 3
	}
	if len(parsed.Education) > 0 || words >= 150 {
		completeScore += 3
	}

	overall := formatScore + skillsScore + alignScore + impactScore + completeScore
	if overall > 100 {
		overall = 100
	}

	var fixes []string
	if len(missing) > 0 {
		fixes = append(fixes, "Add real evidence (only if truthful) for missing role skills: "+strings.Join(missing[:min(5, len(missing))], ", ")+".")
	}
	if len(claimedNotProven) > 0 {
		fixes = append(fixes, "Skills listed without proof in Experience/Projects: "+strings.Join(claimedNotProven[:min(5, len(claimedNotProven))], ", ")+".")
	}
	if len(metrics) < 2 {
		fixes = append(fixes, "Quantify 2–3 key outcomes using real numbers (%, latency, revenue, time saved, team size).")
	}
	if len(weakBullets) > 0 {
		fixes = append(fixes, "Replace passive openings ('Responsible for...', 'Worked on...') with strong action verbs.")
	}
	for _, pi := range parseIssues {
		if pi.Severity == "high" || pi.Severity == "medium" {
			fixes = append(fixes, pi.Message)
		}
	}
	if completeScore < 10 {
		fixes = append(fixes, "Include email, phone/LinkedIn/GitHub link, and clear Education/Experience sections.")
	}

	preview := clean
	if len(preview) > 2500 {
		preview = preview[:2500] + "\n...[truncated preview]"
	}

	return AuditResult{
		Mode:         mode,
		OverallScore: overall,
		Pillars: []PillarScore{
			pillar("format", "Parseability & Format", formatScore, 20, formatDetail(formatScore, parseIssues)),
			pillar("skills", "Hard Skills & Must-Haves", skillsScore, 35, skillsDetail),
			pillar("alignment", "Role Alignment & Scope", alignScore, 15, alignDetail),
			pillar("impact", "Impact & Bullet Quality", impactScore, 20, impactDetail),
			pillar("completeness", "Completeness & Hygiene", completeScore, 10, "Email, links, phone, and structured section checks."),
		},
		MatchedSkills:     matched,
		MissingSkills:     missing,
		ClaimedNotProven:  claimedNotProven,
		ParseIssues:       parseIssues,
		RawReadingPreview: preview,
		WeakBullets:       weakBullets,
		ActionableFixes:   fixes,
		WordCount:         words,
		MetricCount:       len(metrics),
		EngineVersion:     "ats-v2.0",
	}
}

func splitSkillsAndExperience(text string) (skillsBlock, expBlock string) {
	var skillsLines, expLines []string
	section := ""
	for _, raw := range strings.Split(text, "\n") {
		line := strings.TrimSpace(raw)
		if line == "" {
			continue
		}
		if skillsHeadingRe.MatchString(line) {
			section = "skills"
			skillsLines = append(skillsLines, line)
			continue
		}
		if expHeadingRe.MatchString(line) {
			section = "exp"
			continue
		}
		if section == "skills" && sectionStopRe.MatchString(line) {
			section = "other"
			continue
		}
		switch section {
		case "skills":
			skillsLines = append(skillsLines, line)
		case "exp":
			expLines = append(expLines, line)
		}
	}
	return strings.Join(skillsLines, "\n"), strings.Join(expLines, "\n")
}

func pillar(key, label string, score, max int, detail string) PillarScore {
	ratio := float64(score) / float64(max)
	status := "weak"
	if ratio >= 0.78 {
		status = "strong"
	} else if ratio >= 0.5 {
		status = "moderate"
	}
	return PillarScore{Key: key, Label: label, Score: score, Max: max, Status: status, Detail: detail}
}

func formatDetail(score int, issues []ParseIssue) string {
	if len(issues) == 0 && score >= 18 {
		return "Clean single-column reading order with zero parse warnings."
	}
	return itoa(len(issues)) + " formatting or parser warnings detected."
}

func itoa(n int) string {
	if n == 0 {
		return "0"
	}
	neg := n < 0
	if neg {
		n = -n
	}
	var buf [20]byte
	i := len(buf)
	for n > 0 {
		i--
		buf[i] = byte('0' + n%10)
		n /= 10
	}
	if neg {
		i--
		buf[i] = '-'
	}
	return string(buf[i:])
}

func atoiSafe(s string) int {
	n := 0
	for _, ch := range s {
		if ch < '0' || ch > '9' {
			break
		}
		n = n*10 + int(ch-'0')
	}
	return n
}
