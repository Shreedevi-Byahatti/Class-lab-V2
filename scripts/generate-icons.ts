// One-off: generate a 3x3 sprite of 9 chunky 3D-sticker category icons via
// fal.ai nano-banana-pro. Each cell becomes a task-category icon used in
// LessonSidebar (and elsewhere). Style ≈ Gen-Z claymorphic puffy stickers.
// Run from /Users/paul/Documents/webinar/class-lab with:
//   FAL_KEY="..." pnpm tsx scripts/generate-icons.ts
import { fal } from "@fal-ai/client";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) {
  console.error("Set FAL_KEY env var first.");
  process.exit(1);
}
fal.config({ credentials: FAL_KEY });

const PROMPT = `A 3x3 grid of 9 chunky 3D claymorphic sticker icons for a teen coding platform.
Each icon is centered inside its cell on a flat dark navy background (#1e1e2e Catppuccin base).
Style: puffy soft-plastic 3D sticker, glossy highlights, soft drop shadow, rounded chunky forms,
vibrant pastel Catppuccin Mocha palette (mauve #cba6f7, pink #f5c2e7, peach #fab387,
teal #94e2d5, blue #89b4fa, lavender #b4befe, yellow #f9e2af, green #a6e3a1, sapphire #74c7ec).
Bold playful Gen-Z aesthetic. Soft volumetric lighting from top-left. Tiny sparkles around some icons.

Icons left-to-right, top-to-bottom:
1. CODE — purple chunky laptop with </> brackets glowing on the screen
2. IMAGE — pink picture frame with a mountain + sun inside
3. VIDEO — peach film clapper board with a play arrow + star sparkle
4. DESIGN — teal artist's paint palette with paintbrush and a paint drop
5. INFO — blue open book with a glowing star coming off the pages
6. SHIP — yellow rocket with flame trails and a tiny star
7. UPLOAD — green folder with a chunky up-arrow popping out
8. CHAT — pink rounded speech bubble with three dots
9. SETTINGS — lavender chunky gear with a sparkle

Each sticker is the same approximate size and clearly fits inside its rounded square cell.
Subtle 4px gap between cells. No text, no labels, no numbers, no UI chrome.
Square 1024x1024 output.`;

const ENDPOINT = process.env.FAL_ENDPOINT ?? "fal-ai/nano-banana-pro";

async function run() {
  console.log(`[gen] submitting to ${ENDPOINT}`);
  const { request_id } = await fal.queue.submit(ENDPOINT, {
    input: {
      prompt: PROMPT,
      num_images: 1,
      output_format: "png",
      aspect_ratio: "1:1",
    },
  });
  console.log(`[gen] request_id: ${request_id} — polling`);
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const status: any = await fal.queue.status(ENDPOINT, { requestId: request_id, logs: false });
    process.stdout.write(".");
    if (status.status === "COMPLETED") {
      const result: any = await fal.queue.result(ENDPOINT, { requestId: request_id });
      const url: string = result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url;
      if (!url) { console.error("\n[gen] no url:", JSON.stringify(result, null, 2)); process.exit(1); }
      console.log(`\n[gen] downloading ${url}`);
      const resp = await fetch(url);
      const buf = Buffer.from(await resp.arrayBuffer());
      const out = join(__dirname, "..", "client", "public", "icons-sprite.png");
      writeFileSync(out, buf);
      console.log(`[gen] wrote ${out} (${buf.length} bytes)`);
      return;
    }
    if (status.status === "FAILED") {
      console.error("\n[gen] FAILED:", JSON.stringify(status, null, 2));
      process.exit(1);
    }
  }
  console.error("\n[gen] timed out");
  process.exit(1);
}

run().catch((e) => { console.error("\n[gen] error:", e); process.exit(1); });
