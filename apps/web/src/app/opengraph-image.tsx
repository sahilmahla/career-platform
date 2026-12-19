import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1220",
          backgroundImage:
            "radial-gradient(circle at 85% 20%, rgba(13, 148, 136, 0.35), transparent 45%), radial-gradient(circle at 15% 85%, rgba(15, 118, 110, 0.25), transparent 40%)",
          color: "#ffffff",
          padding: "72px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "28px",
            fontWeight: 700,
            color: "#5eead4",
          }}
        >
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              backgroundColor: "#0d9488",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ffffff",
              fontSize: "24px",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          {brand.name}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            Evidence-First Job Fit &amp; Honest ATS Tailoring
          </div>
          <div style={{ fontSize: "28px", color: "#cbd5e1", lineHeight: 1.35 }}>
            Upload PDF or DOCX resumes · Transparent scores · Zero invented metrics · Interview prep &amp; roadmaps
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px", fontSize: "20px", color: "#94a3b8" }}>
          <span>PDF &amp; DOCX Ready</span>
          <span>·</span>
          <span>ATS-Safe Exports</span>
          <span>·</span>
          <span>Free Match Checker</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
