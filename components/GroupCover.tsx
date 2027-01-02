import Image from "next/image";
import type { Cover } from "@/lib/group-cover";

// The picture of a group. "banner" is the wide one at the top of the group page, "piece" the small square beside a name.
// Without a picture it is a calm block with the first letter of the name. The styles are under "Groups" in app/globals.css.
export function GroupCover({ name, cover, shape }: { name: string; cover: Cover | null; shape: "banner" | "piece" }) {
  return (
    <span className={`group-cover group-cover--${shape}`} aria-hidden={cover && shape === "banner" ? undefined : true}>
      {cover
        // Beside the name the picture says nothing new, so a screen reader only reads the name.
        ? <Image src={cover.url} alt={shape === "banner" ? cover.alt || name : ""} width={1200} height={400} unoptimized loading={shape === "banner" ? "eager" : "lazy"} />
        : [...name.trim()][0]?.toUpperCase() ?? "?"}
    </span>
  );
}
