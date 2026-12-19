package billing

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"strings"
)

// RegionPricing mirrors pricing_regions rows (amounts in minor currency units).
type RegionPricing struct {
	RegionCode            string `json:"regionCode"`
	Label                 string `json:"label"`
	Currency              string `json:"currency"`
	Symbol                string `json:"symbol"`
	B2CSprint7d           int    `json:"b2cSprint7d"`
	B2CProMonthly         int    `json:"b2cProMonthly"`
	B2CPass90d            int    `json:"b2cPass90d"`
	B2CTeardown           int    `json:"b2cTeardown"`
	B2BDirectJobPost      int    `json:"b2bDirectJobPost"`
	B2BFeaturedBoost      int    `json:"b2bFeaturedBoost"`
	B2BHRGrowthMonthly    int    `json:"b2bHrGrowthMonthly"`
	B2BAgencyScaleMonthly int    `json:"b2bAgencyScaleMonthly"`
}

var defaultRegions = []RegionPricing{
	{RegionCode: "US", Label: "United States", Currency: "USD", Symbol: "$", B2CSprint7d: 900, B2CProMonthly: 1900, B2CPass90d: 3900, B2CTeardown: 5900, B2BDirectJobPost: 9900, B2BFeaturedBoost: 4900, B2BHRGrowthMonthly: 24900, B2BAgencyScaleMonthly: 59900},
	{RegionCode: "UK", Label: "United Kingdom", Currency: "GBP", Symbol: "£", B2CSprint7d: 700, B2CProMonthly: 1500, B2CPass90d: 2900, B2CTeardown: 4900, B2BDirectJobPost: 7900, B2BFeaturedBoost: 3900, B2BHRGrowthMonthly: 19900, B2BAgencyScaleMonthly: 47900},
	{RegionCode: "EU", Label: "European Union", Currency: "EUR", Symbol: "€", B2CSprint7d: 800, B2CProMonthly: 1700, B2CPass90d: 3500, B2CTeardown: 5500, B2BDirectJobPost: 8900, B2BFeaturedBoost: 4500, B2BHRGrowthMonthly: 22900, B2BAgencyScaleMonthly: 54900},
	{RegionCode: "CA", Label: "Canada", Currency: "CAD", Symbol: "C$", B2CSprint7d: 1200, B2CProMonthly: 2500, B2CPass90d: 5200, B2CTeardown: 7900, B2BDirectJobPost: 12900, B2BFeaturedBoost: 6500, B2BHRGrowthMonthly: 32900, B2BAgencyScaleMonthly: 79900},
	{RegionCode: "AU", Label: "Australia", Currency: "AUD", Symbol: "A$", B2CSprint7d: 1400, B2CProMonthly: 2900, B2CPass90d: 5900, B2CTeardown: 8900, B2BDirectJobPost: 14900, B2BFeaturedBoost: 7500, B2BHRGrowthMonthly: 36900, B2BAgencyScaleMonthly: 89900},
	{RegionCode: "IN", Label: "India (PPP)", Currency: "INR", Symbol: "₹", B2CSprint7d: 19900, B2CProMonthly: 49900, B2CPass90d: 99900, B2CTeardown: 149900, B2BDirectJobPost: 249900, B2BFeaturedBoost: 99900, B2BHRGrowthMonthly: 699900, B2BAgencyScaleMonthly: 1799900},
	{RegionCode: "ROW", Label: "Rest of World", Currency: "USD", Symbol: "$", B2CSprint7d: 700, B2CProMonthly: 1400, B2CPass90d: 2900, B2CTeardown: 4900, B2BDirectJobPost: 6900, B2BFeaturedBoost: 3500, B2BHRGrowthMonthly: 17900, B2BAgencyScaleMonthly: 44900},
}

var euCountries = map[string]bool{
	"AT": true, "BE": true, "BG": true, "HR": true, "CY": true, "CZ": true, "DK": true,
	"EE": true, "FI": true, "FR": true, "DE": true, "GR": true, "HU": true, "IE": true,
	"IT": true, "LV": true, "LT": true, "LU": true, "MT": true, "NL": true, "PL": true,
	"PT": true, "RO": true, "SK": true, "SI": true, "ES": true, "SE": true,
}

// AllRegions returns a copy of the regional pricing catalog.
func AllRegions() []RegionPricing {
	out := make([]RegionPricing, len(defaultRegions))
	copy(out, defaultRegions)
	return out
}

// RegionForCountry maps an ISO-3166 alpha-2 country code (e.g. from CF-IPCountry) to a pricing region.
func RegionForCountry(countryCode string) string {
	cc := strings.ToUpper(strings.TrimSpace(countryCode))
	switch cc {
	case "US":
		return "US"
	case "GB", "UK":
		return "UK"
	case "CA":
		return "CA"
	case "AU", "NZ":
		return "AU"
	case "IN":
		return "IN"
	}
	if euCountries[cc] {
		return "EU"
	}
	return "ROW"
}

// LookupRegion returns the pricing entry for a region code, defaulting to US.
func LookupRegion(code string) RegionPricing {
	normalized := strings.ToUpper(strings.TrimSpace(code))
	for _, r := range defaultRegions {
		if r.RegionCode == normalized {
			return r
		}
	}
	return defaultRegions[0]
}

// VerifyHMACSignature verifies webhook payload signatures using HMAC-SHA256 in constant time.
func VerifyHMACSignature(secret string, payload []byte, signatureHex string) bool {
	if secret == "" || signatureHex == "" {
		return false
	}
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(payload)
	expected := hex.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(strings.ToLower(strings.TrimSpace(signatureHex))), []byte(expected))
}
