import { Decompress } from "fzstd";

const gzipUrl = "/models/roadster-inspection.glb.gz";
const zstdUrl = "/models/roadster-inspection.glb.zst";
const glbMagic = 0x46546c67;

type ModelDownload = NonNullable<Response["body"]>;

function decodeZstd(download: ModelDownload) {
  let decoder: Decompress;
  return download.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array>({
      start(controller) {
        decoder = new Decompress((chunk) => controller.enqueue(chunk));
      },
      transform(chunk) {
        decoder.push(chunk);
      },
      flush() {
        decoder.push(new Uint8Array(), true);
      },
    }),
  );
}

async function isGlbStream(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const signature = new Uint8Array(4);
  let size = 0;
  try {
    while (size < signature.length) {
      const { done, value } = await reader.read();
      if (done) return false;
      const bytes = value.subarray(0, signature.length - size);
      signature.set(bytes, size);
      size += bytes.length;
    }
    return new DataView(signature.buffer).getUint32(0, true) === glbMagic;
  } finally {
    // A tee branch's cancellation settles after the download branch closes.
    void reader.cancel().catch(() => undefined);
  }
}

async function fetchModel(
  url: string,
  signal: AbortSignal,
  decode: (download: ModelDownload) => ReadableStream<Uint8Array>,
) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error("The design could not load.");

  const [probe, download] = response.body.tee();
  let bytes: ArrayBuffer;
  try {
    // Some static hosts deliver the decoded GLB directly.
    const model = (await isGlbStream(probe)) ? download : decode(download);
    bytes = await new Response(model).arrayBuffer();
  } catch (error) {
    if (!download.locked) await download.cancel().catch(() => undefined);
    throw error;
  }
  signal.throwIfAborted();
  const header = new DataView(bytes);
  if (
    bytes.byteLength < 12 ||
    header.getUint32(0, true) !== glbMagic ||
    header.getUint32(4, true) !== 2 ||
    header.getUint32(8, true) !== bytes.byteLength
  ) {
    throw new Error("The design file is incomplete.");
  }
  return bytes;
}

export async function loadRoadsterModel(signal: AbortSignal, preferZstd: boolean) {
  signal.throwIfAborted();
  if (preferZstd) {
    try {
      return await fetchModel(zstdUrl, signal, decodeZstd);
    } catch {
      signal.throwIfAborted();
    }
  }
  return fetchModel(gzipUrl, signal, (download) => download.pipeThrough(new DecompressionStream("gzip")));
}
