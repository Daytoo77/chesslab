// Central tuning config for Game Review analysis + classification.
// The config-file indirection came from the parity PR (good structure);
// the VALUES are the verified baseline: classification bins are win%-loss
// thresholds, empirically validated against real reference
// Game Review screenshots (3 games + Byrne-Fischer 1956). Do not change them
// without an in-app corpus run (see benchmark/) proving the change helps.
export const PARITY_CONFIG = {
  analysis: {
    qualityMovetime: { fast: 300, strong: 600, deep: 1200 },
    multipv: 2,
    maxBookPly: 16,
    evalClampCp: 1000,
    // WDL-derived win% is plumbed through (stockfish.js parses `wdl`), but
    // stays OFF until a corpus run shows it beats the logistic cp curve the
    // bins were calibrated on. Flipping this changes every classification.
    useWdl: false,
    // short games get a modest movetime boost — cheap, deeper where it matters
    shortGameBoost: 1.35,
    shortGameMaxPly: 24,
  },
  classification: {
    bestEpsilon: 0.5,
    excellentMax: 2,
    goodMax: 5,
    inaccuracyMax: 10,
    mistakeMax: 20,
  },
  // Game accuracy: 100 minus a saturating penalty for win% lost, averaged over a
  // player's moves. Fitted by non-negative least squares on 224 chess.com game
  // scores (Feb-Sep 2026, Stockfish 17.1 lite, 150k nodes a position), form and
  // slope chosen by five-fold validation inside those months. On 46 later games
  // it had never seen, mean error fell from 7.75 to 5.90 points; at 8k nodes a
  // position there was no gain. See benchmark/accuracy-2026-12.md.
  accuracy: {
    slope: 0.0025,        // cp -> win%, flatter than the grading curve
    decidedFloor: 0.35,   // weight of a move once the game is already decided
    terms: [[10, 65.198], [25, 125.463], [60, 79.916]], // [scale in win%, points]
  },
};
