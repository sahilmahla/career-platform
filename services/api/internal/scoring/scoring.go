package scoring

import (
	"regexp"
	"sort"
	"strconv"
	"strings"

	"github.com/sahilmahla/career-platform/services/api/internal/resumes"
)

// DefaultAliases normalizes common synonyms across Tech, Data, Cloud, and Business roles.
var DefaultAliases = map[string]string{
	"k8s":                    "kubernetes",
	"kubernetes":             "kubernetes",
	"postgres":               "postgresql",
	"psql":                   "postgresql",
	"postgresql":             "postgresql",
	"js":                     "javascript",
	"javascript":             "javascript",
	"ts":                     "typescript",
	"typescript":             "typescript",
	"golang":                 "go",
	"go":                     "go",
	"py":                     "python",
	"python":                 "python",
	"amazon web services":    "aws",
	"aws":                    "aws",
	"google cloud":           "gcp",
	"google cloud platform":  "gcp",
	"gcp":                    "gcp",
	"cicd":                   "ci/cd",
	"continuous integration": "ci/cd",
	"ci/cd":                  "ci/cd",
	"restful api":            "rest api",
	"restful apis":           "rest api",
	"rest api":               "rest api",
	"nodejs":                 "node.js",
	"node.js":                "node.js",
	"nextjs":                 "next.js",
	"next.js":                "next.js",
	"reactjs":                "react",
	"react":                  "react",
	"tailwindcss":            "tailwind",
	"tailwind":               "tailwind",
	"ml":                     "machine learning",
	"machine learning":       "machine learning",
	"pm":                     "product management",
	"product management":     "product management",
	"docker":                 "docker",
	"redis":                  "redis",
	"sql":                    "sql",
	"terraform":              "terraform",
	"opentofu":               "opentofu",
	"github actions":         "github actions",
	"playwright":             "playwright",
	"fastapi":                "fastapi",
	"django":                 "django",
	"unit testing":           "unit testing",
	"integration testing":    "integration testing",
	"system design":          "system design",
	"stakeholder management": "stakeholder management",
	"a/b testing":            "a/b testing",
	"tableau":                "tableau",
	"power bi":               "power bi",
	"excel":                  "excel",
	// Data & ML
	"airflow":    "airflow",
	"dbt":        "dbt",
	"snowflake":  "snowflake",
	"bigquery":   "bigquery",
	"spark":      "spark",
	"kafka":      "kafka",
	"pytorch":    "pytorch",
	"tensorflow": "tensorflow",
	"mlops":      "mlops",
	"etl":        "etl",
	// Security & Infra
	"siem":              "siem",
	"iam":               "iam",
	"owasp":             "owasp",
	"soc 2":             "soc 2",
	"iso 27001":         "iso 27001",
	"incident response": "incident response",
	"cloud security":    "cloud security",
	"linux":             "linux",
	"prometheus":        "prometheus",
	"grafana":           "grafana",
	// Product, Design, Growth, Sales, Finance, HR
	"figma":               "figma",
	"design systems":      "design systems",
	"user research":       "user research",
	"usability testing":   "usability testing",
	"accessibility":       "accessibility",
	"prototyping":         "prototyping",
	"seo":                 "seo",
	"content strategy":    "content strategy",
	"demand generation":   "demand generation",
	"hubspot":             "hubspot",
	"salesforce":          "salesforce",
	"crm":                 "crm",
	"b2b sales":           "b2b sales",
	"pipeline management": "pipeline management",
	"financial modeling":  "financial modeling",
	"gaap":                "gaap",
	"ifrs":                "ifrs",
	"fp&a":                "fp&a",
	"audit":               "audit",
	"talent acquisition":  "talent acquisition",
	"recruiting":          "recruiting",
	"operations":          "operations",
	"negotiation":         "negotiation",
}

// Breakdown explains every point in a candidate or ATS score.
type Breakdown struct {
	MustHaveScore     int `json:"mustHaveScore"`
	MustHaveMax       int `json:"mustHaveMax"`
	RoleKeywordsScore int `json:"roleKeywordsScore"`
	RoleKeywordsMax   int `json:"roleKeywordsMax"`
	EvidenceScore     int `json:"evidenceScore"`
	EvidenceMax       int `json:"evidenceMax"`
	StructureScore    int `json:"structureScore"`
	StructureMax      int `json:"structureMax"`
}

