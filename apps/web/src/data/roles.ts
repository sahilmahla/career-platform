export interface RoleSeoGuide {
  slug: string;
  title: string;
  shortTitle: string;
  headline: string;
  metaDescription: string;
  intro: string;
  coreSkills: string[];
  bonusSkills: string[];
  weakBullet: string;
  strongBullet: string;
  sampleJd: string;
  checklist: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const ROLE_SEO_GUIDES: RoleSeoGuide[] = [
  {
    slug: "software-engineer",
    title: "Software Engineer",
    shortTitle: "Software Eng",
    headline: "Free ATS Resume Checker for Software Engineers",
    metaDescription:
      "Upload your PDF or DOCX resume and compare it against any software engineer job description. Get transparent skill gaps, formatting checks, and honest bullet feedback.",
    intro:
      "Engineering hiring screens quickly scan for core languages, production architecture, automated testing, and measurable reliability or latency outcomes. Generic buzzwords do not substitute for concrete system ownership.",
    coreSkills: ["TypeScript", "Go", "Python", "PostgreSQL", "REST API", "Git", "Unit Testing", "Docker", "CI/CD", "System Design"],
    bonusSkills: ["Redis", "Kubernetes", "AWS", "OpenTelemetry", "GraphQL", "Terraform"],
    weakBullet: "Worked on backend microservices and improved database performance.",
    strongBullet: "Optimized PostgreSQL indexes and Go REST API queries, lowering p95 latency by 38% across [ADD METRIC: daily requests].",
    sampleJd: `Senior Software Engineer
Requirements:
- Strong production experience in Go, Python, or TypeScript
- Design and maintain REST API endpoints backed by PostgreSQL
- Write automated unit testing and integration testing suites
- Containerize services with Docker and manage CI/CD pipelines via GitHub Actions
- Familiarity with Redis caching, system design, and cloud security`,
    checklist: [
      "List languages, databases, and cloud tooling in a dedicated Technical Skills section.",
      "Name the exact problem solved, technology used, and real verified outcome.",
      "Keep formatting single-column with standard section headings so PDF parsers read top-to-bottom.",
      "Avoid hiding core skills inside multi-column tables, icons, or graphics.",
    ],
    faqs: [
      {
        question: "Should a software engineer resume be one or two pages?",
        answer: "Aim for one page under ~5 years of experience and one to two clean pages for senior or staff engineers with substantial production impact.",
      },
      {
        question: "Do ATS parsers read PDF and DOCX resumes?",
        answer: "Modern ATS platforms parse both selectable-text PDF and standard DOCX files cleanly. Avoid scanned image PDFs, heavy tables, and decorative sidebars.",
      },
    ],
  },
  {
    slug: "backend-developer",
    title: "Backend Developer",
    shortTitle: "Backend",
    headline: "Free ATS Resume Checker for Backend Developers",
    metaDescription:
      "Check your backend developer PDF or DOCX resume against real job postings. Spot missing API, SQL, caching, and DevOps keywords without fabricated metrics.",
    intro:
      "Backend job descriptions emphasize data modeling, API contracts, concurrency, observability, and deployment safety. Recruiters look for proof that you shipped services that stayed reliable under load.",
    coreSkills: ["Go", "Node.js", "Python", "PostgreSQL", "SQL", "REST API", "Docker", "CI/CD", "Authentication", "Caching"],
    bonusSkills: ["gRPC", "Kafka", "Redis", "Prometheus", "AWS", "OpenTofu"],
    weakBullet: "Responsible for backend APIs and SQL database changes.",
    strongBullet: "Owned versioned PostgreSQL migrations and Go REST API endpoints with automated CI/CD checks and zero-downtime rollbacks.",
    sampleJd: `Backend Developer
Requirements:
- Experience with Go, Node.js, or Python API services
- Strong PostgreSQL / SQL schema design, indexing, and migrations
- Automated unit testing, Docker, CI/CD, and GitHub Actions
- Experience securing REST API authentication and optimizing throughput`,
    checklist: [
      "Show concrete data-store skills (PostgreSQL, indexing, migrations, query tuning).",
      "Highlight reliability practices: tests, retries, idempotency, health checks, observability.",
      "Include API security hygiene (auth, input validation, least privilege).",
    ],
    faqs: [
      {
        question: "Which backend metrics matter most on a resume?",
        answer: "Real latency improvements, error-rate reductions, throughput handled, cost savings, or uptime — only include numbers you can defend in an interview.",
      },
    ],
  },
  {
    slug: "frontend-developer",
    title: "Frontend Developer",
    shortTitle: "Frontend",
    headline: "Free ATS Resume Checker for Frontend Developers",
    metaDescription:
      "Analyze your frontend developer PDF or DOCX resume for React, TypeScript, Next.js, accessibility, and Core Web Vitals keyword alignment.",
    intro:
      "Frontend hiring teams want crisp engineering signal beyond listing UI libraries: state management, accessibility, bundle performance, testing, and tight collaboration with design and API contracts.",
    coreSkills: ["React", "TypeScript", "Next.js", "HTML", "CSS", "Tailwind", "Testing", "Accessibility", "REST API", "Git"],
    bonusSkills: ["Playwright", "Vitest", "Core Web Vitals", "GraphQL", "Storybook", "Figma"],
    weakBullet: "Built responsive React pages for the dashboard.",
    strongBullet: "Shipped accessible React and Next.js dashboard workflows with Playwright smoke tests, cutting initial JS payload by [ADD METRIC: KB/%].",
    sampleJd: `Frontend Developer
Requirements:
- Deep experience with React, TypeScript, Next.js, HTML, and CSS
- Focus on Core Web Vitals, accessibility, and responsive mobile-first design
- Automated unit testing and end-to-end tests with Playwright
- Experience integrating REST API endpoints and CI/CD pipelines`,
    checklist: [
      "Link to a live portfolio or GitHub project with real responsive UI.",
      "Mention accessibility (keyboard navigation, semantic HTML, contrast) and performance metrics.",
      "Show testing tools you actually used (Playwright, Testing Library, Vitest).",
    ],
    faqs: [
      {
        question: "Can frontend developers use creative multi-column resume templates?",
        answer: "Save visual flair for your portfolio website. Submit a single-column, selectable-text PDF or DOCX to ATS application portals.",
      },
    ],
  },
  {
    slug: "full-stack-developer",
    title: "Full-Stack Developer",
    shortTitle: "Full-Stack",
    headline: "Free ATS Resume Checker for Full-Stack Developers",
    metaDescription:
      "Upload your full-stack PDF or DOCX resume to benchmark React, TypeScript, backend APIs, PostgreSQL, and deployment experience against any role.",
    intro:
      "Full-stack roles test end-to-end ownership: shipping user-facing UI, designing reliable APIs and databases, wiring authentication, and deploying cleanly through CI/CD.",
    coreSkills: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "REST API", "SQL", "Docker", "GitHub Actions", "CI/CD"],
    bonusSkills: ["Go", "Python", "Redis", "Playwright", "Cloudflare", "AWS"],
    weakBullet: "Worked on full-stack web features for customers.",
    strongBullet: "Delivered full-stack TypeScript features from PostgreSQL schema migration through React UI and automated Playwright checks.",
    sampleJd: `Full-Stack Developer
Requirements:
- Production experience with React, Next.js, TypeScript, and Node.js
- Solid PostgreSQL / SQL modeling and REST API design
- Automated unit testing, Docker, CI/CD with GitHub Actions
- Ownership across frontend performance, security, and cloud deployment`,
    checklist: [
      "Balance frontend and backend evidence — avoid tilting 95% to one side.",
      "Highlight at least one feature shipped end-to-end from DB schema to live UI.",
      "Include deployment, monitoring, and security basics you personally handled.",
    ],
    faqs: [
      {
        question: "How many skills should I put on a full-stack resume?",
        answer: "Focus on 12–20 core tools you can comfortably discuss in technical interviews rather than listing every library you ever touched.",
      },
    ],
  },
  {
    slug: "python-developer",
    title: "Python Developer",
    shortTitle: "Python",
    headline: "Free ATS Resume Checker for Python Developers",
    metaDescription:
      "Check your Python developer PDF or DOCX resume against real job postings for FastAPI, Django, PostgreSQL, pytest, ETL, and cloud keywords.",
    intro:
      "Python roles span web backends, automation, data pipelines, and ML engineering. Make sure your resume immediately signals which Python ecosystem you specialize in.",
    coreSkills: ["Python", "FastAPI", "Django", "PostgreSQL", "SQL", "pytest", "Docker", "REST API", "CI/CD", "Git"],
    bonusSkills: ["Celery", "Redis", "Pandas", "AWS", "Airflow", "TypeScript"],
    weakBullet: "Developed Python scripts and backend APIs.",
    strongBullet: "Built FastAPI services and PostgreSQL ETL pipelines tested with pytest, automating reporting that saved [ADD METRIC: hours/week].",
    sampleJd: `Python Developer
Requirements:
- Strong Python engineering experience (FastAPI or Django)
- PostgreSQL / SQL design and REST API development
- Automated unit testing with pytest, Docker, and GitHub Actions CI/CD
- Experience with ETL data processing and production monitoring`,
    checklist: [
      "Specify your Python specialty (APIs, data engineering, automation, or ML).",
      "Name packaging/testing tools (uv, pytest, ruff) to signal modern Python habits.",
      "Quantify runtime, reliability, or manual-hours-saved improvements truthfully.",
    ],
    faqs: [
      {
        question: "Should I list Python 3 or just Python?",
        answer: "Listing Python plus specific frameworks (FastAPI, Django, SQLAlchemy, pytest) gives far stronger keyword and seniority signal.",
      },
    ],
  },
  {
    slug: "data-analyst",
    title: "Data Analyst",
    shortTitle: "Data Analyst",
    headline: "Free ATS Resume Checker for Data Analysts",
    metaDescription:
      "Upload your data analyst PDF or DOCX resume and verify SQL, Python, BI dashboards, A/B testing, and stakeholder storytelling alignment.",
    intro:
      "Strong data analyst resumes pair crisp technical querying skills (SQL, Python, BI tools) with business decisions influenced by those analyses.",
    coreSkills: ["SQL", "Python", "Excel", "Tableau", "Power BI", "Statistics", "Dashboard", "ETL", "PostgreSQL", "A/B Testing"],
    bonusSkills: ["BigQuery", "Snowflake", "dbt", "Looker", "R", "Airflow"],
    weakBullet: "Created dashboards and analyzed customer data using SQL.",
    strongBullet: "Built automated SQL and Tableau dashboards tracking retention cohorts, informing roadmap changes tied to [ADD METRIC: real business outcome].",
    sampleJd: `Data Analyst
Requirements:
- Advanced SQL, PostgreSQL, and Python data analysis skills
- Experience building executive dashboards in Tableau or Power BI
- Strong grounding in statistics, ETL data pipelines, and stakeholder management
- Track record turning ambiguous business questions into actionable metrics`,
    checklist: [
      "Put the business decision or question first, then the SQL/BI tool used.",
      "Mention data quality checks, ETL automation, and stakeholder collaboration.",
      "Link to public dashboards or notebooks (with synthetic/public data only).",
    ],
    faqs: [
      {
        question: "What if I do not have exact revenue numbers to cite?",
        answer: "Use verifiable operational metrics instead (rows processed, reporting hours saved, query speedups) — never fabricate revenue impact.",
      },
    ],
  },
  {
    slug: "devops-engineer",
    title: "DevOps & Cloud Engineer",
    shortTitle: "DevOps / Cloud",
    headline: "Free ATS Resume Checker for DevOps & Cloud Engineers",
    metaDescription:
      "Check your DevOps / SRE / Cloud PDF or DOCX resume for AWS, Docker, Kubernetes, Terraform/OpenTofu, CI/CD, Linux, and security keywords.",
    intro:
      "DevOps and platform hiring screens emphasize infrastructure-as-code, CI/CD reliability, Linux internals, cloud security, observability, and calm incident response.",
    coreSkills: ["Linux", "Docker", "Kubernetes", "AWS", "Terraform", "OpenTofu", "CI/CD", "GitHub Actions", "Monitoring", "Cloud Security"],
    bonusSkills: ["Go", "Python", "Prometheus", "Grafana", "GCP", "OIDC"],
    weakBullet: "Managed AWS servers and helped with CI/CD deployments.",
    strongBullet: "Codified AWS infrastructure with Terraform/OpenTofu and GitHub Actions CI/CD using OIDC, eliminating static deploy keys across [ADD METRIC: services].",
    sampleJd: `DevOps / Cloud Engineer
Requirements:
- Strong Linux administration, Docker, and Kubernetes fundamentals
- Infrastructure as Code with Terraform or OpenTofu on AWS or Google Cloud
- Automated CI/CD via GitHub Actions with cloud security and secret scanning
- Experience with monitoring, incident response, and backup/restore drills`,
    checklist: [
      "Highlight Infrastructure as Code (OpenTofu/Terraform) and secret hygiene (OIDC, least privilege).",
      "Include concrete reliability wins: deploy frequency, rollback time, incident recovery, or cost reduction.",
      "List exact cloud services you actually operated rather than dumping a full catalog.",
    ],
    faqs: [
      {
        question: "Do cloud certifications help pass ATS filters?",
        answer: "Yes, when listed accurately in a dedicated Certifications line alongside hands-on production projects.",
      },
    ],
  },
  {
    slug: "product-manager",
    title: "Product Manager",
    shortTitle: "Product Mgr",
    headline: "Free ATS Resume Checker for Product Managers",
    metaDescription:
      "Analyze your product manager PDF or DOCX resume for roadmap ownership, discovery, metrics, SQL/analytics, and cross-functional delivery.",
    intro:
      "Product managers are judged on clear problem framing, prioritization under constraints, cross-functional execution, and verified user or business outcomes.",
    coreSkills: ["Product Management", "Roadmap", "SQL", "Analytics", "User Research", "A/B Testing", "Stakeholder Management", "Prioritization", "Agile", "Metrics"],
    bonusSkills: ["Figma", "SaaS", "B2B", "Growth", "Pricing", "API"],
    weakBullet: "Owned the product roadmap and worked with engineers and designers.",
    strongBullet: "Led discovery and prioritized roadmap across engineering and design, improving activation or retention by [ADD METRIC: verified result].",
    sampleJd: `Product Manager
Requirements:
- Proven product management ownership from discovery to launch
- Data-driven prioritization using SQL, product analytics, and A/B testing
- Strong stakeholder management across engineering, design, and sales
- Experience defining roadmap metrics and shipping SaaS products`,
    checklist: [
      "Lead every bullet with the user problem and measurable outcome, not a meeting duty.",
      "Show collaboration across engineering, design, and go-to-market teams.",
      "Highlight technical fluency (APIs, SQL, analytics) accurately where relevant.",
    ],
    faqs: [
      {
        question: "How can career-switchers frame non-PM experience?",
        answer: "Translate real ownership into product evidence: scoping requirements, prioritizing trade-offs, analyzing user feedback, and shipping outcomes.",
      },
    ],
  },
  {
    slug: "data-engineer",
    title: "Data Engineer",
    shortTitle: "Data Eng",
    headline: "Free ATS Resume Checker for Data Engineers",
    metaDescription:
      "Check your data engineer PDF or DOCX resume for SQL, Python, dbt, Spark, Airflow, warehouse modeling, and CI/CD keywords.",
    intro:
      "Data engineering hiring teams look for reliable pipelines, warehouse modeling, idempotency, data quality checks, and measurable throughput or cost wins.",
    coreSkills: ["Python", "SQL", "PostgreSQL", "ETL", "Airflow", "dbt", "Snowflake", "Spark", "Docker", "CI/CD"],
    bonusSkills: ["Kafka", "BigQuery", "Terraform", "AWS", "Data Quality", "Parquet"],
    weakBullet: "Built data pipelines for analytics team reporting.",
    strongBullet: "Orchestrated Python, dbt, and Airflow ETL pipelines processing [ADD METRIC: rows/GB daily] with automated schema tests.",
    sampleJd: `Data Engineer
Requirements:
- Strong Python and SQL expertise with dimensional modeling
- Production ETL orchestration using Airflow and dbt
- Experience with PostgreSQL, Snowflake, or BigQuery warehouses
- Automated testing, Docker, CI/CD, and cloud data security`,
    checklist: [
      "State pipeline volume, cadence, SLA, and cost or reliability impact truthfully.",
      "Highlight data quality gates (dbt tests, lineage, backfill safety).",
      "Separate warehouse modeling from orchestration and cloud infra skills.",
    ],
    faqs: [
      {
        question: "Should data engineers include BI tools on their resume?",
        answer: "Include BI tools briefly if you supported dashboards, while keeping 80% of bullets focused on pipelines, modeling, and reliability.",
      },
    ],
  },
  {
    slug: "machine-learning-engineer",
    title: "Machine Learning Engineer",
    shortTitle: "ML Engineer",
    headline: "Free ATS Resume Checker for Machine Learning Engineers",
    metaDescription:
      "Benchmark your ML / AI engineer PDF or DOCX resume against real job postings for Python, PyTorch, evaluation, MLOps, and deployment skills.",
    intro:
      "Production ML teams care less about toy notebooks and more about dataset hygiene, offline/online evaluation, inference latency, cost control, and monitoring.",
    coreSkills: ["Python", "Machine Learning", "PyTorch", "SQL", "Statistics", "Docker", "REST API", "MLOps", "Evaluation", "CI/CD"],
    bonusSkills: ["Kubernetes", "Go", "AWS", "ONNX", "Feature Store", "Vector Search"],
    weakBullet: "Trained machine learning models for recommendations.",
    strongBullet: "Deployed PyTorch ranking models behind a Dockerized REST API with offline/online evaluation, cutting p95 latency to [ADD METRIC: ms].",
    sampleJd: `Machine Learning Engineer
Requirements:
- Strong Python, PyTorch, SQL, and applied machine learning fundamentals
- Experience deploying and monitoring models via REST API and Docker
- Rigorous offline/online evaluation and CI/CD automation
- Focus on latency, cost efficiency, and data privacy`,
    checklist: [
      "Pair model metrics (AUC, F1, latency) with real product or business outcomes.",
      "Show production deployment hygiene — versioning, monitoring, and rollback.",
      "Include dataset quality, evaluation design, and privacy constraints.",
    ],
    faqs: [
      {
        question: "Should I list research papers on an industry ML resume?",
        answer: "Include 1–2 relevant publications briefly, prioritizing shipped models and measurable engineering impact.",
      },
    ],
  },
  {
    slug: "cybersecurity-analyst",
    title: "Cybersecurity Analyst",
    shortTitle: "Security",
    headline: "Free ATS Resume Checker for Cybersecurity Analysts",
    metaDescription:
      "Verify your cybersecurity resume against SOC, SIEM, cloud security, IAM, incident response, and compliance requirements.",
    intro:
      "Security teams scan for hands-on tooling, incident triage discipline, least-privilege IAM, threat detection, and clear remediation outcomes.",
    coreSkills: ["Cloud Security", "SIEM", "Incident Response", "IAM", "Network Security", "Linux", "Python", "Vulnerability Management", "OWASP", "Monitoring"],
    bonusSkills: ["AWS", "Terraform", "Zero Trust", "SOC 2", "ISO 27001", "CISSP"],
    weakBullet: "Monitored security alerts and helped fix vulnerabilities.",
    strongBullet: "Triaged SIEM alerts and automated vulnerability remediation playbooks, reducing mean time to respond by [ADD METRIC: %/hours].",
    sampleJd: `Cybersecurity Analyst
Requirements:
- Hands-on SIEM monitoring, incident response, and log analysis
- Strong cloud security, IAM least privilege, and OWASP knowledge
- Experience with vulnerability management, Linux, and Python scripting
- Familiarity with SOC 2 or ISO 27001 compliance controls`,
    checklist: [
      "Never include confidential vulnerability details or client identifiers.",
      "Highlight detection engineering, triage speed, and risk reduction outcomes.",
      "List active certifications cleanly with issue/expiry years.",
    ],
    faqs: [
      {
        question: "Do hands-on labs count for entry-level security roles?",
        answer: "Yes — clearly labeled home labs, CTF write-ups, and open-source detection rules show genuine practical skill.",
      },
    ],
  },
  {
    slug: "ux-designer",
    title: "UX / Product Designer",
    shortTitle: "UX Designer",
    headline: "Free ATS Resume Checker for UX & Product Designers",
    metaDescription:
      "Analyze your UX or product designer PDF or DOCX resume for Figma, user research, design systems, prototyping, and accessibility alignment.",
    intro:
      "Design hiring teams review portfolios first, yet ATS parsers still screen resumes for research rigor, design systems, accessibility, and cross-functional impact.",
    coreSkills: ["Figma", "User Research", "Prototyping", "Design Systems", "Accessibility", "Wireframing", "Usability Testing", "Information Architecture", "HTML", "Analytics"],
    bonusSkills: ["CSS", "Storybook", "A/B Testing", "B2B SaaS", "Motion", "Workshop Facilitation"],
    weakBullet: "Designed screens and flows in Figma for the web app.",
    strongBullet: "Redesigned onboarding flows in Figma validated via usability testing, improving task completion by [ADD METRIC: %].",
    sampleJd: `Product Designer (UX/UI)
Requirements:
- Deep Figma expertise, prototyping, and scalable design systems
- Experience running user research, usability testing, and accessibility reviews
- Ability to partner closely with engineering and product management
- Portfolio demonstrating measurable end-to-end outcomes`,
    checklist: [
      "Put a clickable, password-free portfolio URL directly in your header.",
      "Submit a single-column selectable-text PDF to ATS portals — save visuals for the portfolio.",
      "Tie each project bullet to a user problem, research insight, and verified outcome.",
    ],
    faqs: [
      {
        question: "Should designers submit graphic-heavy Canva resumes to ATS portals?",
        answer: "Avoid heavy graphics and multi-column text boxes in ATS uploads; link to your visual portfolio instead.",
      },
    ],
  },
  {
    slug: "marketing-manager",
    title: "Marketing Manager",
    shortTitle: "Marketing",
    headline: "Free ATS Resume Checker for Marketing Managers",
    metaDescription:
      "Check your marketing manager PDF or DOCX resume for SEO, content, demand generation, analytics, lifecycle, and conversion keywords.",
    intro:
      "Modern marketing hires prove pipeline contribution, retention lift, channel economics (CAC/LTV), and disciplined experimentation — not vague branding buzzwords.",
    coreSkills: ["SEO", "Content Strategy", "Analytics", "A/B Testing", "Email Marketing", "Demand Generation", "Conversion Optimization", "Campaign Management", "Copywriting", "CRM"],
    bonusSkills: ["SQL", "B2B SaaS", "Product Marketing", "Google Analytics", "HubSpot", "Pricing"],
    weakBullet: "Managed social media and email marketing campaigns.",
    strongBullet: "Owned SEO and lifecycle email campaigns generating [ADD METRIC: qualified leads/revenue] while cutting acquisition cost by [ADD METRIC: %].",
    sampleJd: `Growth & Marketing Manager
Requirements:
- Proven SEO, content strategy, and B2B demand generation ownership
- Strong analytics, A/B testing, and conversion optimization discipline
- Hands-on CRM, lifecycle email marketing, and campaign attribution
- Clear copywriting and cross-functional collaboration with product and sales`,
    checklist: [
      "Show channel ownership alongside verified conversion, pipeline, or CAC metrics.",
      "Mention exact tools actually used (CRM, analytics, email automation).",
      "Keep tone crisp and outcome-driven — avoid bloated adjectives.",
    ],
    faqs: [
      {
        question: "What metrics matter most on a marketing resume?",
        answer: "Qualified pipeline, organic signups, activation/conversion lift, retention, and cost per acquisition.",
      },
    ],
  },
  {
    slug: "sales-account-executive",
    title: "Sales & Account Executive",
    shortTitle: "Sales / AE",
    headline: "Free ATS Resume Checker for Sales & Account Executives",
    metaDescription:
      "Benchmark your Account Executive or B2B sales PDF or DOCX resume for quota attainment, pipeline generation, CRM hygiene, and closing skills.",
    intro:
      "Sales recruiters scan resumes in seconds for three things: consistent quota attainment, average deal size / cycle length, and territory or segment complexity.",
    coreSkills: ["B2B Sales", "Pipeline Management", "CRM", "Salesforce", "Discovery", "Negotiation", "Account Management", "Forecasting", "Outbound", "Closing"],
    bonusSkills: ["SaaS", "Enterprise", "HubSpot", "Value Selling", "Renewals", "Partnerships"],
    weakBullet: "Responsible for calling prospects and closing software deals.",
    strongBullet: "Achieved [ADD METRIC: % of quota] selling B2B SaaS contracts with an average deal size of [ADD METRIC: ACV] across [ADD METRIC: segment].",
    sampleJd: `Account Executive (B2B SaaS)
Requirements:
- Proven B2B sales track record across outbound discovery, negotiation, and closing
- Disciplined CRM pipeline management and forecasting in Salesforce or HubSpot
- Experience managing multi-stakeholder deals from demo to renewal
- Consistent quota attainment in high-growth environments`,
    checklist: [
      "Lead every role with verified segment, ACV range, sales cycle, and quota %.",
      "Show outbound self-sourced pipeline separately from inbound leads.",
      "Keep formatting crisp and 1–2 pages max with zero fluff.",
    ],
    faqs: [
      {
        question: "How should first-time AEs structure an SDR-to-AE resume?",
        answer: "Highlight qualified pipeline generated, meeting-to-opportunity conversion rate, and any mentored deals.",
      },
    ],
  },
  {
    slug: "qa-sdet-engineer",
    title: "QA & SDET Engineer",
    shortTitle: "QA / SDET",
    headline: "Free ATS Resume Checker for QA & SDET Engineers",
    metaDescription: "Check your QA Automation or SDET resume for Playwright, Selenium, API testing, CI/CD, and defect-reduction evidence.",
    intro: "QA hiring managers differentiate manual click-testers from engineers who prevent regressions automatically inside CI pipelines.",
    coreSkills: ["Playwright", "Selenium", "Cypress", "API Testing", "Postman", "SQL", "CI/CD", "Jest", "Pytest", "Bug Tracking"],
    bonusSkills: ["k6", "JMeter", "Docker", "GitHub Actions", "TypeScript", "Python"],
    weakBullet: "Tested web applications and logged bugs in Jira.",
    strongBullet: "Automated 180+ end-to-end Playwright smoke checks in GitHub Actions, catching regressions pre-merge and cutting manual QA time by [ADD METRIC: hours/sprint].",
    sampleJd: `QA Automation / SDET Engineer\nRequirements:\n- Strong UI and API automation with Playwright, Cypress, or Selenium\n- CI/CD integration, regression suites, and SQL data validation\n- Performance or load testing experience with k6 or JMeter`,
    checklist: ["Quantify automated coverage vs manual testing effort.", "Name the exact frameworks and CI pipelines you maintained."],
    faqs: [{ question: "Should I list manual testing tools alongside automation?", answer: "Keep manual test case design brief and lead with automation frameworks and CI stability." }],
  },
  {
    slug: "devops-sre-engineer",
    title: "DevOps & SRE Engineer",
    shortTitle: "DevOps / SRE",
    headline: "Free ATS Resume Checker for DevOps & SRE Engineers",
    metaDescription: "Benchmark your DevOps or Site Reliability Engineer resume for Terraform/OpenTofu, Kubernetes, CI/CD, Linux, and incident reliability.",
    intro: "Reliability teams screen for infrastructure-as-code ownership, observability depth, deployment safety, and measurable uptime or cost wins.",
    coreSkills: ["Linux", "Docker", "Kubernetes", "Terraform", "CI/CD", "AWS", "GitHub Actions", "Prometheus", "Grafana", "Networking"],
    bonusSkills: ["OpenTofu", "Helm", "Ansible", "GCP", "Go", "Python"],
    weakBullet: "Managed AWS servers and deployment pipelines.",
    strongBullet: "Codified AWS infrastructure in Terraform/OpenTofu with automated rollback pipelines, lowering deployment failures by [ADD METRIC: %].",
    sampleJd: `DevOps / SRE Engineer\nRequirements:\n- Production Docker, Kubernetes, Linux, and Terraform/OpenTofu\n- CI/CD automation, IAM least privilege, monitoring, and alerting\n- Incident response and cloud cost optimization`,
    checklist: ["Lead with real uptime, MTTR, deploy frequency, or cloud bill reductions.", "Include security hygiene (IAM, secrets management, backups)."],
    faqs: [{ question: "Do cloud certifications help pass screens?", answer: "Certifications add signal when paired with production IaC and on-call experience." }],
  },
  {
    slug: "business-analyst",
    title: "Business Analyst",
    shortTitle: "Business Analyst",
    headline: "Free ATS Resume Checker for Business Analysts",
    metaDescription: "Check your Business Analyst PDF or DOCX resume for SQL, requirements gathering, dashboards, UAT, and stakeholder outcomes.",
    intro: "Great BA resumes bridge messy stakeholder needs and clean measurable decisions using SQL, process mapping, and crisp reporting.",
    coreSkills: ["SQL", "Excel", "Power BI", "Tableau", "Requirements Gathering", "BRD", "FRD", "Stakeholder Management", "UAT", "Jira"],
    bonusSkills: ["Python", "Looker", "Agile", "BPMN", "ERP", "Salesforce"],
    weakBullet: "Gathered requirements and made Excel reports for managers.",
    strongBullet: "Authored BRD/FRD specs and automated Power BI KPI tracking in SQL, saving [ADD METRIC: hours/week] in manual reporting.",
    sampleJd: `Business Analyst\nRequirements:\n- Strong SQL, Excel, and Power BI / Tableau dashboarding\n- Requirements elicitation, BRD/FRD documentation, and UAT coordination\n- Experience working across engineering, ops, and leadership`,
    checklist: ["Highlight business decisions influenced by your analysis.", "Include both technical (SQL/BI) and functional (BRD/UAT) terms."],
    faqs: [{ question: "Do BAs need coding skills?", answer: "SQL and strong Excel are expected for most analytical roles; Python is a helpful bonus." }],
  },
  {
    slug: "hr-talent-manager",
    title: "HR & Talent Acquisition",
    shortTitle: "HR / Talent",
    headline: "Free ATS Resume Checker for HR & Talent Acquisition",
    metaDescription: "Analyze your HR or recruiter resume for time-to-hire, sourcing channels, ATS operations, compliance, and retention impact.",
    intro: "HR leaders look for hiring velocity, candidate experience, labor compliance discipline, and clear retention outcomes — not generic 'people person' phrasing.",
    coreSkills: ["Talent Acquisition", "ATS", "Sourcing", "Onboarding", "Employee Relations", "HRIS", "Compliance", "Offer Negotiation", "Performance Management", "Payroll"],
    bonusSkills: ["Workday", "Greenhouse", "LinkedIn Recruiter", "Employer Branding", "L&D", "Labor Law"],
    weakBullet: "Handled hiring and employee engagement activities.",
    strongBullet: "Led full-cycle recruiting across [ADD METRIC: roles] while reducing average time-to-hire from [X] to [Y] days.",
    sampleJd: `HR & Talent Acquisition Specialist\nRequirements:\n- End-to-end recruiting, structured interviewing, and ATS hygiene\n- Onboarding, employee relations, policy compliance, and HRIS reporting`,
    checklist: ["Show hiring volume, offer acceptance rate, or retention metrics.", "State the regions/compliance standards you know (e.g. India DPDP, GDPR, US HR)."],
    faqs: [{ question: "What should agency recruiters emphasize?", answer: "Placements closed, client retention, average fill time, and niche role specialties." }],
  },
  {
    slug: "accountant-chartered-accountant",
    title: "Accountant & Chartered Accountant",
    shortTitle: "Accounting / CA",
    headline: "Free ATS Resume Checker for Accountants & CAs",
    metaDescription: "Audit your Accountant or CA PDF/DOCX resume for GST, TDS, statutory audit, reconciliation, IFRS/Ind AS, and ERP software keywords.",
    intro: "Finance and audit teams prioritize regulatory accuracy, close-cycle speed, ERP fluency, and clean reconciliation ownership.",
    coreSkills: ["Financial Reporting", "Reconciliation", "GST", "TDS", "Taxation", "Statutory Audit", "Excel", "Tally", "SAP", "IFRS"],
    bonusSkills: ["Ind AS", "QuickBooks", "NetSuite", "Month-End Close", "FP&A", "Internal Audit"],
    weakBullet: "Prepared monthly accounts and helped during tax audits.",
    strongBullet: "Owned month-end close, GST/TDS filings, and bank reconciliations across [ADD METRIC: entities/volume] with zero audit penalties.",
    sampleJd: `Accountant / Chartered Accountant\nRequirements:\n- Strong IFRS / Ind AS financial reporting, GST, TDS, and reconciliations\n- Experience with month-end close, statutory audits, and Tally/SAP/NetSuite`,
    checklist: ["Highlight close-cycle days reduced and audit outcomes.", "Specify exact accounting standards and ERPs."],
    faqs: [{ question: "Should CAs put articleship details on page 1?", answer: "Yes for newly qualified CAs — list major audit industries and tax exposure concisely." }],
  },
  {
    slug: "digital-marketing-specialist",
    title: "Digital Marketing Specialist",
    shortTitle: "Digital Mktg",
    headline: "Free ATS Resume Checker for Digital Marketers",
    metaDescription: "Check your digital marketing resume for SEO, Google Ads, Meta Ads, GA4, ROAS, conversion optimization, and pipeline attribution.",
    intro: "Growth managers immediately ignore vague 'managed social media' lines. Lead with channels owned, spend efficiency, and verified pipeline or ROAS.",
    coreSkills: ["SEO", "Google Ads", "Meta Ads", "GA4", "Content Marketing", "Email Marketing", "CRO", "PPC", "Analytics", "Copywriting"],
    bonusSkills: ["HubSpot", "Ahrefs", "Semrush", "Tag Manager", "UTM Attribution", "B2B Demand Gen"],
    weakBullet: "Ran paid ads and improved website traffic.",
    strongBullet: "Managed Google and Meta paid acquisition campaigns, scaling qualified leads while lowering CAC by [ADD METRIC: %].",
    sampleJd: `Digital Marketing Specialist\nRequirements:\n- Proven ownership of SEO, PPC (Google/Meta Ads), and GA4 analytics\n- Strong CRO, email lifecycle, and CAC/ROAS reporting`,
    checklist: ["Separate organic growth from paid spend efficiency.", "List exact analytics and ad platforms used."],
    faqs: [{ question: "Should I mention ad budgets managed?", answer: "Only accurate ranges you directly optimized — it signals scale immediately." }],
  },
  {
    slug: "customer-success-manager",
    title: "Customer Success Manager",
    shortTitle: "Customer Success",
    headline: "Free ATS Resume Checker for Customer Success Managers",
    metaDescription: "Score your CSM resume for NRR, churn reduction, onboarding, QBRs, CRM fluency, and expansion revenue outcomes.",
    intro: "Post-sales teams hire for retention discipline: net revenue retention (NRR), renewal rate, adoption playbooks, and executive QBR ownership.",
    coreSkills: ["Customer Success", "Retention", "Renewal", "Onboarding", "QBR", "CRM", "Salesforce", "HubSpot", "Account Management", "Churn Reduction"],
    bonusSkills: ["NRR", "Gainsight", "Upsell", "SaaS", "SQL", "Escalation Management"],
    weakBullet: "Helped enterprise customers use the software smoothly.",
    strongBullet: "Managed a portfolio of [ADD METRIC: accounts/ARR] driving renewal health through structured QBRs and onboarding playbooks.",
    sampleJd: `Customer Success Manager\nRequirements:\n- Manage onboarding, adoption, renewals, and QBRs for SaaS accounts\n- Track health scores in Salesforce/Gainsight and partner with Product/Support`,
    checklist: ["Include book size, renewal %, and churn saved where verifiable.", "Show cross-functional influence with Product and Sales."],
    faqs: [{ question: "What differentiates CSM from Support?", answer: "Proactive adoption, QBRs, renewals, and expansion metrics rather than ticket counts alone." }],
  },
  {
    slug: "operations-manager",
    title: "Operations Manager",
    shortTitle: "Operations",
    headline: "Free ATS Resume Checker for Operations Managers",
    metaDescription: "Analyze your Operations Manager resume for SLA management, SOP design, vendor coordination, logistics, cost control, and Excel/BI.",
    intro: "Operations hiring teams want disciplined execution: SLA reliability, cycle-time reductions, vendor negotiation, and SOPs that scale without heroics.",
    coreSkills: ["Operations Management", "SOP", "SLA", "Vendor Management", "Process Improvement", "Supply Chain", "Excel", "Budgeting", "Project Management", "Logistics"],
    bonusSkills: ["Six Sigma", "Lean", "ERP", "SQL", "Power BI", "Inventory Management"],
    weakBullet: "Oversaw daily operations and coordinated with vendors.",
    strongBullet: "Standardized vendor SLAs and fulfillment SOPs across [ADD METRIC: sites/orders], lowering unit cost by [ADD METRIC: %].",
    sampleJd: `Operations Manager\nRequirements:\n- Own daily SOPs, SLA tracking, vendor management, and process optimization\n- Strong Excel/BI reporting and cross-team execution`,
    checklist: ["Show cost savings, error reductions, or SLA compliance %.", "Include team size and geographic/site scope."],
    faqs: [{ question: "Is Six Sigma required?", answer: "Not required, though Lean/Six Sigma principles help in logistics and manufacturing." }],
  },
  {
    slug: "cybersecurity-analyst",
    title: "Cybersecurity Analyst",
    shortTitle: "Cybersecurity",
    headline: "Free ATS Resume Checker for Cybersecurity Analysts",
    metaDescription: "Benchmark your SOC or cybersecurity resume for SIEM, IAM, vulnerability management, OWASP, incident response, and compliance.",
    intro: "Security teams scan for hands-on detection, triage, remediation, and cloud/IAM hardening experience over generic theory.",
    coreSkills: ["SIEM", "Incident Response", "IAM", "Vulnerability Management", "OWASP", "Network Security", "Linux", "Cloud Security", "SOC", "Compliance"],
    bonusSkills: ["Splunk", "CrowdStrike", "MITRE ATT&CK", "SOC 2", "ISO 27001", "Python"],
    weakBullet: "Monitored security alerts and prepared incident reports.",
    strongBullet: "Triaged SIEM alerts and automated IAM/vulnerability remediation checks, reducing mean time to respond by [ADD METRIC: %].",
    sampleJd: `Cybersecurity Analyst\nRequirements:\n- Hands-on SIEM monitoring, incident response, and vulnerability remediation\n- IAM least privilege, OWASP, cloud security, and SOC 2 / ISO 27001 familiarity`,
    checklist: ["Mention real tools, playbooks, and incident/triage scope.", "Never disclose sensitive client vulnerabilities or internal IPs."],
    faqs: [{ question: "Which certs help entry-level analysts?", answer: "CompTIA Security+ or cloud security certs paired with home-lab writeups carry strong signal." }],
  },
  {
    slug: "mobile-developer",
    title: "Mobile Developer (iOS / Android / Flutter)",
    shortTitle: "Mobile Dev",
    headline: "Free ATS Resume Checker for Mobile Developers",
    metaDescription: "Check your iOS, Android, React Native, or Flutter resume for crash-free sessions, app store releases, offline sync, and performance.",
    intro: "Mobile recruiters look for shipped apps on App Store / Play Store, crash-free session rates, memory/startup performance, and clean API sync.",
    coreSkills: ["React Native", "Flutter", "Swift", "Kotlin", "iOS", "Android", "REST API", "Git", "Testing", "CI/CD"],
    bonusSkills: ["SwiftUI", "Jetpack Compose", "Firebase", "GraphQL", "Fastlane", "Sentry"],
    weakBullet: "Developed screens for our mobile app.",
    strongBullet: "Shipped Kotlin/React Native checkout flows with automated CI releases, improving crash-free sessions to [ADD METRIC: %].",
    sampleJd: `Mobile Developer\nRequirements:\n- Ship production iOS/Android apps using Swift, Kotlin, Flutter, or React Native\n- Focus on startup latency, offline resilience, automated testing, and store releases`,
    checklist: ["Link live App Store / Play Store apps where public.", "Mention crash-free %, app size, or cold-start improvements."],
    faqs: [{ question: "Should I list both native and cross-platform?", answer: "Lead with your strongest production stack and note secondary frameworks honestly." }],
  },
  {
    slug: "fresh-graduate-entry-level",
    title: "Fresh Graduate / Entry-Level",
    shortTitle: "Fresher",
    headline: "Free ATS Resume Checker for Fresh Graduates & Freshers",
    metaDescription: "Check your campus placement or entry-level PDF/DOCX resume for clean ATS formatting, project impact, internships, and core skills.",
    intro: "Without years of full-time history, recruiters judge freshers strictly on **real deployed projects**, internships, problem-solving clarity, and clean single-page formatting.",
    coreSkills: ["Communication", "Problem Solving", "Projects", "Internship", "Git", "SQL", "Excel", "Python", "JavaScript", "Teamwork"],
    bonusSkills: ["React", "Java", "Data Structures", "Power BI", "APIs", "Certifications"],
    weakBullet: "Hardworking fresher seeking a challenging opportunity to learn.",
    strongBullet: "Built a live [project name] using [stack] solving [concrete problem] for [ADD METRIC: users/records], deployed with clean documentation.",
    sampleJd: `Graduate Trainee / Entry-Level Associate\nRequirements:\n- Strong fundamentals in problem solving, communication, and core domain skills\n- Demonstrable academic projects, internships, or open-source work`,
    checklist: ["Keep strictly to 1 crisp page with zero photos or skill-rating bars.", "Put live project links and internship outcomes above coursework lists."],
    faqs: [{ question: "Should freshers include an Objective statement?", answer: "Replace generic objectives with a 2-line factual summary naming your target role and top 3 skills/projects." }],
  },
  {
    slug: "finance-fpa-analyst",
    title: "Finance & FP&A Analyst",
    shortTitle: "Finance / FP&A",
    headline: "Free ATS Resume Checker for Finance & FP&A Analysts",
    metaDescription: "Audit your Financial Analyst or FP&A resume for financial modeling, variance analysis, DCF, SQL/Excel, forecasting, and board reporting.",
    intro: "FP&A hiring managers scan for forecasting accuracy, driver-based models, unit economics insight, and crisp board-deck storytelling.",
    coreSkills: ["Financial Modeling", "Forecasting", "Variance Analysis", "Excel", "Budgeting", "FP&A", "DCF", "Valuation", "SQL", "Power BI"],
    bonusSkills: ["SaaS Metrics", "LTV", "CAC", "Unit Economics", "NetSuite", "Anaplan"],
    weakBullet: "Updated weekly finance spreadsheets for leadership.",
    strongBullet: "Built driver-based annual operating models and monthly variance decks across [ADD METRIC: budget/business units], improving forecast accuracy.",
    sampleJd: `Finance / FP&A Analyst\nRequirements:\n- 3-statement financial modeling, budgeting, forecasting, and variance analysis\n- Advanced Excel, SQL/BI, and executive reporting`,
    checklist: ["Highlight business units/revenue scope supported without exposing confidential figures.", "Name modeling depth (3-statement, cohort, unit economics, DCF)."],
    faqs: [{ question: "Do finance resumes still need to be strictly conservative?", answer: "Yes — classic single-column typography and crisp tabular numbers outperform decorative templates." }],
  },
];

export function getRoleGuideBySlug(slug: string): RoleSeoGuide | undefined {
  return ROLE_SEO_GUIDES.find((role) => role.slug === slug);
}
