import { SignInForm } from "@/components/SignInForm";
import { returnPath } from "@/lib/return-path";

// The sign in page. A person who opened a shared link first comes here, and goes back to that page after it.
export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <SignInForm next={returnPath((await searchParams).next)} />;
}
