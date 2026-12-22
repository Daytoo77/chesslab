# ChessLab

A chess training app that runs in your browser. Play twelve bots, review your games with Stockfish, and drill tactics, openings and endgames. No account, no server.

**[Open ChessLab](https://daytoo77.github.io/chesslab/)**

![The Play screen: twelve bots placed by rating on one line, with a red rule at your level](docs/screenshots/play.png)

*Screenshots use sample results.*

## What you can do

| | |
|---|---|
| **Play** | Twelve bots, from about 400 to full-strength Stockfish. A red line shows your playing level, worked out from your results against them. |
| **Coach** | After each move it says what you did, what was stronger and what the reply does. Stockfish supplies the facts, so it works without an account or key. |
| **Game review** | Paste a PGN, or fetch recent games from chess.com or lichess. Press Watch and the game plays itself, stopping where it turned. For each mistake it shows how many players of your level find the better move. |
| **chess.com report** | Enter a username to see your whole history: rating, openings, clock use, how games end, and three things to work on. |
| **Tactics** | Daily puzzles, a timed rush, repetition cycles (Woodpecker), and puzzles from your own blunders. |
| **Openings** | Ruy Lopez, Alien Gambit, Vienna, Caro-Kann and Slav, with spaced-repetition quizzes and PGN import. |
| **Endgames** | Five drills with randomised positions, checked against the Syzygy tablebase when online. |
| **Today's plan** | One game to review, a few positions to solve and one opening line, picked from your own games. |
| **Training plan and progress** | Guided sessions, a weekly study plan, and a map of which opening lines you know. |

![Today's plan: a game to review, positions to solve and an opening line](docs/screenshots/today.png)

Moves in the coach's and the engine's text are links: click one to see it on the board.

![Playing a bot while the coach comments on the last move](docs/screenshots/coach.png)

![Game review: accuracy, evaluation graph and move grades](docs/screenshots/review.png)

![The chess.com report: rating history and results](docs/screenshots/report.png)

![Openings: a study board with the idea behind the line](docs/screenshots/openings.png)

Brilliant moves get a moment of their own:

<img src="docs/screenshots/brilliant.png" alt="The board darkens and light gathers on a bishop, with the word Brilliant" width="420">

## On your phone

Open the [link](https://daytoo77.github.io/chesslab/) and choose **Add to Home Screen**. It installs like an app and keeps working offline once loaded.

<img src="docs/screenshots/phone.png" alt="ChessLab on a phone" width="300">

## Your data

- Progress and settings stay in your browser. **Settings → Export** saves a backup file.
- Stockfish runs on your device.
- Some features go online: fetching your games (chess.com, lichess), the endgame tablebase, and the optional AI coach.
- For longer answers the coach can use an AI model of your choice: Google Gemini, Anthropic Claude, OpenAI, or any server with an OpenAI-compatible API. You bring your own key. It is stored only in this browser, left out of backups, and sent only to that provider together with the position you ask about.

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

The accuracy score is fitted to chess.com's. How close it gets, and where it doesn't, is in [benchmark/accuracy-2026-12.md](benchmark/accuracy-2026-12.md).

How well the human-move predictions hold up on real games is in [benchmark/maia-2026-12.md](benchmark/maia-2026-12.md).

Version history is in [CHANGELOG.md](CHANGELOG.md).

## License
ChessLab is free software, licensed under the **GNU General Public License v3.0 or later** — see [`LICENSE`](LICENSE). The app bundles **Stockfish 17.1** (WASM build), which is itself distributed under the GPLv3; its copyright notices are kept in the bundled engine files.

The predictions of how people play come from three [Maia](https://github.com/CSSLab/maia-chess) networks by the University of Toronto's CSSLab (GPLv3), repacked for the browser. See [src/maia/README.md](src/maia/README.md).

Also included: the Figtree font (SIL OFL), [shadcn/ui](https://github.com/shadcn-ui/ui) components (MIT) and [Lucide](https://lucide.dev) icons (ISC). Third-party Claude Code skills in `.claude/` keep their own licences.
