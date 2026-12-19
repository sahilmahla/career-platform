package config

import (
	"os"
	"strconv"
	"strings"
)

// Config holds validated runtime configuration loaded from environment variables.
type Config struct {
	Port                 string
	DatabaseURL          string
	AllowedOrigins       []string
	StorageBackend       string
	LocalStorageDir      string
	S3Endpoint           string
	S3Bucket             string
	S3Region             string
	CookieSecure         bool
	PaddleWebhookSecret  string
	MigrationsDir        string
	MaxUploadBytes       int64
	WorkerConcurrency    int
	AIMonthlySpendCapUSD float64
}

// Load reads environment variables with safe local development defaults.
func Load() Config {
	origins := splitCSV(getEnv("ALLOWED_ORIGINS", "http://127.0.0.1:3000,http://localhost:3000"))
	maxMB := getEnvInt("MAX_UPLOAD_MB", 5)
	workers := getEnvInt("WORKER_CONCURRENCY", 4)
	capUSD, _ := strconv.ParseFloat(getEnv("AI_MONTHLY_SPEND_CAP_USD", "0"), 64)

	return Config{
		Port:                 getEnv("PORT", "8080"),
		DatabaseURL:          strings.TrimSpace(os.Getenv("DATABASE_URL")),
		AllowedOrigins:       origins,
		StorageBackend:       getEnv("STORAGE_BACKEND", "local"),
		LocalStorageDir:      getEnv("LOCAL_STORAGE_DIR", ".data/uploads"),
		S3Endpoint:           strings.TrimSpace(os.Getenv("S3_ENDPOINT")),
		S3Bucket:             strings.TrimSpace(os.Getenv("S3_BUCKET")),
		S3Region:             getEnv("S3_REGION", "auto"),
		CookieSecure:         strings.EqualFold(getEnv("ENV", "development"), "production"),
		PaddleWebhookSecret:  strings.TrimSpace(os.Getenv("PADDLE_WEBHOOK_SECRET")),
		MigrationsDir:        getEnv("MIGRATIONS_DIR", "../../database/migrations"),
		MaxUploadBytes:       int64(maxMB) * 1024 * 1024,
		WorkerConcurrency:    workers,
		AIMonthlySpendCapUSD: capUSD,
	}
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func getEnvInt(key string, fallback int) int {
	v := strings.TrimSpace(os.Getenv(key))
	if v == "" {
		return fallback
	}
	n, err := strconv.Atoi(v)
	if err != nil || n <= 0 {
		return fallback
	}
	return n
}

func splitCSV(raw string) []string {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}
