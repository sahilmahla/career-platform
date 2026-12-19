package storage

import (
	"context"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

// Provider abstracts object storage (local disk in dev, S3-compatible R2/S3/MinIO/B2 in prod).
type Provider interface {
	Backend() string
	Put(ctx context.Context, key string, data []byte) error
	Get(ctx context.Context, key string) ([]byte, error)
	Delete(ctx context.Context, key string) error
}

// LocalDisk stores objects under a single root directory with path-traversal protection.
type LocalDisk struct {
	baseDir string
}

func NewLocalDisk(baseDir string) (*LocalDisk, error) {
	abs, err := filepath.Abs(baseDir)
	if err != nil {
		return nil, err
	}
	return &LocalDisk{baseDir: abs}, nil
}

func (l *LocalDisk) Backend() string { return "local" }

func (l *LocalDisk) resolve(key string) (string, error) {
	clean := strings.TrimLeft(filepath.ToSlash(key), "/")
	if clean == "" || strings.Contains(clean, "\x00") {
		return "", errors.New("invalid storage key")
	}
	target := filepath.Clean(filepath.Join(l.baseDir, filepath.FromSlash(clean)))
	prefix := l.baseDir + string(os.PathSeparator)
	if !strings.HasPrefix(target, prefix) {
		return "", errors.New("storage path traversal blocked")
	}
	return target, nil
}

func (l *LocalDisk) Put(_ context.Context, key string, data []byte) error {
	target, err := l.resolve(key)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o750); err != nil {
		return fmt.Errorf("mkdir: %w", err)
	}
	return os.WriteFile(target, data, 0o640)
}

func (l *LocalDisk) Get(_ context.Context, key string) ([]byte, error) {
	target, err := l.resolve(key)
	if err != nil {
		return nil, err
	}
	return os.ReadFile(target)
}

func (l *LocalDisk) Delete(_ context.Context, key string) error {
	target, err := l.resolve(key)
	if err != nil {
		return err
	}
	if err := os.Remove(target); err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	return nil
}
