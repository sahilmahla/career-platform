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
];

export function getRoleGuideBySlug(slug: string): RoleSeoGuide | undefined {
  return ROLE_SEO_GUIDES.find((role) => role.slug === slug);
}
