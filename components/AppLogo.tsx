import Image from "next/image";
import Link from "next/link";

// The app icon and name at the top of pages people see before they sign in. A tap goes to the first page.
// The picture is the SVG itself, so it stays sharp at every size.
export function AppLogo() {
  return (
    <Link className="brand" href="/">
      <Image src="/icons/icon-b-pin.svg" alt="" width={32} height={32} unoptimized style={{ display: "inline-block", marginRight: "8px", verticalAlign: "middle" }} />
      Pinyin<span>Talk</span>
    </Link>
  );
}
