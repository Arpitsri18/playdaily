import { ITEMS } from "@/content/registry";
import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Preview image";

export function generateStaticParams() {
  return ITEMS.filter((i) => i.kind === "tool").map((i) => ({ slug: i.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = ITEMS.find((i) => i.kind === "tool" && i.slug === slug);
  return ogImage({ kind: "tool", title: item?.title ?? "PlayDaily", subtitle: item?.description });
}
