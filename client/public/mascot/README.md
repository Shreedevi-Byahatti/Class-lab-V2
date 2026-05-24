# Concept Card Mascots

This folder holds 16 mascot variant PNGs that **optionally** decorate the
ConceptCard hero icons (one per `{state}-{category}` pair).

The Concepts page works fine without them — it falls back to a large category
emoji (🐍 / ✨ / 🎨 / 🔧). Drop the PNGs in and ConceptCard will pick them up.

## Generate the mascot (one-time, $0.12 fal.ai spend)

```bash
# 1. Generate the 3 strips via fal.ai (3 × $0.04 = $0.12)
FAL_KEY=... node client/scripts/generate-mascot-strips.mjs
#    Writes /tmp/mascot-{locked|active|celebrated}-strip.png

# 2. Cut into 16 PNGs (free, local sharp)
pnpm add -D sharp   # if not already
node client/scripts/cut-mascot-strips.mjs
#    Writes client/public/mascot/{state}-{category}.png

# 3. Update ConceptCard.tsx hero render to:
#    <img src={`/mascot/${state}-${category}.png`} alt="" />
```

## File naming

| State        | Categories                                                   |
|--------------|--------------------------------------------------------------|
| `locked`     | `locked-python.png` / `locked-gen-ai.png` / `locked-design.png` / `locked-engineering.png` |
| `new`        | `new-…`                                                       |
| `unlocked`   | `unlocked-…`                                                  |
| `celebrated` | `celebrated-…` (used when the concept has appeared in ≥3 projects) |

= 16 PNGs total. Each ~512×512 transparent.
