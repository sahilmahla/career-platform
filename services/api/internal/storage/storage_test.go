package storage

import (
	"context"
	"testing"
)

func TestLocalDiskRoundtripAndTraversalGuard(t *testing.T) {
	ctx := context.Background()
	store, err := NewLocalDisk(t.TempDir())
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	if err := store.Put(ctx, "tenants/c1/cv.txt", []byte("resume-body")); err != nil {
		t.Fatalf("put failed: %v", err)
	}
	got, err := store.Get(ctx, "tenants/c1/cv.txt")
	if err != nil || string(got) != "resume-body" {
		t.Fatalf("unexpected get: %q err=%v", got, err)
	}
	if err := store.Delete(ctx, "tenants/c1/cv.txt"); err != nil {
		t.Fatalf("delete failed: %v", err)
	}
	if err := store.Put(ctx, "../escape.txt", []byte("bad")); err == nil {
		t.Fatal("expected traversal attempt to fail")
	}
}