// CandidateResult is the unified evidence-first scoring output.
type CandidateResult struct {
	FullName         string    `json:"fullName"`
	Email            string    `json:"email,omitempty"`
	Phone            string    `json:"phone,omitempty"`
	MatchScore       int       `json:"matchScore"`
	Verdict          string    `json:"verdict"` // strong_shortlist | review | hold
	Breakdown        Breakdown `json:"breakdown"`
	YearsEstimate    int       `json:"yearsEstimate"`
	MatchedSkills    []string  `json:"matchedSkills"`
	MissingMustHaves []string  `json:"missingMustHaves"`
	MissingSkills    []string  `json:"missingSkills"`
	EvidenceSnippets []string  `json:"evidenceSnippets"`
	Reason           string    `json:"reason"`
	BlindMasked      bool      `json:"blindMasked"`
}

var (
	emailRe       = regexp.MustCompile(`\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b`)
	phoneRe       = regexp.MustCompile(`(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,4}`)
	urlRe         = regexp.MustCompile(`https?://\S+|www\.\S+`)
	metricRe      = regexp.MustCompile(`(?i)\b\d+%|\$\d+|\b\d+(?:\.\d+)?\s*(x|ms|s|users|requests|hours|days|projects|engineers|clients|customers)\b`)
	yearsExpRe    = regexp.MustCompile(`(?i)\b(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience\b`)
	reqSectionRe  = regexp.MustCompile(`(?i)(requirements|qualifications|must[- ]have)[\s\S]*$`)
	bulletStripRe = regexp.MustCompile(`^[•·\-*]\s*`)
)

func canonicalize(term string) string {
	lower := strings.ToLower(strings.TrimSpace(term))
	if c, ok := DefaultAliases[lower]; ok {
		return c
	}
	return lower
}

func containsTerm(lowerText, term string) bool {
	if term == "" {
		return false
	}
	quoted := regexp.QuoteMeta(term)
	re := regexp.MustCompile(`(?i)(^|[^a-z0-9])` + quoted + `($|[^a-z0-9])`)
	return re.MatchString(lowerText)
}

func expandAndMatch(lowerText, skill string) bool {
	canon := canonicalize(skill)
	if containsTerm(lowerText, canon) {
		return true
	}
	for alias, target := range DefaultAliases {
		if target == canon && containsTerm(lowerText, alias) {
			return true
		}
	}
	return false
}

// ExtractWeightedJDKeywords extracts canonical skills from a JD, weighting Requirements 3x.
func ExtractWeightedJDKeywords(jd string, limit int) []string {
	fullLower := strings.ToLower(jd)
	reqPart := strings.ToLower(reqSectionRe.FindString(jd))
	scores := make(map[string]int)

	for alias, canon := range DefaultAliases {
		if containsTerm(fullLower, alias) {
			weight := 1
			if reqPart != "" && containsTerm(reqPart, alias) {
				weight = 3
			}
			scores[canon] += weight
		}
	}

	type kv struct {
		k string
		v int
	}
	pairs := make([]kv, 0, len(scores))
	for k, v := range scores {
		pairs = append(pairs, kv{k: k, v: v})
	}
	sort.Slice(pairs, func(i, j int) bool {
		if pairs[i].v != pairs[j].v {
			return pairs[i].v > pairs[j].v
		}
		return pairs[i].k < pairs[j].k
	})

	if limit > 0 && len(pairs) > limit {
		pairs = pairs[:limit]
	}
	out := make([]string, 0, len(pairs))
	for _, p := range pairs {
		out = append(out, p.k)
	}
	return out
}

// RedactPII removes emails, URLs, and phone numbers prior to external inference or blind review.
func RedactPII(text string) (string, map[string]string) {
	mapping := make(map[string]string)
	counter := 0
	replace := func(label string, re *regexp.Regexp, src string) string {
		return re.ReplaceAllStringFunc(src, func(m string) string {
			counter++
			tok := "[" + label + "_" + strconv.Itoa(counter) + "]"
			mapping[tok] = m
			return tok
		})
	}
	out := replace("EMAIL", emailRe, text)
	out = replace("URL", urlRe, out)
	out = replace("PHONE", phoneRe, out)
	return out, mapping
}

