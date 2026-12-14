import { ImageResponse } from "next/og";

// HatBodol — default Open Graph / social preview card. Used by link
// previews on WhatsApp, Facebook and search results. Static text
// only: no database, so it never blocks a build.

export const alt = "HatBodol (হাতবদল) — used books marketplace in Bangladesh";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
          background: "#FAF7F0",
          color: "#1F5A44",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 96, fontWeight: 700 }}>হাতবদল</div>
        <div style={{ fontSize: 56, fontWeight: 700, marginTop: 8 }}>HatBodol</div>
        <div style={{ fontSize: 34, marginTop: 40, color: "#3A3A3A" }}>
          Buy and sell used books across Bangladesh. No commission.
        </div>
      </div>
    ),
    { ...size },
  );
}
