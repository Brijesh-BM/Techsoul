import { ImageResponse } from "next/og";

/** The link preview shown when Techsoul is shared on social networks and messaging apps. */
export const alt = "Techsoul — where hard technical problems get solved";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff", color: "#111111", position: "relative", fontFamily: "sans-serif" }}>
        {/* hairline frame */}
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 40, width: 1, background: "#e5e5e5" }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, right: 40, width: 1, background: "#e5e5e5" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 96, height: 1, background: "#e5e5e5" }} />
        {/* orbit */}
        <div style={{ position: "absolute", right: -60, top: 120, width: 460, height: 460, borderRadius: 9999, border: "1px solid #d4d4d4", display: "flex" }} />
        <div style={{ position: "absolute", right: 40, top: 220, width: 260, height: 260, borderRadius: 9999, border: "1px dashed #d4d4d4", display: "flex" }} />
        <div style={{ position: "absolute", right: 145, top: 325, width: 50, height: 50, borderRadius: 9999, background: "radial-gradient(circle at 35% 30%, #c9f3d3, #527d5b 60%, #1d3324)", display: "flex" }} />
        <div style={{ position: "absolute", right: 112, top: 150, width: 12, height: 12, borderRadius: 9999, background: "#527d5b", display: "flex" }} />

        {/* header */}
        <div style={{ position: "absolute", top: 30, left: 80, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 36, height: 36, background: "#111111", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 14, height: 14, borderRadius: 9999, background: "#7fbf8c", display: "flex" }} />
          </div>
          <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: -1 }}>Techsoul</div>
        </div>

        {/* body */}
        <div style={{ position: "absolute", left: 80, top: 170, display: "flex", flexDirection: "column", gap: 28, width: 760 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: "monospace", fontSize: 20, letterSpacing: 2 }}>
            <div style={{ width: 10, height: 10, borderRadius: 9999, background: "#527d5b", display: "flex" }} />
            [TECHNICAL PROBLEM SOLVING]
          </div>
          <div style={{ fontSize: 84, lineHeight: 0.98, fontWeight: 600, letterSpacing: -4, display: "flex" }}>Where hard technical problems get solved.</div>
          <div style={{ fontSize: 26, color: "#5f5f5f", lineHeight: 1.35, display: "flex" }}>
            Clear acceptance criteria. Evidence-backed solutions. Proof of skill.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
