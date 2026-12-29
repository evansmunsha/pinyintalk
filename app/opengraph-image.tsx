import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

// The picture people see when a link to the app is shared: the app icon with the name next to it.
// It is made at /opengraph-image. Pages point to it with SHARE_IMAGE in lib/site.ts.

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Pinyin Talk — keep the Mandarin you know";

export default async function OpenGraphImage() {
  // The big icon picture, made from icon-b-pin.svg. It is put inside the image, so nothing is downloaded.
  const icon = await readFile(path.join(process.cwd(), "public", "icons", "icon-512.png"), "base64");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", padding: "80px", background: "#11161c", color: "#f2f5f5" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- this is drawn into a picture, not shown on a page */}
        <img src={`data:image/png;base64,${icon}`} alt="" width={300} height={300} />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: "56px" }}>
          <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: "-0.04em", display: "flex" }}>
            <span>Pinyin</span>
            <span style={{ color: "#81dfa9", marginLeft: "20px" }}>Talk</span>
          </div>
          <div style={{ marginTop: "24px", fontSize: 38, display: "flex", color: "#81dfa9" }}>Bǎ nǐ huì de Zhōngwén jì láo</div>
          <div style={{ marginTop: "12px", fontSize: 30, display: "flex", color: "#b7c3c7" }}>Keep the Mandarin you know</div>
        </div>
      </div>
    ),
    size,
  );
}
