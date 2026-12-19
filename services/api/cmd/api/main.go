package main

import (
	"context"
	"flag"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/sahilmahla/career-platform/services/api/internal/config"
	"github.com/sahilmahla/career-platform/services/api/internal/db"
	"github.com/sahilmahla/career-platform/services/api/internal/httpapi"
	"github.com/sahilmahla/career-platform/services/api/internal/queue"
)

func main() {
	mode := flag.String("mode", "api", "run mode: api | worker | migrate")
	flag.Parse()

	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	cfg := config.Load()

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	var pool *pgxpool.Pool
	if cfg.DatabaseURL != "" {
		var err error
		pool, err = db.Connect(ctx, cfg.DatabaseURL)
		if err != nil {
			logger.Error("database connection failed", "error", err)
			os.Exit(1)
		}
		defer pool.Close()
		logger.Info("connected to postgresql")
	} else {
		logger.Warn("DATABASE_URL not set; running in stateless mode")
	}

	switch *mode {
	case "migrate":
		if pool == nil {
			logger.Error("DATABASE_URL is required for --mode=migrate")
			os.Exit(1)
		}
		applied, err := db.RunMigrations(ctx, pool, cfg.MigrationsDir)
		if err != nil {
			logger.Error("migrations failed", "error", err)
			os.Exit(1)
		}
		logger.Info("migrations complete", "applied", applied)
		return

	case "worker":
		if pool == nil {
			logger.Error("DATABASE_URL is required for --mode=worker")
			os.Exit(1)
		}
		handlers := map[string]queue.Handler{
			"noop": func(_ context.Context, _ queue.Job) error { return nil },
		}
		logger.Info("starting background worker", "concurrency", cfg.WorkerConcurrency)
		for i := 0; i < cfg.WorkerConcurrency; i++ {
			id := "worker-" + string(rune('a'+i))
			go queue.RunLoop(ctx, pool, id, logger, handlers)
		}
		<-ctx.Done()
		logger.Info("worker stopped")
		return

	case "api":
		srv := &http.Server{
			Addr:              ":" + cfg.Port,
			Handler:           httpapi.NewServer(cfg, pool, logger),
			ReadHeaderTimeout: 5 * time.Second,
			ReadTimeout:       30 * time.Second,
			WriteTimeout:      30 * time.Second,
			IdleTimeout:       60 * time.Second,
		}
		go func() {
			logger.Info("http server listening", "addr", srv.Addr)
			if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
				logger.Error("http server error", "error", err)
				os.Exit(1)
			}
		}()
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdownCtx)
		logger.Info("http server stopped")

	default:
		logger.Error("unknown mode", "mode", *mode)
		os.Exit(1)
	}
}
