import { OG_SIZE, ogImage } from "@/lib/og";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name}: daily games, quizzes and free online tools`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ kind: "site", title: "Play a daily challenge", subtitle: "Quick quizzes, brain games and handy tools. Free and fast." });
}
