import { submitMistakeReport } from "@/app/actions/mistake-reports";

// The small flag on the two plain pages, the word game and the offline page (public/report-flag.js). The app itself calls the action.
// Every check is in the action: signed in, the length of the words, 10 reports a day, and the same words only once a day.
export async function POST(request: Request) {
  const input: unknown = await request.json().catch(() => null);
  return Response.json(await submitMistakeReport(input));
}
