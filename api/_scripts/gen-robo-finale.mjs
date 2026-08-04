import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";
const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const K = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice(8).trim();
fal.config({ credentials: K });
const prompt = `A dreamy 16-bit pixel-art night celebration scene, wide: a cute chunky little grey robot with glowing cyan eyes and a heart-light standing in a glowing twilight star-meadow at night, surrounded by happy little glowing friends — a golden smiling star, a firefly, a crescent moon, a fluffy cloud, a teal comet — all celebrating together under a deep blue-purple starry sky with paper lanterns, floating sparkles, confetti and fireflies. Warm, joyful, cohesive cute pixel style. No text, no words, no letters, no UI.`;
const { request_id } = await fal.queue.submit("fal-ai/nano-banana-2", { input: { prompt, num_images: 2, output_format: "png", aspect_ratio: "16:9" } });
let imgs; for (let i=0;i<180;i++){await new Promise(r=>setTimeout(r,1000));const s=await fal.queue.status("fal-ai/nano-banana-2",{requestId:request_id,logs:false});if(s.status==="COMPLETED"){imgs=(await fal.queue.result("fal-ai/nano-banana-2",{requestId:request_id})).data.images;break;}if(s.status==="FAILED")break;}
const OUT="/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad";
for(let i=0;i<(imgs?.length||0);i++){writeFileSync(`${OUT}/finale-party-${i+1}.png`,Buffer.from(await(await fetch(imgs[i].url)).arrayBuffer()));console.log("ok",i+1);}
