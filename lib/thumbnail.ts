"use client";

import { THUMB_MAX_BYTES, THUMB_WIDTH } from "@/lib/teaching-video-rules";

// Makes a small JPEG from a moment of a video, or from a picture. It keeps the shape and never cuts anything off.
// Everything happens on the phone. It throws when the phone cannot do it.
export async function makeThumbnail(source: HTMLVideoElement | HTMLImageElement): Promise<string> {
  const [width, height] = source instanceof HTMLVideoElement ? [source.videoWidth, source.videoHeight] : [source.naturalWidth, source.naturalHeight];
  if (!width || !height) throw new Error("no picture");
  const scale = Math.min(1, THUMB_WIDTH / width, (THUMB_WIDTH * 2) / height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("no canvas");
  // A picture with see-through parts gets a white back.
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(source, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.8, 0.65, 0.5, 0.35]) {
    const picture = canvas.toDataURL("image/jpeg", quality);
    // Four letters of the text are three bytes of the picture.
    if (picture.startsWith("data:image/jpeg") && (picture.length - 23) * 0.75 <= THUMB_MAX_BYTES) return picture;
  }
  throw new Error("too big");
}

// The same for a picture file from the phone.
export async function thumbnailFromFile(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    return makeThumbnail(picture);
  } finally {
    URL.revokeObjectURL(url);
  }
}
