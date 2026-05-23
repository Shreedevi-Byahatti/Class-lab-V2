// One-off: generate a hero backdrop via fal.ai nano-banana-pro for the login screen.
// Run with: cd class-lab && pnpm tsx scripts/generate-backdrop.ts
import { fal } from "@fal-ai/client";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) {
  console.error("Set FAL_KEY env var first.");
  process.exit(1);
}
fal.config({ credentials: FAL_KEY });

const PROMPT = `Dreamy abstract illustration of a glowing test tube filled with swirling sparkling liquid,
floating in a soft cosmic dark navy void. Aurora-like ribbons of pastel lavender, mauve, sky blue, and rosewater pink
arc gracefully through the scene. Catppuccin Mocha color palette (mauve #cba6f7, blue #89b4fa, lavender #b4befe, pink #f5c2e7, base #1e1e2e, mantle #181825).
Soft volumetric lighting, subtle particle glow, minimalist editorial style, no text, 16:9 widescreen composition with the subject slightly off-center,
ample dark negative space around it for a UI to overlay. Ethereal, calm, premium feel.`;

const ENDPOINT = process.env.FAL_ENDPOINT ?? "fal-ai/nano-banana-pro";

async function run() {
  console.log(`[gen] submitting to ${ENDPOINT}`);
  const { request_id } = await fal.queue.submit(ENDPOINT, {
    input: {
      prompt: PROMPT,
      num_images: 1,
      output_format: "png",
      aspect_ratio: "16:9",
    },
  });
  console.log(`[gen] request_id: ${request_id} — polling`);

  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const status: any = await fal.queue.status(ENDPOINT, { requestId: request_id, logs: false });
    process.stdout.write(`.`);
    if (status.status === "COMPLETED") {
      console.log("\n[gen] completed, fetching result");
      const result: any = await fal.queue.result(ENDPOINT, { requestId: request_id });
      const url: string =
        result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url;
      if (!url) {
        console.error("[gen] no image url in result:", JSON.stringify(result, null, 2));
        process.exit(1);
      }
      console.log(`[gen] downloading ${url}`);
      const resp = await fetch(url);
      const buf = Buffer.from(await resp.arrayBuffer());
      const out = join(process.cwd(), "client", "public", "login-backdrop.png");
      await writeFile(out, buf);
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

run().catch((e) => {
  console.error("[gen] error:", e);
  process.exit(1);
});
