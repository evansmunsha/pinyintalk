// Every page of the community, the groups too, is one calm column in the middle of the screen. On a phone nothing changes.
// The width is --reading-width at the top of app/globals.css.
export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return <div className="narrow-page">{children}</div>;
}
