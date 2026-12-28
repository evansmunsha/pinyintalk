import { unstable_rethrow } from "next/navigation";

// Wrap a server action call with this. If the internet fails, the form gets a clear
// error to show, instead of silence. The typed words stay in the form.
export async function orNetworkError<T extends { ok: boolean }>(call: Promise<T>): Promise<T | { ok: false; error: string }> {
  try {
    return await call;
  } catch (error) {
    // Moving to another page (for example after signing out) is not a failure.
    unstable_rethrow(error);
    console.error("[action] request failed:", error);
    return { ok: false, error: "Network problem. Please try again." };
  }
}
