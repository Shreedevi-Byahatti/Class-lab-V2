// Generate a wide Gen-Z hero backdrop for the home page (above the project list).
// Bolder + more dramatic than the login backdrop. Run with:
//   FAL_KEY="..." pnpm tsx scripts/generate-home-backdrop.ts
import { fal } from "@fal-ai/client";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("Set FAL_KEY env var first."); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const PROMPT = `A wide cinematic Gen-Z hero backdrop image for a teen coding platform homepage.
Floating 3D claymorphic objects scattered across deep navy space: a glowing purple laptop,
a hot pink picture frame, a yellow rocket with flame trail, a teal paint palette, a sparkling
blue book, all puffy plastic Catppuccin style, drifting in zero gravity.
Vibrant electric color rays and energy ribbons swooshing across — hot pink (#FF2D87),
electric mauve (#cba6f7), neon yellow (#FFFC00), sapphire blue (#74c7ec). Sparkles + tiny
stars scattered throughout. Cosmic dark background (#11111b crust / #1e1e2e base) with
soft gradient depth. Bold Gen-Z aesthetic — chunky, playful, ultra-vibrant but the bottom
80% has heavy negative space + dark vignette so a UI can overlay it cleanly.
Cinematic 21:9 wide aspect, ample dark space around the floating objects.
No text, no letters, no logos, no UI chrome. Photorealistic 3D rendering, polished.`;

const ENDPOINT = process.env.FAL_ENDPOINT ?? "fal-ai/nano-banana-pro";

async function run() {
  console.log(`[gen] submitting to ${ENDPOINT}`);
  const { request_id } = await fal.queue.submit(ENDPOINT, {
    input: { prompt: PROMPT, num_images: 1, output_format: "png", aspect_ratio: "21:9" },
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
      const out = join(__dirname, "..", "client", "public", "home-backdrop.png");
      writeFileSync(out, buf);
      console.log(`\n[gen] wrote ${out} (${buf.length} bytes)`);
      return;
    }
    if (status.status === "FAILED") { console.error("\n[gen] FAILED"); process.exit(1); }
  }
  process.exit(1);
}
run().catch((e) => { console.error("[gen]", e); process.exit(1); });
