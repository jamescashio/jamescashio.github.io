import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { brotliCompressSync, brotliDecompressSync, gunzipSync, gzipSync } from "node:zlib";
import { loadRoadsterModel } from "../src/v40/roadster-model.ts";

const originalDigest = "a1266057d40b348d69eab67cd5233191bd4876a2afaad6cb0b759fadbed380e5";
const gzipUrl = "/models/roadster-inspection.glb.gz";
const brotliUrl = "/models/roadster-inspection.glb.br";
const json = Buffer.from('{"asset":{"version":"2.0"}} ');
const fixture = Buffer.alloc(20 + json.length);
fixture.writeUInt32LE(0x46546c67);
fixture.writeUInt32LE(2, 4);
fixture.writeUInt32LE(fixture.length, 8);
fixture.writeUInt32LE(json.length, 12);
fixture.write("JSON", 16);
json.copy(fixture, 20);

test("the shipped Brotli copy is smaller and matches the original Roadster GLB", async () => {
  const [gzip, brotli] = await Promise.all([
    readFile(new URL("../dist/models/roadster-inspection.glb.gz", import.meta.url)),
    readFile(new URL("../dist/models/roadster-inspection.glb.br", import.meta.url)),
  ]);
  assert.ok(brotli.length < gzip.length);
  const glb = gunzipSync(gzip);
  assert.equal(createHash("sha256").update(glb).digest("hex"), originalDigest);
  assert.ok(brotliDecompressSync(brotli).equals(glb));
});

test("the loader decompresses Brotli from a stream and accepts a host's raw GLB response", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response(brotliCompressSync(fixture)));
  assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, true)), fixture);
  assert.equal(request.mock.calls[0].arguments[0], brotliUrl);
  request.mock.mockImplementation(async () => {
    return new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(Uint8Array.from(fixture.subarray(0, 2)));
          controller.enqueue(Uint8Array.from(fixture.subarray(2)));
          controller.close();
        },
      }),
    );
  });
  assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, true)), fixture);
});

test("missing Brotli and clients using gzip keep the 3D view available", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async (url) =>
    url === brotliUrl ? new Response(null, { status: 404 }) : new Response(gzipSync(fixture)),
  );
  assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, true)), fixture);
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [brotliUrl, gzipUrl],
  );
  request.mock.resetCalls();
  assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, false)), fixture);
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [gzipUrl],
  );
});

test("aborting the Brotli request closes the inspection without starting a gzip request", async (t) => {
  const controller = new AbortController();
  const request = t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    throw controller.signal.reason;
  });
  await assert.rejects(loadRoadsterModel(controller.signal, true), { name: "AbortError" });
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [brotliUrl],
  );
});
