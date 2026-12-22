import { ogCard, ogContentType, ogSize } from "@/lib/og";

export const alt = "Rack Archive: discover, rate and keep the houses that define your style";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogCard({
    eyebrow: "An archive of houses",
    title: "Discover. Rate. Archive.",
    line: "The houses that define your style, and what the members think of them.",
  });
}
