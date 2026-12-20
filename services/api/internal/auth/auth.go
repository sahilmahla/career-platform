package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/argon2"
)

const (
	argonMemory      = 64 * 1024
	argonIterations  = 2
	argonParallelism = 2
	argonKeyLen      = 32
	saltLen          = 16
)

// HashPassword hashes a plaintext password with Argon2id and a unique random salt.
func HashPassword(password string) (string, error) {
	if len(password) < 8 {
		return "", errors.New("password must be at least 8 characters")
	}
	salt := make([]byte, saltLen)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("generate salt: %w", err)
	}
	hash := argon2.IDKey([]byte(password), salt, argonIterations, argonMemory, argonParallelism, argonKeyLen)
	return fmt.Sprintf("argon2id$%s$%s", base64.RawStdEncoding.EncodeToString(salt), base64.RawStdEncoding.EncodeToString(hash)), nil
}

// VerifyPassword checks a plaintext password against an Argon2id encoded hash in constant time.
func VerifyPassword(password, encoded string) bool {
	parts := strings.Split(encoded, "$")
	if len(parts) != 3 || parts[0] != "argon2id" {
		return false
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[1])
	if err != nil {
		return false
	}
	expected, err := base64.RawStdEncoding.DecodeString(parts[2])
	if err != nil {
		return false
	}
	actual := argon2.IDKey([]byte(password), salt, argonIterations, argonMemory, argonParallelism, uint32(len(expected)))
	return subtle.ConstantTimeCompare(expected, actual) == 1
}

// GenerateSessionToken returns a cryptographically random URL-safe opaque token.
func GenerateSessionToken() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(buf), nil
}

// HashToken returns the hex-encoded SHA-256 digest of a raw token for DB storage.
func HashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

// RoleAllows checks whether a company member role satisfies a required permission level.
func RoleAllows(memberRole, required string) bool {
	rank := map[string]int{
		"viewer":         1,
		"hiring_manager": 2,
		"recruiter":      3,
		"owner":          4,
	}
	return rank[memberRole] > 0 && rank[memberRole] >= rank[required]
}

// RateLimiter provides a memory-bounded fixed-window limiter for single-node deployments.
type RateLimiter struct {
	mu         sync.Mutex
	buckets    map[string]*bucket
	limit      int
	window     time.Duration
	maxBuckets int
	lastSweep  time.Time
}

type bucket struct {
	count   int
	resetAt time.Time
}

func NewRateLimiter(limit int, window time.Duration) *RateLimiter {
	return &RateLimiter{
		buckets:    make(map[string]*bucket),
		limit:      limit,
		window:     window,
		maxBuckets: 10000,
		lastSweep:  time.Now(),
	}
}

func (r *RateLimiter) sweepLocked(now time.Time) {
	for k, b := range r.buckets {
		if now.After(b.resetAt) {
			delete(r.buckets, k)
		}
	}
	r.lastSweep = now
}

func (r *RateLimiter) Allow(key string) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now()
	// Periodically evict expired buckets so memory stays strictly bounded under churn.
	if now.Sub(r.lastSweep) >= r.window || len(r.buckets) >= r.maxBuckets {
		r.sweepLocked(now)
	}
	b, ok := r.buckets[key]
	if !ok || now.After(b.resetAt) {
		if !ok && len(r.buckets) >= r.maxBuckets {
			return false
		}
		r.buckets[key] = &bucket{count: 1, resetAt: now.Add(r.window)}
		return true
	}
	if b.count >= r.limit {
		return false
	}
	b.count++
	return true
}