// Evaluate computes a transparent, deterministic match score with verbatim evidence snippets.
func Evaluate(candidateName, resumeText, jobDescription string, mustHaveSkills []string, blind bool) CandidateResult {
	clean := strings.TrimSpace(resumeText)
	lower := strings.ToLower(clean)
	parsed := resumes.ParseStructured(clean)

	seenMust := make(map[string]bool)
	var mustHaves []string
	for _, mh := range mustHaveSkills {
		c := canonicalize(mh)
		if len(c) >= 2 && !seenMust[c] {
			seenMust[c] = true
			mustHaves = append(mustHaves, c)
		}
	}

	jdSkills := ExtractWeightedJDKeywords(jobDescription, 20)
	var roleKeywords []string
	for _, kw := range jdSkills {
		if !seenMust[kw] {
			roleKeywords = append(roleKeywords, kw)
		}
	}

	mustMax := 0
	roleMax := 75
	if len(mustHaves) > 0 {
		mustMax = 45
		roleMax = 30
	}

	var matchedMust, missingMust []string
	for _, s := range mustHaves {
		if expandAndMatch(lower, s) {
			matchedMust = append(matchedMust, s)
		} else {
			missingMust = append(missingMust, s)
		}
	}
	mustScore := 0
	if mustMax > 0 {
		mustScore = (len(matchedMust)*mustMax + len(mustHaves)/2) / len(mustHaves)
	}

	var matchedRole, missingRole []string
	for _, s := range roleKeywords {
		if expandAndMatch(lower, s) {
			matchedRole = append(matchedRole, s)
		} else {
			missingRole = append(missingRole, s)
		}
	}
	roleScore := roleMax / 2
	if len(roleKeywords) > 0 {
		roleScore = (len(matchedRole)*roleMax + len(roleKeywords)/2) / len(roleKeywords)
	}

	// Evidence & years signal (15 pts)
	years := 0
	for _, m := range yearsExpRe.FindAllStringSubmatch(clean, -1) {
		if n, err := strconv.Atoi(m[1]); err == nil && n > years {
			years = n
		}
	}
	hasMetrics := metricRe.MatchString(clean)
	evidenceScore := 0
	if years >= 1 {
		evidenceScore += 7
	} else if len(parsed.Bullets) >= 2 {
		evidenceScore += 4
	}
	if hasMetrics {
		evidenceScore += 8
	}

	// Structure (10 pts)
	email := emailRe.FindString(clean)
	phone := phoneRe.FindString(clean)
	structureScore := 0
	if email != "" {
		structureScore += 4
	}
	if len(parsed.Bullets) >= 2 {
		structureScore += 4
	}
	if len(strings.Fields(clean)) >= 120 {
		structureScore += 2
	}

	total := mustScore + roleScore + evidenceScore + structureScore
	if total > 100 {
		total = 100
	}

	matched := append(append([]string{}, matchedMust...), matchedRole...)

	var evidence []string
	for _, rawLine := range strings.Split(clean, "\n") {
		line := strings.TrimSpace(bulletStripRe.ReplaceAllString(strings.TrimSpace(rawLine), ""))
		if len(line) < 20 || len(line) > 220 {
			continue
		}
		ll := strings.ToLower(line)
		for _, skill := range matched {
			if expandAndMatch(ll, skill) {
				if blind {
					line, _ = RedactPII(line)
				}
				evidence = append(evidence, line)
				break
			}
		}
		if len(evidence) >= 3 {
			break
		}
	}

	verdict := "hold"
	if total >= 75 && len(missingMust) == 0 {
		verdict = "strong_shortlist"
	} else if total >= 50 {
		verdict = "review"
	}

	name := strings.TrimSpace(candidateName)
	if name == "" {
		first := strings.TrimSpace(strings.Split(parsed.ContactLine, "·")[0])
		if len(first) >= 2 && len(first) <= 45 && !strings.Contains(first, "@") {
			name = first
		} else {
			name = "Unnamed Candidate"
		}
	}

	if blind {
		name = "Candidate (Blind Review)"
		email = ""
		phone = ""
	}

	reason := "Matched " + strconv.Itoa(len(matchedRole)) + "/" + strconv.Itoa(len(roleKeywords)) + " role skills"
	if len(mustHaves) > 0 {
		if len(missingMust) == 0 {
			reason = "Meets all " + strconv.Itoa(len(mustHaves)) + " must-have skills · " + reason
		} else {
			reason = "Missing " + strconv.Itoa(len(missingMust)) + " must-have (" + strings.Join(missingMust, ", ") + ") · " + reason
		}
	}

	return CandidateResult{
		FullName:         name,
		Email:            email,
		Phone:            phone,
		MatchScore:       total,
		Verdict:          verdict,
		Breakdown:        Breakdown{MustHaveScore: mustScore, MustHaveMax: mustMax, RoleKeywordsScore: roleScore, RoleKeywordsMax: roleMax, EvidenceScore: evidenceScore, EvidenceMax: 15, StructureScore: structureScore, StructureMax: 10},
		YearsEstimate:    years,
		MatchedSkills:    matched,
		MissingMustHaves: missingMust,
		MissingSkills:    missingRole,
		EvidenceSnippets: evidence,
		Reason:           reason + ".",
		BlindMasked:      blind,
	}
}
