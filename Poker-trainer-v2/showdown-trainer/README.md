# Showdown Trainer

A No-Limit Hold'em tournament trainer that runs entirely in the browser. It was built to practise for student poker tournaments. It is not affiliated with Susquehanna or any tournament organiser, and it uses no real money.

## Features

- Tournaments with rising blinds, heads-up, 4-handed or 6-handed
- Eight player types: GTO-style, tight aggressive, loose aggressive, tight passive, loose passive, nit, maniac and fish/whale
- A coach that shows suggested actions, equity, pot odds and a written explanation
- Drills: shove or fold, calling shoves, opening ranges, pot odds, equity and hand ranking
- Range charts, personal stats and a notes panel

## Run it

Download the repo and open `index.html` in a browser. There is nothing to install.

## Put it online with GitHub Pages

1. Create a new repository on GitHub (public, if you are on the free GitHub plan).
2. Choose **Add file > Upload files**, drag in everything inside this folder, and commit.
3. Open **Settings > Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
5. After a minute or two the site is at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

Notes and stats are saved in each visitor's own browser.

## The "Ask the coach" chat

The chat needs claude.ai, so it is hidden on GitHub Pages and when you open the file locally. No API key is stored in this project.

## How accurate is it?

- **Computed equilibrium:** heads-up shove and call ranges at 15 big blinds or less (chips only, no ante, equities estimated by simulation).
- **Approximation:** all other "GTO-style" advice, including everything after the flop. It is hand-written logic, not solver output.
- **Not modelled:** antes and prize-pool (ICM) effects.
- Hand-ranking percentages come from this project's own ordering, so other charts differ.

## Project layout

| Path | What it is |
|---|---|
| `index.html` | The built app (this is what gets served) |
| `src/types.js` | Player type names and descriptions |
| `src/engine.js` | Cards, hand evaluation, game rules and bot strategy |
| `src/explain.js`, `src/ranges.js` | Coach explanations and range drills |
| `src/ui.js`, `src/chat.js`, `src/page.html` | Interface |
| `src/data.json` | Push/fold ranges and hand ranking |
| `build.py` | Rebuilds `index.html` after you edit `src/` |
| `tests/rules.test.js` | Chip-conservation test (needs Node) |
| `tools/` | Regenerates `data.json` |

## Rebuild and test

```bash
python3 build.py
node tests/rules.test.js
```

To regenerate the ranges (needs a C++ compiler and NumPy):

```bash
g++ -O3 tools/eq.cpp -o eq && ./eq > eq.txt
python3 tools/solve.py eq.txt src/data.json
```
