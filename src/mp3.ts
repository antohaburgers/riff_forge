import { Mp3Encoder } from "@breezystack/lamejs";
// The internal export always uses stereo, 32 kHz, s16le and a canonical 44-byte header.
self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  try {
    const encoder = new Mp3Encoder(2, 32000, 192),
      pieces: Blob[] = [];
    for (let off = 44; off < data.size; off += 4 * 1152 * 24) {
      const samples = new Int16Array(
        await data.slice(off, off + 4 * 1152 * 24).arrayBuffer(),
      );
      const left = new Int16Array(samples.length / 2),
        right = new Int16Array(left.length);
      for (let i = 0; i < left.length; i++) {
        left[i] = samples[2 * i];
        right[i] = samples[2 * i + 1];
      }
      pieces.push(
        new Blob([new Uint8Array(encoder.encodeBuffer(left, right))]),
      );
    }
    pieces.push(new Blob([new Uint8Array(encoder.flush())]));
    self.postMessage(new Blob(pieces, { type: "audio/mpeg" }));
  } catch (error) {
    self.postMessage(String(error));
  }
};
