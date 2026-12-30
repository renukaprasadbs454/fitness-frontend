import { ImageResponse } from "next/og";
import { LOGO_LETTERS, LOGO_RUNNER } from "@/lib/logo";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "FitNerve, live 1:1 online fitness coaching";

export default function OpenGraphImage() {
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2151 372"><path fill="#fff" fill-rule="evenodd" d="${LOGO_LETTERS}"/><path fill="#66ee68" d="${LOGO_RUNNER}"/></svg>`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 48, padding: 96, background: "#0e242c", color: "#cfe9e4", fontSize: 44 }}>
        <img src={`data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`} width={860} height={149} alt="" />
        Live 1:1 online fitness coaching
      </div>
    ),
    size
  );
}
