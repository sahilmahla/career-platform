package billing

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"testing"
)

func TestRegionForCountry(t *testing.T) {
	cases := map[string]string{
		"US": "US",
		"GB": "UK",
		"DE": "EU",
		"FR": "EU",
		"CA": "CA",
		"AU": "AU",
		"IN": "IN",
		"BR": "ROW",
	}
	for cc, want := range cases {
		if got := RegionForCountry(cc); got != want {
			t.Errorf("RegionForCountry(%q) = %q, want %q", cc, got, want)
		}
	}
}

func TestVerifyHMACSignature(t *testing.T) {
	secret := "whsec_test_secret"
	payload := []byte(`{"event_type":"transaction.completed"}`)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(payload)
	validSig := hex.EncodeToString(mac.Sum(nil))

	if !VerifyHMACSignature(secret, payload, validSig) {
		t.Fatal("expected valid signature to verify")
	}
	if VerifyHMACSignature(secret, payload, "deadbeef") {
		t.Fatal("expected invalid signature to fail")
	}
}
