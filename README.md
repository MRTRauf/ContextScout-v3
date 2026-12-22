# ContextScout v3.0 | Football recruitment analytics workspace

<img src="public/blangkon-logo.png" alt="Blangkon Football" width="56">

**[Live Demo](https://contextscout-v3.vercel.app/)**

ContextScout is a historical football scouting workspace by Muhammad Rauf. It brings player exploration, contextual passing analysis and manual shortlist review into one browser. Use it to compare observed performances, understand where passes originate and prepare questions for video review.

![The workflow starts by finding Aaron Cresswell, opens his passing map, compares him with Adam Masina and places both players on a manual shortlist.](assets/demo/01_platform_walkthrough.gif)

## Explore and review players

Search by player or club, then narrow the historical pool by competition, observed position family, minutes or pass sample. Open any result for its observation window and underlying counts.

![The Explorer filters to Premier League profiles with at least 1,500 minutes and opens Aaron Cresswell's historical record.](assets/demo/02_player_explorer.gif)

### Read the pitch

The 12×8 map shows pass origins in native StatsBomb coordinates. Switch between attempts, share of the player's passes and completion. Select a cell to see the count and denominator, or open the exact values table. The combined-flank grid remains available for profiles with fewer than 100 passes and an observed passing sample.

![Aaron Cresswell's signed pitch switches from origins to distribution and completion, then shows 40 attempts and 35 completions for one cell.](assets/demo/03_player_profile.gif)

### Compare compatible profiles

Compare players within the same data source and observation window. StatsBomb comparisons also use the same observed position family. The pitches use a shared scale, and the observed statistics show the underlying exposure.

![Aaron Cresswell and Adam Masina appear on two same-scale passing maps, followed by their observed comparison statistics.](assets/demo/04_player_comparison.gif)

### Work through a shortlist

Set recruitment criteria, apply them in the Explorer and move selected players through manual review stages. The brief, shortlist and notes stay in the current browser session.

![A manual brief filters fullbacks by minutes, then Aaron Cresswell is added to the shortlist, moved to Video Review and given a sample analyst note.](assets/demo/05_recruitment_workflow.gif)

## Historical data

| Data source | Coverage | Profiles |
| --- | --- | ---: |
| StatsBomb Open Data | 603 accepted fixtures across the Premier League, La Liga and Serie A, August 2015 to February 2016 | 965 player and observed position family profiles |
| StatsBomb signed passing maps | Profiles with at least 100 qualifying open-play pass attempts in the accepted fixture pool | 338 of the 965 StatsBomb profiles |
| American Soccer Analysis (ASA) | MLS 2021 regular season | 729 player season profiles |
| American Soccer Analysis (ASA) | MLS 2022 regular season | 768 player season profiles |

These are profile records. A player can appear in more than one position family or season. ASA contributes summary metrics without event coordinates.

## Evidence and limits

Observed passing counts are grouped by historical exposure and position family. The signed maps count each qualifying pass once at its origin. Cell completion is completed passes divided by attempts, with undefined completion for cells without attempts.

Where an eligible StatsBomb benchmark exists, the profile compares January to February 2016 completion with the model's contextual expectation in percentage points. The Research Lab presents development calibration, historical validation decisions and metric definitions. These benchmarks describe model performance within the historical evidence. Individual rankings, player similarity, tactical fit and recruitment prediction remain unvalidated. Independent scouting outcomes were unavailable.

## Run locally

The static app uses React, TypeScript, Vite and local JSON snapshots. It verifies the snapshot hashes, schema and signed grid counts before showing records. Manrope and the application assets are served locally. No provider API connection is required to run it.

    npm ci --no-audit --fund=false
    npm run verify
    npm run test
    npm run build
    npm run preview

Use Node.js 24. The production files are built into `dist/`. The preview binds to loopback. The source export includes the reviewed derived snapshots needed to reproduce the app.

## Attribution and license

<img src="public/statsbomb-logo.png" alt="StatsBomb" width="140">

- StatsBomb historical event and lineup data. [StatsBomb Open Data](https://github.com/hudl/open-data)
- Data Source: American Soccer Analysis (ASA). [American Soccer Analysis](https://www.americansocceranalysis.com/)

The MIT license applies to the ContextScout software. Provider data, names and logos remain governed by their applicable rights and permissions. Font and dependency terms appear in the included notices. [Software license](LICENSE) [Third-party notices](public/third-party-notices.txt) [Manrope license](public/fonts/OFL.txt)
