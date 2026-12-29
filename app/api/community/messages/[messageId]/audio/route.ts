import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { readAudio } from "@/lib/storage";
import { hasBlockBetweenUsers } from "@/lib/community-access";

const paramsSchema = z.object({ messageId: z.string().min(1) });

export async function GET(request: Request, { params }: { params: Promise<{ messageId: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const message = await prisma.directMessage.findFirst({
    where: {
      id: parsed.data.messageId,
      OR: [{ senderId: userId }, { recipientId: userId }],
    },
    select: { voiceNoteUrl: true, senderId: true, recipientId: true },
  });
  if (!message?.voiceNoteUrl) return NextResponse.json({ error: "Not found." }, { status: 404 });
  // After a block the other person cannot play it any more. The sender still can, for example on the page "My data".
  const own = message.senderId === userId;
  if (!own && await hasBlockBetweenUsers(message.senderId, message.recipientId)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const acceptedInvite = own || await prisma.directMessageInvitation.findFirst({
    where: {
      status: "accepted",
      OR: [
        { senderId: message.senderId, recipientId: message.recipientId },
        { senderId: message.recipientId, recipientId: message.senderId },
      ],
    },
    select: { id: true },
  });
  if (!acceptedInvite) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const data = await readAudio(message.voiceNoteUrl);
  if (!data) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const headers = { "Content-Type": "audio/wav", "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=3600" };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start > end || start >= data.length) return new Response(null, { status: 416, headers });
    return new Response(new Uint8Array(data.subarray(start, end + 1)), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}`, "Content-Length": String(end - start + 1) },
    });
  }

  return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });
}
