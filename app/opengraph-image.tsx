import { ImageResponse } from "next/og"

import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site-config"

export const alt = "记了么，把生活一件件记下来"
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = "image/png"

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        background: "#f7f1e5",
        color: "#19352f",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        justifyContent: "space-between",
        padding: "72px",
        width: "100%",
      }}
    >
      <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>{SITE_NAME}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 72, fontWeight: 700, letterSpacing: -3 }}>
          把生活，一件件记下来。
        </div>
        <div style={{ color: "#55716a", display: "flex", fontSize: 28 }}>{SITE_DESCRIPTION}</div>
      </div>
    </div>,
    size
  )
}
