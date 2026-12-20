package scoring

import "testing"

func TestMultiIndustryCorpusStability(t *testing.T) {
	cases := []struct {
		name     string
		resume   string
		jd       string
		minScore int
	}{
		{
			name:     "Data Analyst strong fit",
			resume:   "Sam Lee | sam@example.com | linkedin.com/in/sam\nSummary\nData analyst with 4 years of experience.\nExperience\n- Built SQL and Tableau dashboards driving 18% retention lift across 50000 users.\n- Automated Python ETL pipelines and A/B testing reports in Power BI.\nSkills\nSQL, Python, Tableau, Power BI, Excel, ETL, A/B Testing\nEducation\nB.S. Statistics",
			jd:       "Requirements: SQL, Python, Tableau, Power BI, Excel, ETL, and A/B testing experience.",
			minScore: 70,
		},
		{
			name:     "Product Manager strong fit",
			resume:   "Maya Patel | maya@example.com | +44 20 7946 0192\nSummary\nProduct manager with 6 years of experience shipping B2B SaaS.\nExperience\n- Owned product management roadmap, stakeholder management, and A/B testing improving activation by 24%.\n- Queried SQL analytics directly to prioritize quarterly initiatives.\nSkills\nProduct Management, SQL, A/B Testing, Stakeholder Management\nEducation\nMBA",
			jd:       "Requirements: Product management, SQL, A/B testing, and stakeholder management.",
			minScore: 70,
		},
		{
			name:     "Empty scanned PDF warning",
			resume:   "John Doe",
			jd:       "Requirements: Go, PostgreSQL, Docker, Kubernetes",
			minScore: 0,
		},
	}

	for _, tc := range cases {
		res := AnalyzeDetailed(tc.resume, tc.jd, nil)
		if res.OverallScore < tc.minScore {
			t.Fatalf("%s scored %d, want >= %d", tc.name, res.OverallScore, tc.minScore)
		}
		if len(res.Pillars) != 5 {
			t.Fatalf("%s expected 5 pillars", tc.name)
		}
		if tc.name == "Empty scanned PDF warning" && len(res.ParseIssues) == 0 {
			t.Fatalf("expected parse warning on very short scanned-like resume")
		}
	}
}
