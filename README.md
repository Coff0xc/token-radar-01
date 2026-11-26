# token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Coff0xc/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Coff0xc/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

The best token launch radar: 246 pre-token protocols ranked by implied value, each with a seven-step farm plan.

The model (radar-2) is a comparable valuation, worked out from the sealed snapshot of 14 November 2026 alone: each protocol's implied value is its TVL times the median market-cap-to-TVL ratio of the live-token protocols in its own category, adjusted for seven-day growth and for how long it has run with no token. No name is ever special-cased. Wrapped, staked and bridged products of tokens that already trade stay off the top of the board.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path to snapshot.json>
```

The program writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to the output directory.

---

Entered on [make.fun](https://make.fun/?ref=f7zeebvw&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards
