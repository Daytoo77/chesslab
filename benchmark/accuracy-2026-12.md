# Matching chess.com's accuracy score, December 2026

**Result:** on 46 games the formula had never seen, the average gap to chess.com's score fell from **7.75 to 5.90** points.

| 46 unseen games, 1–21 December 2026 | Before | After |
|---|---|---|
| Average error | 7.75 | 5.90 |
| Median error | 6.69 | 5.14 |
| Within 10 points | 70% | 87% |
| Largest error | 31.8 | 20.6 |
| Correlation | 0.68 | 0.87 |
| Average lean | +1.8 | −4.1 |

## How

- **Data:** 270 public games of one player that carry a chess.com accuracy score (that player's side only). 224 from February to September were used for fitting, 46 from December only for the final check.
- **Analysis:** every position with Stockfish 17.1 lite at 150,000 nodes and two lines, through the real `analyzePgn`.
- **Formula:** 100 minus a saturating penalty for winning chances lost, averaged over the moves. Moves in decided positions count less. A game with nothing lost scores exactly 100, and a worse move can never raise the score.
- **Choice:** 120 combinations of curve, book handling, weighting and regularisation were compared by five-fold validation on the fitting games (3.0 points of error there, against 8.4 for the old formula). December was scored once, with the winner.

## What it does not show

- **December leans low by 4 points.** There is no such drift inside the fitting months. chess.com may have changed something, and December has more rapid games. It was left alone: correcting for it would mean tuning on the test games.
- **The gain is likely, not certain.** Resampling the 46 games puts the improvement between −0.6 and +4.3 points (95%). The new score is closer in 25 of the 46.
- **It needs search depth.** At 8,000 nodes a position, about what a slow phone reaches, the error is 7.9 with either formula.
- **One player, rated about 500.** It may fit stronger players less well.
- **Game rating is unchanged.** The public data has no game ratings, so there was nothing to test against. It is computed from accuracy, so it moves with it.
- **Move labels are unchanged.** The data has no chess.com labels to compare with.
