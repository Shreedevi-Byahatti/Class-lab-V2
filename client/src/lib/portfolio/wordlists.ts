// Wall names are rolled from these lists, never typed (SPEC §4.2): two
// capitalised words, so the server's check (/^[A-Z][a-z]+ [A-Z][a-z]+$/) always
// passes and no child can type their real name into it. Kept short, friendly
// and easy to read for ages 6-8.

export const WALL_ADJECTIVES = [
  "Brave", "Bright", "Busy", "Calm", "Clever", "Cosy", "Curious", "Daring", "Eager", "Fancy",
  "Gentle", "Giant", "Golden", "Happy", "Jolly", "Kind", "Lucky", "Merry", "Mighty", "Nimble",
  "Plucky", "Proud", "Quick", "Quiet", "Rapid", "Shiny", "Silly", "Sleepy", "Smart", "Snappy",
  "Speedy", "Sunny", "Swift", "Tiny", "Witty", "Zippy", "Bold", "Cheery", "Dizzy", "Bouncy",
] as const;

export const WALL_NOUNS = [
  "Otter", "Panda", "Comet", "Rocket", "Falcon", "Koala", "Tiger", "Dolphin", "Penguin", "Badger",
  "Beaver", "Robin", "Gecko", "Llama", "Moose", "Owl", "Parrot", "Rabbit", "Turtle", "Whale",
  "Fox", "Hedgehog", "Lion", "Squirrel", "Zebra", "Puffin", "Walrus", "Lemur", "Narwhal", "Bison",
  "Planet", "Star", "Robot", "Kite", "Comet", "Pebble", "Maple", "Cactus", "Acorn", "Meteor",
] as const;

/** `n` distinct names, with no word used twice in one set (no "Nimble Robin"
 *  next to "Sunny Robin", QA2-18). `rand` is injectable for tests (defaults to
 *  Math.random). */
export function rollWallNames(n: number, rand: () => number = Math.random): string[] {
  const out: string[] = [];
  const used = new Set<string>();
  for (let guard = 0; out.length < n && guard < n * 50; guard++) {
    const a = WALL_ADJECTIVES[Math.floor(rand() * WALL_ADJECTIVES.length)];
    const b = WALL_NOUNS[Math.floor(rand() * WALL_NOUNS.length)];
    if (used.has(a) || used.has(b)) continue;
    used.add(a);
    used.add(b);
    out.push(`${a} ${b}`);
  }
  return out;
}
