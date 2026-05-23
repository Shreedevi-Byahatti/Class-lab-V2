// One-off: generate a 3x3 sprite sheet of student mascot avatars via fal.ai
// nano-banana-pro. Each cell becomes a selectable avatar in ClassLab.
// Run from /Users/paul/Documents/webinar/class-lab with:
//   FAL_KEY="..." pnpm tsx scripts/generate-avatars.ts
import { fal } from "@fal-ai/client";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) {
  console.error("Set FAL_KEY env var first.");
  process.exit(1);
}
fal.config({ credentials: FAL_KEY });

const PROMPT = `A 3x3 grid of 9 cute mascot character portraits for a coding platform for grade 9-12 students.
Each cell is a circular bust portrait of a different character, centered, with the same flat dark navy background (Catppuccin Mocha base #1e1e2e).
Characters from top-left to bottom-right:
1. A purple superhero with mauve mask and cape (Catppuccin mauve #cba6f7)
2. A wizard kid with starry pointy hat and glowing wand
3. A friendly round white-and-mauve robot with glowing eyes
4. A ninja with sapphire blue mask and goggles
5. A young astronaut with a translucent helmet, lavender suit
6. A scientist with safety goggles and a glowing test tube
7. A cute cat in a green hoodie holding a laptop
8. A pink dragon hatchling with sparkles
9. A panda with a small golden crown
All characters drawn in the same friendly cartoon Pixar style, soft volumetric lighting,
pastel Catppuccin palette (mauve, lavender, sapphire, green, yellow, peach, pink).
Each character clearly fits inside its circular cell. Subtle 2px gap between cells.
No text, no labels, no numbers. Square 1024x1024 output.`;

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
      if (!url) {
        console.error("\n[gen] no url:", JSON.stringify(result, null, 2));
        process.exit(1);
      }
      console.log(`\n[gen] downloading ${url}`);
      const resp = await fetch(url);
      const buf = Buffer.from(await resp.arrayBuffer());
      // From the script's own dir, walk up to repo root then into client/public/
      const repoRoot = join(__dirname, "..");
      const out = join(repoRoot, "client", "public", "avatars-sprite.png");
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
