// Wild mad-scientist lab backdrop for the home page (Gen-Z, vibrant, dark base).
// Run from /Users/paul/Documents/webinar/class-lab with:
//   FAL_KEY="..." pnpm tsx scripts/generate-home-backdrop.ts
import { fal } from "@fal-ai/client";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("Set FAL_KEY env var first."); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const PROMPT = `A wide cinematic Gen-Z hero illustration of a wild mad-scientist coding lab.
Wide cluttered shelf running across the scene, packed with glowing equipment:
bubbling chunky glass beakers and test tubes filled with neon liquids (hot pink #FF2D87,
electric mauve #cba6f7, neon yellow #FFFC00, cyan #74c7ec, lime green #a6e3a1), a small
Bunsen burner with a chunky 3D flame, a vintage CRT monitor showing colorful code on a
purple screen, stacks of floppy disks, retro robots, a magnifying glass, a tiny rocket on
a launchpad, glowing crystals, an old book with sparkling pages, sparkly potions, and rising
puffs of pink and teal smoke. Tiny floating sparkle stars scattered throughout. Thick
hand-drawn cartoon outlines on every object, chunky 3D claymorphic forms, glossy plastic
finish, bold flat color blocks. Strong neon backlighting from the bottle interiors casting
purple-pink glow across the dark navy cluttered counter top.

Cosmic dark background (#11111b crust to #1e1e2e base) with a soft radial vignette so the
entire bottom 50% fades to deep dark navy — heavy dark space for UI overlay. Top half is
where all the chaotic colorful equipment lives; bottom half is mostly negative space.

Mood: chaotic genius, playful Gen-Z energy, bold and cinematic, wild and curious.
No text, no labels, no letters, no logos, no UI chrome.
Cinematic 21:9 wide aspect ratio. Highly polished 3D rendering.`;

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
