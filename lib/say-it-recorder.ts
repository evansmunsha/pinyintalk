import { blobToWav } from "@/lib/toWav";

// The recording for "Check with Mei". It lives only in the memory of this page: nothing is sent before the tap, and nothing is saved.

// A phone gives its microphone to one listener at a time. When the page records too, the live words of the phone stop coming.
// So the page records only on a computer. There both work together.
export function canRecordWhileListening(): boolean {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return false;
  // An iPad says that it is a Mac, but a Mac has no touch screen.
  return !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.userAgent));
}

const HEADER = 44;

// Puts the parts from before and after a pause behind each other in one file.
async function joinWavs(parts: Blob[]): Promise<Blob> {
  const files = await Promise.all(parts.map((part) => part.arrayBuffer()));
  const sound = files.map((file) => new Uint8Array(file, HEADER));
  const size = sound.reduce((sum, part) => sum + part.length, 0);
  const whole = new Uint8Array(HEADER + size);
  whole.set(new Uint8Array(files[0], 0, HEADER));
  const view = new DataView(whole.buffer);
  view.setUint32(4, 36 + size, true);
  view.setUint32(40, size, true);
  let place = HEADER;
  for (const part of sound) {
    whole.set(part, place);
    place += part.length;
  }
  return new Blob([whole], { type: "audio/wav" });
}

export function makeSayRecorder() {
  let parts: Promise<Blob | null>[] = [];
  let milliseconds = 0;
  let current: { recorder: MediaRecorder; microphone: MediaStream; since: number } | null = null;
  // Goes up with every start and stop, so a microphone that opens too late is closed at once.
  let turn = 0;

  function close() {
    turn += 1;
    if (!current) return;
    const { recorder, microphone, since } = current;
    current = null;
    milliseconds += Date.now() - since;
    if (recorder.state !== "inactive") recorder.stop();
    microphone.getTracks().forEach((track) => track.stop());
  }

  return {
    async open() {
      if (!canRecordWhileListening()) return;
      close();
      const mine = turn;
      try {
        const microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (mine !== turn) return microphone.getTracks().forEach((track) => track.stop());
        const recorder = new MediaRecorder(microphone);
        const chunks: Blob[] = [];
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
        parts.push(new Promise((resolve) => { recorder.onstop = () => resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType }) : null); }));
        recorder.start();
        current = { recorder, microphone, since: Date.now() };
      } catch {
        // No recording: then the button "Check with Mei" is not shown. The live words still work.
      }
    },
    close,
    /** Forgets the recording. */
    clear() {
      close();
      parts = [];
      milliseconds = 0;
    },
    seconds: () => (parts.length ? milliseconds / 1000 : 0),
    /** The whole sentence as one file, or null when there is nothing. */
    async file(): Promise<Blob | null> {
      const blobs = (await Promise.all(parts)).filter((blob): blob is Blob => blob !== null);
      return blobs.length ? joinWavs(await Promise.all(blobs.map(blobToWav))) : null;
    },
  };
}
