# API Contract — `career-platform`

Base URL (local): `http://127.0.0.1:3000/api`

Error envelope:
```json
{ "error": { "code": "validation_error", "message": "Human-readable error" } }
```

## Public endpoints (no account required)
- `GET /api/health` — app status, version, `dbConfigured`, `storageBackend`, `aiMode`
- `POST /api/ats/analyze` — body `{ resumeText, jobDescription }` → deterministic `det-v1` score, 4 buckets, matched/missing keywords, suggestions
- `GET /api/jobs?q=&workMode=&source=&limit=` — searches Postgres FTS when `DATABASE_URL` is configured, or returns 5-min cached live compliant feed results (`mode: "postgres" | "live"`)
- `POST /api/resumes/parse` — `multipart/form-data` (`file`: `.pdf`/`.docx`/`.txt`, <= 5 MB) or JSON `{ rawText }` → structured resume with stable fact IDs
- `POST /api/tailor` — body `{ resumeText, jobDescription }` → ATS score, evidence-locked bullet diffs (`sourceFactId`), `[ADD METRIC]` prompts, honest keyword gaps

## Account & persisted endpoints (require session cookie + `DATABASE_URL`)
- `POST /api/auth/register` — `{ email, password, displayName? }`
- `POST /api/auth/login` — `{ email, password }`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `DELETE /api/auth/account` — deletes stored resume files then cascades `public.users`
- `GET /api/resumes` · `POST /api/resumes` · `DELETE /api/resumes/:id`
- `GET /api/applications` · `POST /api/applications` · `PATCH /api/applications/:id` · `DELETE /api/applications/:id`
