package scoring

import "testing"

func TestCrossIndustrySyntheticFixtures(t *testing.T) {
	cases := []struct {
		name      string
		resume    string
		jd        string
		mustHaves []string
		minScore  int
		maxScore  int
	}{
		{
			name: "Backend Go Engineer strong match",
			resume: `Summary
Backend engineer with 6 years building distributed Go APIs and PostgreSQL services.
Experience
- Built REST API microservices in Go, PostgreSQL, Redis, and Docker reducing p95 latency by 48%.
- Automated CI/CD pipelines with GitHub Actions and Kubernetes serving 2M daily requests.
Skills
Go, PostgreSQL, Redis, Docker, Kubernetes, CI/CD, GitHub Actions, REST API`,
			jd:        "Seeking a Backend Engineer skilled in Go, PostgreSQL, Redis, Docker, Kubernetes, and CI/CD.",
			mustHaves: []string{"Go", "PostgreSQL"},
			minScore:  70,
			maxScore:  100,
		},
		{
			name: "Missing must-have hard gate caps verdict",
			resume: `Summary
Frontend developer specializing in React, TypeScript, and CSS.
Experience
- Delivered Next.js marketing pages improving conversion by 19%.
Skills
React, TypeScript, Next.js, Tailwind CSS`,
			jd:        "Looking for Backend Engineer with Go, PostgreSQL, Redis, Docker.",
			mustHaves: []string{"Go", "PostgreSQL"},
			minScore:  0,
			maxScore:  45,
		},
		{
			name: "Finance Analyst cross-industry match",
			resume: `Summary
Financial analyst focused on FP&A, SQL, Excel modeling, and forecasting.
Experience
- Led quarterly financial modeling and GAAP variance reporting for $40M budget across 4 business units.
- Automated SQL dashboards tracking EBITDA, churn, and forecasting accuracy (+12%).
Skills
SQL, Financial Modeling, Excel, Forecasting, GAAP`,
			jd:        "Finance Analyst needed with SQL, Excel, financial modeling, forecasting, and GAAP reporting.",
			mustHaves: []string{"SQL"},
			minScore:  60,
			maxScore:  100,
		},
		{
			name: "Product Manager discovery & experimentation",
			resume: `Summary
Senior Product Manager driving SaaS growth with SQL, A/B testing, and roadmap ownership.
Experience
- Launched self-serve onboarding improving activation by 22% across 80k users via A/B testing.
- Partnered with design and engineering on product discovery, analytics, and pricing experiments.
Skills
Product Management, SQL, A/B Testing, Product Discovery, Analytics, Pricing`,
			jd:        "Hiring Product Manager with SQL, A/B testing, analytics, pricing, and roadmap ownership.",
			mustHaves: []string{"SQL"},
			minScore:  60,
			maxScore:  100,
		},
		{
			name: "Security Engineer AppSec match",
			resume: `Summary
Security engineer focused on AppSec, OWASP, threat modeling, and cloud IAM.
Experience
- Remediated 40+ OWASP vulnerabilities including SSRF and BOLA across Go and Python APIs.
- Led incident response drills, Terraform IAM hardening, and CI/CD secret scanning with Gitleaks.
Skills
OWASP, Security, IAM, Terraform, CI/CD, Go, Python`,
			jd:        "AppSec Security Engineer experienced in OWASP, IAM, Terraform, CI/CD, and Python.",
			mustHaves: []string{"OWASP"},
			minScore:  60,
			maxScore:  100,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			res := Evaluate("Candidate Name", tc.resume, tc.jd, tc.mustHaves, false)
			if res.MatchScore < tc.minScore || res.MatchScore > tc.maxScore {
				t.Errorf("%s: score=%d outside [%d, %d] (matched=%v missing=%v)", tc.name, res.MatchScore, tc.minScore, tc.maxScore, res.MatchedSkills, res.MissingMustHaves)
			}
			audit := AnalyzeDetailed(tc.resume, tc.jd, tc.mustHaves)
			if audit.OverallScore < 0 || audit.OverallScore > 100 {
				t.Errorf("%s: audit overall score out of bounds: %d", tc.name, audit.OverallScore)
			}
		})
	}
}
