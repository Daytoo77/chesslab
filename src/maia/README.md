# Maia networks

`maia-1100.bin`, `maia-1500.bin` and `maia-1900.bin` are the Maia chess networks by CSSLab,
University of Toronto (McIlroy-Young, Sen, Kleinberg and Anderson, *Aligning Superhuman AI with
Human Behavior: Chess as a Model System*, KDD 2020), from
https://github.com/CSSLab/maia-chess, licensed under the GPL-3.0.

**Changed for ChessLab, December 2026:** batch normalisation is folded into the convolutions, their
weights are stored as 8-bit numbers with one scale per output channel, and the value head is left
out. To rebuild one:

```bash
node scripts/pack-maia.mjs maia-1100.pb.gz src/maia/maia-1100.bin
```

`net.js` runs them. It is written for ChessLab from the published network format.
