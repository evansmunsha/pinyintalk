import Image from "next/image";
import { UserRound } from "lucide-react";
import { getFounderPhoto } from "@/lib/founder-photo";

// The founder's picture on the About page and the first page. Without a photo it shows a simple drawn person.
export async function FounderPhoto() {
  const photo = await getFounderPhoto();
  if (!photo) return <span className="founder-photo founder-photo--demo" aria-hidden="true"><UserRound size={44} /></span>;
  return <Image src={photo} alt="Evans Munsha" width={96} height={96} unoptimized className="founder-photo" />;
}
