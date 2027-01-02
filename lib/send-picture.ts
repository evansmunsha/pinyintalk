// Sends a picture and the words that belong to it to one of the picture addresses of the app. Used in the browser.
export async function sendPicture(address: string, file: File, words: Record<string, string>): Promise<{ ok: true } | { ok: false; error: string }> {
  const form = new FormData();
  form.set("file", file);
  Object.entries(words).forEach(([name, value]) => form.set(name, value));
  try {
    const response = await fetch(address, { method: "POST", body: form });
    if (response.ok) return { ok: true };
    const answer = (await response.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: answer.error ?? "Upload failed. Please try again." };
  } catch {
    return { ok: false, error: "Network problem. Please try again." };
  }
}
