# Roadster inspection asset

This homepage inspection uses the original independent Roadster CAD reconstruction already published in Roadster Studio. It is an illustrative design study, not a validated vehicle or flight capability.

Source: Roadster Studio revision 42 presentation, native geometry revision 35, published Studio version 38. Original asset name: `roadster-a1266057d40b.glb`.

Original SHA256: `a1266057d40b348d69eab67cd5233191bd4876a2afaad6cb0b759fadbed380e5`.

The build produces a lossless Zstandard copy next to the existing gzip file. Zstandard reduces the transfer from 6.92 MB to approximately 3.43 MB. Both formats decode to the original 17,575,480-byte GLB with its 699 named meshes and native vertices. The release tests check the source SHA256 and compare the two decoded files byte for byte.

The viewer streams the smaller model through the bundled fzstd decoder and uses gzip if the request or decoding fails. The decoder loads with the on-demand viewer. The full Studio remains the destination for its richer materials, animations and design notes.

The homepage renderer uses the original named part families to assign lightweight pearl, bronze, rubber and metal materials. Static parts sharing a material are merged in memory to reduce draw calls. Three explicit views and direct controls replace the full Studio's larger control surface. Rendering is requested only for input, resize or a finite camera transition; hidden and offscreen views suspend that work. Loading is explicitly requested by the visitor. Failure or unsupported decompression leaves the poster and Studio link available.

Attribution retained in the source GLB: "Independent reconstruction. Tesla references acknowledged in RESEARCH.md." Source generator: "House Cashio Roadster Studio. Native build123d CAD tessellation." This is Doug's independent study, not an official Tesla product visualization.
