import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Shared look for link previews: the "paper" stock, ink type, Cormorant.
export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const PAPER = "#f4f0e8";
const INK = "#1a1917";
const MUTED = "#8a857b";
const PLATE = "#e7e1d6";

const fonts = Promise.all([
  readFile(join(process.cwd(), "assets/fonts/CormorantGaramond-Light.ttf")),
  readFile(join(process.cwd(), "assets/fonts/CormorantGaramond-LightItalic.ttf")),
]);

type Card = {
  eyebrow: string;
  title: string;
  /** Italic line under the title. */
  line?: string | null;
  /** Up to four monograms shown as plates along the right. */
  plates?: string[];
};

function fit(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:]+$/, "")}…`;
}

function titleSize(title: string, narrow: boolean) {
  const n = title.length;
  if (n <= 12) return narrow ? 124 : 150;
  if (n <= 22) return narrow ? 96 : 116;
  if (n <= 36) return narrow ? 74 : 88;
  return narrow ? 60 : 70;
}

export async function ogCard({ eyebrow, title, line, plates = [] }: Card) {
  const [light, italic] = await fonts;
  const narrow = plates.length > 0;
  const t = fit(title, 60);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: PAPER,
          color: INK,
          fontFamily: "Cormorant",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <div style={{ fontSize: 22, letterSpacing: 9, textTransform: "uppercase", color: MUTED }}>{fit(eyebrow, 48)}</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: titleSize(t, narrow), lineHeight: 1, letterSpacing: -1 }}>{t}</div>
            {line && (
              <div style={{ marginTop: 28, fontSize: 38, fontStyle: "italic", color: MUTED, lineHeight: 1.2 }}>
                {fit(line, narrow ? 70 : 100)}
              </div>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", borderTop: `1px solid ${PLATE}`, paddingTop: 24 }}>
            <div style={{ fontSize: 28, letterSpacing: 12, textTransform: "uppercase" }}>Rack Archive</div>
          </div>
        </div>
        {narrow && (
          <div style={{ display: "flex", flexWrap: "wrap", width: 360, marginLeft: 56, gap: 8, alignContent: "center" }}>
            {plates.slice(0, 4).map((p, i) => (
              <div
                key={i}
                style={{
                  width: plates.length === 1 ? 360 : 176,
                  height: plates.length === 1 ? 480 : 236,
                  background: PLATE,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontStyle: "italic",
                  fontSize: plates.length === 1 ? 160 : 84,
                  color: "#bdb5a6",
                }}
              >
                {p}
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Cormorant", data: light, style: "normal", weight: 300 },
        { name: "Cormorant", data: italic, style: "italic", weight: 300 },
      ],
    },
  );
}
