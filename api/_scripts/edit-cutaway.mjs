// One-off: derive building-cutaway.png by EDITING building.png so the upper
// kitchen matches the exterior 100% — only the ground floor becomes an interior
// counter, and the elevator/lift is removed.
import { fal } from "@fal-ai/client";
import fs from "fs";
const env = fs.readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const SRC = new URL("../../client/public/tiny/pizzaworld/building.png", import.meta.url);
const OUT = new URL("../../client/public/tiny/pizzaworld/building-cutaway.png", import.meta.url);

const prompt = `Edit this flat 2D vector cartoon pizza-shop building image. KEEP the UPPER kitchen floor EXACTLY the same — the same brick pizza oven, the same range hood, the same hanging pots and pans and wall shelves and prep counter, the same wood panelling, the same colours — do NOT change the kitchen at all. Keep the roof and the sky and city background the same too. Change ONLY the GROUND floor: replace the exterior storefront (the red-and-white striped awning, the round pizza sign, the arched glass window, the brick shopfront) with an INDOOR ORDER-COUNTER cutaway seen straight on — a long warm honey-wood order counter running across, a curved glass pizza display case sitting on the counter, a small cash register, a framed chalk menu board on the back wall, wooden shelves with tomatoes and herbs, warm string bulb lights, and a warm terracotta-tile floor in FRONT of the counter where a customer will stand. ALSO completely REMOVE the tall metal elevator/lift shaft on the left side — delete it, leave just the wall. Keep the flat 2D vector cartoon game-art style with bold clean outlines and flat colours. Keep the whole building COMPLETELY EMPTY of people — no chef, no customers, no figures. No text, no numbers, no letters.`;

console.log("[edit] uploading building.png ...");
const buf = fs.readFileSync(SRC);
const refUrl = await fal.storage.upload(new Blob([buf], { type: "image/png" }));
console.log("[edit] ref:", refUrl);

const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: "3:4", image_urls: [refUrl] };
const { request_id } = await fal.queue.submit("fal-ai/nano-banana-2/edit", { input });
let url;
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  const st = await fal.queue.status("fal-ai/nano-banana-2/edit", { requestId: request_id, logs: false });
  if (st.status === "COMPLETED") { const res = await fal.queue.result("fal-ai/nano-banana-2/edit", { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
  if (st.status === "FAILED") { console.error("FAILED"); process.exit(1); }
}
if (!url) { console.error("timeout"); process.exit(1); }
fs.writeFileSync(OUT, Buffer.from(await (await fetch(url)).arrayBuffer()));
console.log("[ok] wrote building-cutaway.png from edit");
