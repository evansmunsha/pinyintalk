import { ImageResponse } from "next/og";

// Social share image for / (and every page that inherits the root metadata).
// Next.js serves this automatically at /opengraph-image and adds the
// og:image / twitter:image tags, which were missing before.

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Pinyin Talk — keep the Mandarin you know";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#11161c",
          color: "#f2f5f5",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
        }}
      >
        <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: "-0.04em", display: "flex" }}>
          <span>Pinyin</span>
          <span style={{ color: "#81dfa9", marginLeft: "12px" }}>Talk</span>
        </div>
        <div style={{ marginTop: "28px", fontSize: 40, display: "flex", color: "#81dfa9" }}>
          Bǎ nǐ huì de Zhōngwén jì láo
        </div>
        <div style={{ marginTop: "14px", fontSize: 30, display: "flex", color: "#b7c3c7" }}>
          Keep the Mandarin you know
        </div>
      </div>
    ),
    size
  );
}
