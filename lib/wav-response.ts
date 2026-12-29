// Sends a voice file to the browser. iPhones ask for a sound in small parts ("range"), so parts work too.
export function wavResponse(request: Request, data: Buffer, cacheControl: string): Response {
  const headers = { "Content-Type": "audio/wav", "Accept-Ranges": "bytes", "Cache-Control": cacheControl };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Length": String(data.length) } });
  const start = range[1] ? Number(range[1]) : 0;
  const end = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
  if (start > end || start >= data.length) return new Response(null, { status: 416, headers });
  return new Response(new Uint8Array(data.subarray(start, end + 1)), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}`, "Content-Length": String(end - start + 1) },
  });
}
