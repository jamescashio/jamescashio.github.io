import { readFile, writeFile } from "node:fs/promises";
import { brotliCompressSync, constants, gunzipSync } from "node:zlib";

const gzip = await readFile("dist/models/roadster-inspection.glb.gz");
const glb = gunzipSync(gzip);
const brotli = brotliCompressSync(glb, {
  params: {
    [constants.BROTLI_PARAM_QUALITY]: 9,
    [constants.BROTLI_PARAM_SIZE_HINT]: glb.length,
  },
});
await writeFile("dist/models/roadster-inspection.glb.br", brotli);
console.log(`Roadster inspection: ${gzip.length} bytes gzip, ${brotli.length} bytes Brotli.`);
