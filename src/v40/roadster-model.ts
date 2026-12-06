const gzipUrl = "/models/roadster-inspection.glb.gz";
const brotliUrl = "/models/roadster-inspection.glb.br";
const glbMagic = 0x46546c67;

function nativeBrotli() {
  try {
    return new DecompressionStream("brotli" as CompressionFormat);
  } catch {
    return undefined;
  }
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

async function fetchModel(url: string, signal: AbortSignal, decoder: () => DecompressionStream) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error("The design could not load.");

  const [probe, download] = response.body.tee();
  let bytes: ArrayBuffer;
  try {
    // Some static hosts deliver the decoded GLB directly.
    const model = (await isGlbStream(probe)) ? download : download.pipeThrough(decoder());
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

export async function loadRoadsterModel(signal: AbortSignal, preferBrotli: boolean) {
  signal.throwIfAborted();
  const brotli = preferBrotli ? nativeBrotli() : undefined;
  if (brotli) {
    try {
      return await fetchModel(brotliUrl, signal, () => brotli);
    } catch {
      signal.throwIfAborted();
    }
  }
  return fetchModel(gzipUrl, signal, () => new DecompressionStream("gzip"));
}
