import { useState, type ImgHTMLAttributes } from "react";
const slugs = new Set(["grifinoria", "lufa-lufa", "corvinal", "sonserina"]);
export function HouseCrest({
  slug,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { slug: string }) {
  return <Crest key={slug} slug={slug} {...props} />;
}
function Crest({
  slug,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { slug: string }) {
  const [fallback, setFallback] = useState(false);
  const safe = slugs.has(slug);
  return (
    <img
      {...props}
      src={safe ? `/houses/${slug}.${fallback ? "png" : "webp"}` : "/logo.png"}
      onError={() => {
        if (!fallback) setFallback(true);
      }}
    />
  );
}
