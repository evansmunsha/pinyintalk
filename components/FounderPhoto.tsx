import Image from "next/image";
import { FOUNDER_PHOTO } from "@/lib/founder-photo";

// The founder's photo. It draws nothing until a photo is set in lib/founder-photo.ts.
export function FounderPhoto() {
  if (!FOUNDER_PHOTO) return null;
  return <Image src={FOUNDER_PHOTO} alt="Evans Munsha" width={96} height={96} unoptimized className="founder-photo" />;
}
