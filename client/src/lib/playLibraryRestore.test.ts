/**
 * playLibraryRestore — which stored picture each saved id gets back after a
 * reload. Pure, runs under `node --import tsx --test`. Excluded from the client
 * tsconfig like the other *.test.ts files.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { libraryStamp, restoreLibraryAssets, type LibraryListing } from "./playLibraryRestore";

const SID = "2457485a-90fa-4bed-93b1-40b6007f86db";
const file = (stamp: number, filename: string): LibraryListing => ({
  id: `play-${SID}-${stamp}`,
  stamp,
  public_url: `https://x/${stamp}-${filename}`,
  filename,
  kind: "image",
  mime_type: "image/png",
  created_at: new Date(stamp).toISOString(),
});

test("stamp parses only library ids", () => {
  assert.equal(libraryStamp(`play-${SID}-1790345414977`), 1790345414977);
  assert.equal(libraryStamp(`play-out-${SID}-hero-comic-studio-panel1.png`), null);
  assert.equal(libraryStamp("6f1c2b8e-0000-4000-8000-000000000000"), null);
  assert.equal(libraryStamp(`play-${SID}-12`), null); // not a timestamp
});

test("exact ids (new server) restore their own file", () => {
  const lib = [file(1790345414977, "hero.png"), file(1790345460000, "strip.png")];
  const r = restoreLibraryAssets([`play-${SID}-1790345414977`, `play-${SID}-1790345460000`], lib);
  assert.equal(r.get(`play-${SID}-1790345414977`)?.filename, "hero.png");
  assert.equal(r.get(`play-${SID}-1790345460000`)?.filename, "strip.png");
});

test("legacy ids (stamped after the upload) find the file just before them", () => {
  const lib = [file(1790345410000, "hero.png"), file(1790345450000, "strip.png")];
  const r = restoreLibraryAssets([`play-${SID}-1790345412500`, `play-${SID}-1790345453100`], lib);
  assert.equal(r.get(`play-${SID}-1790345412500`)?.filename, "hero.png");
  assert.equal(r.get(`play-${SID}-1790345453100`)?.filename, "strip.png");
});

test("a picture not in the blob (thrown away) is not restored", () => {
  const lib = [file(1790345410000, "hero.png"), file(1790345420000, "hero.png")];
  const r = restoreLibraryAssets([`play-${SID}-1790345420000`], lib);
  assert.equal(r.size, 1);
  assert.equal(r.get(`play-${SID}-1790345420000`)?.public_url, "https://x/1790345420000-hero.png");
});

test("legacy matching never reuses a file and respects the window", () => {
  const lib = [file(1790345410000, "hero.png")];
  const r = restoreLibraryAssets(
    [`play-${SID}-1790345411000`, `play-${SID}-1790345412000`, `play-${SID}-1790345999999`],
    lib,
  );
  assert.equal(r.size, 1); // one file, one id; the far-later id is outside the window
});

test("an exact owner beats a legacy claimant for the same file", () => {
  const lib = [file(1790345410000, "hero.png")];
  const r = restoreLibraryAssets([`play-${SID}-1790345411000`, `play-${SID}-1790345410000`], lib);
  assert.equal(r.has(`play-${SID}-1790345410000`), true);
  assert.equal(r.has(`play-${SID}-1790345411000`), false);
});

test("overlapping legacy generations are not swapped when the names are known", () => {
  // hero file at 0, strip file at +1000 (started in parallel); hero id lands at
  // +2000, strip id at +3000. Nearest-earlier alone would give hero the strip.
  const T = 1790345410000;
  const lib = [file(T, "hero.png"), file(T + 1000, "strip.png")];
  const heroId = `play-${SID}-${T + 2000}`;
  const stripId = `play-${SID}-${T + 3000}`;
  const r = restoreLibraryAssets([heroId, stripId], lib, { [heroId]: "hero.png", [stripId]: "strip.png" });
  assert.equal(r.get(heroId)?.filename, "hero.png");
  assert.equal(r.get(stripId)?.filename, "strip.png");
});

test("an unpinned legacy id with two possible files is not guessed", () => {
  // hero at T, strip at T+5s, both ids ~30s later, nothing accepted.
  const T = 1790345410000;
  const lib = [file(T, "hero.png"), file(T + 5000, "strip.png")];
  const a = `play-${SID}-${T + 30000}`, b = `play-${SID}-${T + 35000}`;
  const r = restoreLibraryAssets([a, b], lib);
  assert.equal(r.has(a), false); // two candidates: skip rather than swap
});
