import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { gunzipSync, gzipSync, zstdCompressSync } from "node:zlib";
import { loadRoadsterModel } from "../src/v40/roadster-model.ts";

const originalDigest = "a1266057d40b348d69eab67cd5233191bd4876a2afaad6cb0b759fadbed380e5";
const gzipUrl = "/models/roadster-inspection.glb.gz";
const zstdUrl = "/models/roadster-inspection.glb.zst";
const json = Buffer.from('{"asset":{"version":"2.0"}} ');
const fixture = Buffer.alloc(20 + json.length);
fixture.writeUInt32LE(0x46546c67);
fixture.writeUInt32LE(2, 4);
fixture.writeUInt32LE(fixture.length, 8);
fixture.writeUInt32LE(json.length, 12);
fixture.write("JSON", 16);
json.copy(fixture, 20);

test("the shipped Zstandard copy is smaller and matches the original Roadster GLB", async (t) => {
  const [gzip, zstd] = await Promise.all([
    readFile(new URL("../dist/models/roadster-inspection.glb.gz", import.meta.url)),
    readFile(new URL("../dist/models/roadster-inspection.glb.zst", import.meta.url)),
  ]);
  assert.ok(zstd.length < gzip.length);
  const glb = gunzipSync(gzip);
  assert.equal(createHash("sha256").update(glb).digest("hex"), originalDigest);
  const request = t.mock.method(globalThis, "fetch", async () => new Response(zstd));
  const model = await loadRoadsterModel(new AbortController().signal, true);
  assert.deepEqual(Buffer.from(model), glb);
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [zstdUrl],
  );
});

test("the loader handles fragmented Zstandard and raw GLB responses", async (t) => {
  for (const source of [zstdCompressSync(fixture), fixture]) {
    const response = new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(Uint8Array.from(source.subarray(0, 2)));
          controller.enqueue(Uint8Array.from(source.subarray(2)));
          controller.close();
        },
      }),
    );
    const request = t.mock.method(globalThis, "fetch", async () => response);
    assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, true)), fixture);
    assert.equal(request.mock.calls.length, 1);
    assert.equal(request.mock.calls[0].arguments[0], zstdUrl);
    request.mock.restore();
  }
});

test("missing Zstandard files and development builds use gzip", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async (url) =>
    url === zstdUrl ? new Response(null, { status: 404 }) : new Response(gzipSync(fixture)),
  );
  assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, true)), fixture);
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [zstdUrl, gzipUrl],
  );
  request.mock.resetCalls();
  assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, false)), fixture);
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [gzipUrl],
  );
});

test("corrupt Zstandard data falls back to gzip", async (t) => {
  const truncated = zstdCompressSync(fixture).subarray(0, 8);
  const request = t.mock.method(
    globalThis,
    "fetch",
    async (url) => new Response(url === zstdUrl ? truncated : gzipSync(fixture)),
  );
  assert.deepEqual(Buffer.from(await loadRoadsterModel(new AbortController().signal, true)), fixture);
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [zstdUrl, gzipUrl],
  );
});

test("aborting the Zstandard request closes the inspection without starting a gzip request", async (t) => {
  const controller = new AbortController();
  const request = t.mock.method(globalThis, "fetch", async () => {
    controller.abort();
    throw controller.signal.reason;
  });
  await assert.rejects(loadRoadsterModel(controller.signal, true), { name: "AbortError" });
  assert.deepEqual(
    request.mock.calls.map((call) => call.arguments[0]),
    [zstdUrl],
  );
});
