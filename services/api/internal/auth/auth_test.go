package auth

import (
	"testing"
	"time"
)

func TestPasswordHashingAndVerify(t *testing.T) {
	hash, err := HashPassword("strong-passphrase-123")
	if err != nil {
		t.Fatalf("hash failed: %v", err)
	}
	if !VerifyPassword("strong-passphrase-123", hash) {
		t.Fatal("expected valid password to pass")
	}
	if VerifyPassword("wrong-passphrase", hash) {
		t.Fatal("expected invalid password to fail")
	}
}

func TestRoleAllows(t *testing.T) {
	if !RoleAllows("owner", "recruiter") {
		t.Fatal("owner should satisfy recruiter")
	}
	if !RoleAllows("recruiter", "hiring_manager") {
		t.Fatal("recruiter should satisfy hiring_manager")
	}
	if RoleAllows("viewer", "recruiter") {
		t.Fatal("viewer must not satisfy recruiter")
	}
}

func TestRateLimiter(t *testing.T) {
	rl := NewRateLimiter(2, time.Minute)
	if !rl.Allow("ip1") || !rl.Allow("ip1") {
		t.Fatal("first two requests should pass")
	}
	if rl.Allow("ip1") {
		t.Fatal("third request should be rate limited")
	}
	if !rl.Allow("ip2") {
		t.Fatal("different key should be allowed")
	}
}

func TestRateLimiterEvictsExpiredBuckets(t *testing.T) {
	rl := NewRateLimiter(1, 5*time.Millisecond)
	rl.maxBuckets = 2
	if !rl.Allow("a") || !rl.Allow("b") {
		t.Fatal("expected first two keys allowed")
	}
	if rl.Allow("c") {
		t.Fatal("expected third key rejected while buckets full")
	}
	time.Sleep(10 * time.Millisecond)
	if !rl.Allow("c") {
		t.Fatal("expected expired buckets to be evicted so new key succeeds")
	}
}
