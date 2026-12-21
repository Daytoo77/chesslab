# ChessLab

A chess training app that runs in your browser. Play twelve bots, review your games with Stockfish, and drill tactics, openings and endgames. No account, no server.

**[Open ChessLab](https://daytoo77.github.io/chesslab/)**

![The Play screen: twelve bots placed by rating on one line, with a red rule at your level](docs/screenshots/play.png)

*Screenshots use sample results.*

## What you can do

| | |
|---|---|
| **Play** | Twelve bots, from about 400 to full-strength Stockfish. A red line shows your playing level, worked out from your results against them. |
| **Game review** | Paste a PGN, or fetch recent games from chess.com or lichess. Each move is graded, with accuracy for both sides, and your mistakes become puzzles. |
| **Tactics** | Daily puzzles, a timed rush, repetition cycles (Woodpecker), and puzzles from your own blunders. |
| **Openings** | Bishop's Opening, Alien Gambit, Vienna, Caro-Kann and Slav, with spaced-repetition quizzes and PGN import. |
| **Endgames** | Five drills with randomised positions, checked against the Syzygy tablebase when online. |
| **Training plan and progress** | Guided sessions, a weekly study plan, and a map of which opening lines you know. |

![Game review: accuracy, evaluation graph and move grades](docs/screenshots/review.png)

![Openings: a study board with the idea behind the line](docs/screenshots/openings.png)

## On your phone

Open the [link](https://daytoo77.github.io/chesslab/) and choose **Add to Home Screen**. It installs like an app and keeps working offline once loaded.

<img src="docs/screenshots/phone.png" alt="ChessLab on a phone" width="300">

## Your data

- Progress and settings stay in your browser. **Settings → Export** saves a backup file.
- Stockfish runs on your device.
- Some features go online: fetching your games (chess.com, lichess), the endgame tablebase, and the optional AI coach.
- The AI coach needs your own free Gemini API key. It is stored only on your device, and what you ask the coach is sent to Google.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or later.

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

`npm run build` writes the whole app into one file, `dist/index.html`. Serve it over HTTP: opened directly from disk, the browser blocks the full engine and game review falls back to a simpler one. The hosted version is `docs/index.html`.

## How it is built

React and Vite, with [chess.js](https://github.com/jhlywa/chess.js), [react-chessboard](https://github.com/Clariity/react-chessboard), shadcn/ui and Stockfish 17.1 lite (WebAssembly). The review logic is a separate, engine-independent package in [`packages/review-core`](packages/review-core).

Version history is in [CHANGELOG.md](CHANGELOG.md).

## License
ChessLab is free software, licensed under the **GNU General Public License v3.0 or later** — see [`LICENSE`](LICENSE). The app bundles **Stockfish 17.1** (WASM build), which is itself distributed under the GPLv3; its copyright notices are kept in the bundled engine files.

Also included: the Figtree font (SIL OFL), [shadcn/ui](https://github.com/shadcn-ui/ui) components (MIT) and [Lucide](https://lucide.dev) icons (ISC). Third-party Claude Code skills in `.claude/` keep their own licences.
