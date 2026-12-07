import { readFile, writeFile } from "node:fs/promises";
import { constants, gunzipSync, zstdCompressSync } from "node:zlib";

const gzip = await readFile("dist/models/roadster-inspection.glb.gz");
const glb = gunzipSync(gzip);
const zstd = zstdCompressSync(glb, {
  params: { [constants.ZSTD_c_compressionLevel]: 19 },
});
await writeFile("dist/models/roadster-inspection.glb.zst", zstd);
console.log(`Roadster inspection: ${gzip.length} bytes gzip, ${zstd.length} bytes Zstandard.`);
