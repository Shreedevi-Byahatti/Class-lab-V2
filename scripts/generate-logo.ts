// Generate the ClassLab brand glyph + wordmark via fal.ai nano-banana-pro.
// Run from /Users/paul/Documents/webinar/class-lab with:
//   FAL_KEY="..." pnpm tsx scripts/generate-logo.ts
import { fal } from "@fal-ai/client";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("Set FAL_KEY env var first."); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const PROMPT = `A chunky 3D claymorphic brand logo glyph for a teen coding platform called "ClassLab".
The glyph is a single playful test tube character — rounded plastic body, bubbling glowing
purple-pink liquid inside, two small sparkle pop-outs at the top opening, a cute happy face
on the tube (two dot eyes + tiny smile). Catppuccin Mocha palette (mauve #cba6f7, pink #f5c2e7,
lavender #b4befe, peach #fab387, yellow #f9e2af). Soft glossy plastic finish, volumetric
lighting from top-left, soft drop shadow, vibrant Gen-Z sticker aesthetic, isolated on a
flat dark navy background (#1e1e2e Catppuccin base). The logo is centered, takes ~70% of
the frame, with breathing room around it. No text, no letters, no words. Square 1024x1024.`;

const ENDPOINT = process.env.FAL_ENDPOINT ?? "fal-ai/nano-banana-pro";

async function run() {
  console.log(`[gen] submitting to ${ENDPOINT}`);
  const { request_id } = await fal.queue.submit(ENDPOINT, {
    input: { prompt: PROMPT, num_images: 1, output_format: "png", aspect_ratio: "1:1" },
  });
  console.log(`[gen] request_id: ${request_id}`);
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const status: any = await fal.queue.status(ENDPOINT, { requestId: request_id, logs: false });
    process.stdout.write(".");
    if (status.status === "COMPLETED") {
      const result: any = await fal.queue.result(ENDPOINT, { requestId: request_id });
      const url: string = result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url;
      if (!url) { console.error("\n[gen] no url"); process.exit(1); }
      const resp = await fetch(url);
      const buf = Buffer.from(await resp.arrayBuffer());
      const out = join(__dirname, "..", "client", "public", "logo.png");
      writeFileSync(out, buf);
      console.log(`\n[gen] wrote ${out} (${buf.length} bytes)`);
      return;
    }
    if (status.status === "FAILED") { console.error("\n[gen] FAILED"); process.exit(1); }
  }
  process.exit(1);
}
run().catch((e) => { console.error("[gen]", e); process.exit(1); });
