import { ImageResponse } from "next/og";
import { markIcon } from "@/lib/mark";

const SIZES = new Set([180, 192, 512]);
const src = `data:image/svg+xml;base64,${Buffer.from(markIcon()).toString("base64")}`;

/** App icon for the install manifest and iOS home screen: the hanger mark, ivory on ink. */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const n = Number((await params).size);
  const size = SIZES.has(n) ? n : 192;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img src={src} width={size} height={size} />,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400, immutable" } },
  );
}
