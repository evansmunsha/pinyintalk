import { WelcomeVideoButton } from "@/components/WelcomeVideo";
import { landingVideo } from "@/lib/welcome-videos";

// "Watch why I built this" on the first page. When the admin shows no video there, nothing is drawn.
export async function LandingVideo() {
  const video = await landingVideo();
  return video && <WelcomeVideoButton video={video} />;
}
