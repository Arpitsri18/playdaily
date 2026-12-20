import { ImageResponse } from "next/og";
import { SITE } from "./site";

export const OG_SIZE = { width: 1200, height: 630 };

type Kind = "site" | "game" | "tool";
const BG: Record<Kind, string> = {
  site: "linear-gradient(135deg, #6d4aff 0%, #ff4d8d 100%)",
  game: "linear-gradient(135deg, #7c3aed 0%, #ec4899 100%)",
  tool: "linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)",
};
const LABEL: Record<Kind, string> = { site: "Daily games · Quizzes · Free tools", game: "Free daily game", tool: "Free online tool" };

/** Branded 1200x630 preview card. Text only (no emoji) so it renders identically everywhere and offline at build time. */
export function ogImage({ title, subtitle, kind }: { title: string; subtitle?: string; kind: Kind }) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: BG[kind], color: "white" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "rgba(255,255,255,0.22)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 800 }}>P</div>
          <div style={{ fontSize: 36, fontWeight: 700 }}>{SITE.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: title.length > 26 ? 76 : 96, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 34, opacity: 0.92, lineHeight: 1.3, maxWidth: 980 }}>{subtitle}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, opacity: 0.9 }}>
          <div>{LABEL[kind]}</div>
          <div>No sign-up needed</div>
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
