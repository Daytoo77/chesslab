// v17 repertoire expansion: +4 lines for every opening.
// Every line is legality-validated with chess.js and its leaf position is
// engine-checked; annotations state honest evaluations.

export const V6_LINES = {

  // ---------------- Vienna (White, 1.e4 e5 2.Nc3) ----------------
  vienna: [
    {
      id: 'vn-g3-nf6',
      name: 'Quiet Vienna — 3.g3 vs 2...Nf6',
      moves: [
        { san: 'e4' }, { san: 'e5' },
        { san: 'Nc3' }, { san: 'Nf6' },
        { san: 'g3', why: 'The positional Vienna: fianchetto the bishop, castle, and play on the light squares. No theory to memorize — just a plan.' },
        { san: 'd5' },
        { san: 'exd5' }, { san: 'Nxd5' },
        { san: 'Bg2', why: 'The bishop rakes the long diagonal at d5 and b7 — the point of 3.g3.' },
        { san: 'Nxc3' },
        { san: 'bxc3', why: 'Recapture toward the center; the half-open b-file and the strong bishop give White easy, pleasant play.' },
        { san: 'Bd6' },
        { san: 'Nf3', why: 'Develop, O-O, then d4 or Re1. A calm equal-ish position where White never gets worse — ideal for grinding.' },
      ],
    },
    {
      id: 'vn-g3-bc5',
      name: '3.g3 vs 2...Nf6 3...Bc5 — fianchetto build',
      moves: [
        { san: 'e4' }, { san: 'e5' },
        { san: 'Nc3' }, { san: 'Nf6' },
        { san: 'g3' }, { san: 'Bc5' },
        { san: 'Bg2' }, { san: 'Nc6' },
        { san: 'Nge2', why: 'Route the knight to e2 (not f3) so the g2-bishop keeps its diagonal and f-pawn stays free for f4.' },
        { san: 'd6' },
        { san: 'O-O' }, { san: 'O-O' },
        { san: 'd3', why: 'Solid centre; the plan is Na4 to trade the c5-bishop, or f4 for a kingside push. Comfortable and strategically clear.' },
      ],
    },
    {
      id: 'vn-nc6-g3',
      name: 'vs 2...Nc6 — 3.g3 fianchetto',
      moves: [
        { san: 'e4' }, { san: 'e5' },
        { san: 'Nc3' }, { san: 'Nc6' },
        { san: 'g3', why: 'Against 2...Nc6 the fianchetto is a smooth, low-theory choice — same light-square plan every game.' },
        { san: 'Nf6' },
        { san: 'Bg2' }, { san: 'Bc5' },
        { san: 'Nge2', why: 'Knight to e2 keeps the long diagonal open and prepares O-O then d3/f4.' },
        { san: 'd6' },
        { san: 'O-O' }, { san: 'O-O' },
        { san: 'd3', why: 'Setup complete: h3, Kh1, f4 to come. A safe, pleasant King\'s-Indian-Attack-style middlegame with colours reversed.' },
      ],
    },
    {
      id: 'vn-bc5-na4',
      name: 'vs 2...Bc5 — 3.Nf3 & 4.Na4 win the bishop pair',
      moves: [
        { san: 'e4' }, { san: 'e5' },
        { san: 'Nc3' }, { san: 'Bc5', why: 'Black develops the bishop actively — but it can be hunted.' },
        { san: 'Nf3' }, { san: 'd6' },
        { san: 'Na4', why: 'The point: offer to trade off Black\'s good bishop. If it retreats to b6 you take it and keep the bishop pair for the whole game.' },
        { san: 'Bb6' },
        { san: 'Nxb6', why: 'Take. Doubled b-pawns for Black are a small price; the two bishops are a lasting, easy-to-play plus.' },
        { san: 'axb6' },
        { san: 'd4', why: 'Open the centre for your bishops. Bd3/Bc4, O-O and c3 follow — a clean structural edge with no risk.' },
      ],
    },
  ],

  // ---------------- Alien Gambit slot (White vs Caro — when Black declines the gambit) ----------------
  alien: [
    {
      id: 'ag-classical',
      name: 'Black avoids it — 4...Bf5 (Classical): play it straight',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'Nc3' }, { san: 'dxe4' },
        { san: 'Nxe4' }, { san: 'Bf5', why: 'The Classical — Black develops the bishop before ...e6, so there is no ...Nf6/Ng5 to gambit. Switch to sound main-line chess.' },
        { san: 'Ng3' }, { san: 'Bg6' },
        { san: 'h4', why: 'The standard space-gaining thrust — ask the bishop the h5/h4 question before Black is ready.' },
        { san: 'h6' },
        { san: 'Nf3', why: 'Develop; Bd3 trades the good bishop, then O-O-O and a middlegame edge. White has a risk-free pull — the classic Caro main line.' },
      ],
    },
    {
      id: 'ag-karpov',
      name: 'Black avoids it — 4...Nd7 (Karpov): patient main line',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'Nc3' }, { san: 'dxe4' },
        { san: 'Nxe4' }, { san: 'Nd7', why: 'The rock-solid Karpov: Black prepares ...Ngf6 without allowing the knight to be gambited on f7. No fireworks — just play well.' },
        { san: 'Nf3' }, { san: 'Ngf6' },
        { san: 'Nxf6+', why: 'Trade a pair of knights to keep a small, pleasant space edge rather than allow ...Nxe4 simplifications.' },
        { san: 'Nxf6' },
        { san: 'Bd3', why: 'Develop, O-O, Re1/c3. White keeps a nagging pull with the extra centre pawn and easier development.' },
      ],
    },
    {
      id: 'ag-3nf6',
      name: 'Black avoids it — 3...Nf6: the Advance clamp',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'Nc3' }, { san: 'Nf6', why: 'Black blocks with the knight instead of taking on e4 — so there is nothing to gambit. Grab space instead.' },
        { san: 'e5', why: 'Advance and gain a big spatial clamp; the f6-knight is kicked to a worse square.' },
        { san: 'Nfd7' },
        { san: 'f4', why: 'Reinforce e5 and build a broad pawn front — a proper Advance/French-style bind.' },
        { san: 'e6' },
        { san: 'Nf3', why: 'Develop behind the pawns; Bd3, O-O and a kingside build-up follow. White enjoys durable space and easy plans.' },
      ],
    },
    {
      id: 'ag-3g6',
      name: 'Black avoids it — 3...g6 (Modern): occupy the centre',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'Nc3' }, { san: 'g6', why: 'The Modern/Gurgenidze setup — Black fianchettoes and lets you build a big centre. Take it.' },
        { san: 'Nf3' }, { san: 'Bg7' },
        { san: 'h3', why: 'A useful prophylactic move — stop ...Bg4 pinning your knight before you finish developing.' },
        { san: 'Nh6' },
        { san: 'Bf4', why: 'Develop the bishop actively toward c7/e5.' },
        { san: 'O-O' },
        { san: 'Bd3', why: 'Complete development, O-O, and enjoy the extra space. White is comfortably better with a broad centre.' },
      ],
    },
  ],

  // ---------------- Caro-Kann (Black, 1.e4 c6) ----------------
  caro: [
    {
      id: 'ck-short-system',
      name: 'vs Advance 4.Nf3 (Short System) — solid ...e6 & ...Ne7',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'e5' }, { san: 'Bf5', why: 'The golden rule of your Caro: the light-squared bishop leaves the pawn chain BEFORE ...e6 buries it.' },
        { san: 'Nf3' }, { san: 'e6' },
        { san: 'Be2', why: 'The quiet Short System — White avoids the sharp g4 lines.' },
        { san: 'Ne7', why: 'Reroute the knight to f5 or g6, hitting d4 and White\'s kingside. A rock-solid, well-tested equalizer.' },
        { san: 'O-O' }, { san: 'h6' },
        { san: 'c4', why: 'White tries to open the centre — but ...' },
        { san: 'Nd7', why: '...Black is fully developed and comfortable: ...c5 or ...Nb6 next, with a healthy French-style position where your bishop is already OUTSIDE the chain.' },
      ],
    },
    {
      id: 'ck-advance-c5',
      name: 'vs Advance — the ...c5 counter-break',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'e5' }, { san: 'Bf5' },
        { san: 'Nf3' }, { san: 'e6' },
        { san: 'Be2' }, { san: 'c5', why: 'The thematic break: strike the base of White\'s chain immediately while your bishop is already developed outside it.' },
        { san: 'Be3' }, { san: 'Qb6', why: 'Double-attack b2 and d4 — a standard Advance-Caro tactic that forces White to make concessions.' },
        { san: 'Nc3' }, { san: 'Nc6' },
        { san: 'O-O', why: 'White castles into the tension; Black continues ...c4 or ...Nge7 with active, free pieces — a small White pull that Black comfortably holds.' },
      ],
    },
    {
      id: 'ck-karpov-forgacs',
      name: 'Classical 4...Nd7 — the Karpov rock',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'Nc3' }, { san: 'dxe4' },
        { san: 'Nxe4' }, { san: 'Nd7', why: 'The Karpov Variation: ...Ngf6 is prepared so that recapturing never damages your structure. Famously solid and hard to beat.' },
        { san: 'Nf3' }, { san: 'Ngf6' },
        { san: 'Nxf6+' }, { san: 'Nxf6', why: 'Recapture with the knight — the pawns stay healthy, and ...Bg4/...e6/...Bd6 give a comfortable, sturdy game.' },
        { san: 'Bd3' }, { san: 'Bg4', why: 'Pin the knight to ease the pressure on d4/e5. Black is a hair passive but structurally flawless — exactly the Caro promise.' },
      ],
    },
    {
      id: 'ck-forgacs-exf6',
      name: 'Classical 4...Nf6 5.Nxf6 exf6 — the resilient structure',
      moves: [
        { san: 'e4' }, { san: 'c6' },
        { san: 'd4' }, { san: 'd5' },
        { san: 'Nc3' }, { san: 'dxe4' },
        { san: 'Nxe4' }, { san: 'Nf6' },
        { san: 'Nxf6+' }, { san: 'exf6', why: 'Recapture toward the centre. The doubled f-pawns look ugly but hand you the half-open e-file and a rock-solid structure — a favourite of positional players.' },
        { san: 'c3', why: 'White props up d4.' },
        { san: 'Bd6', why: 'Develop toward the kingside; ...O-O, ...Re8 and ...Qc7 aim at White\'s king. Black holds a rock-solid structure with clear plans against White\'s small pull.' },
        { san: 'Bd3' }, { san: 'O-O' },
      ],
    },
  ],

  // ---------------- Slav (Black, 1.d4 d5 2.c4 c6) ----------------
  slav: [
    {
      id: 'sl-chebanenko',
      name: 'Chebanenko — 4...a6, the modern tabiya',
      moves: [
        { san: 'd4' }, { san: 'd5' },
        { san: 'c4' }, { san: 'c6' },
        { san: 'Nf3' }, { san: 'Nf6' },
        { san: 'Nc3' }, { san: 'a6', why: 'The Chebanenko: the flexible ...a6 prepares ...b5, ...Bf5 or ...dxc4 while keeping every option open. Enormously popular and hard to crack.' },
        { san: 'e3' }, { san: 'b5', why: 'Grab queenside space and free the c8-bishop\'s route.' },
        { san: 'b3' }, { san: 'Bg4', why: 'Develop the bishop actively (outside the chain, as always) and pin the f3-knight. Black has a comfortable game with easy development and no weaknesses.' },
        { san: 'Be2' }, { san: 'e6' },
      ],
    },
    {
      id: 'sl-schlechter',
      name: 'Schlechter — the ...g6 fianchetto Slav',
      moves: [
        { san: 'd4' }, { san: 'd5' },
        { san: 'c4' }, { san: 'c6' },
        { san: 'Nf3' }, { san: 'Nf6' },
        { san: 'Nc3' }, { san: 'g6', why: 'The Schlechter Slav — combine the solid ...c6/...d5 wall with a Grünfeld-style fianchetto. Super-solid and low-theory.' },
        { san: 'e3' }, { san: 'Bg7' },
        { san: 'Be2' }, { san: 'O-O' },
        { san: 'O-O' }, { san: 'Bf5', why: 'The bishop still gets out to f5. Black has a Grünfeld without the usual central tension — safe, sound, and easy to handle.' },
      ],
    },
    {
      id: 'sl-meran',
      name: 'Semi-Slav Meran — ...e6, ...dxc4 and ...b5',
      moves: [
        { san: 'd4' }, { san: 'd5' },
        { san: 'c4' }, { san: 'c6' },
        { san: 'Nf3' }, { san: 'Nf6' },
        { san: 'Nc3' }, { san: 'e6', why: 'The Semi-Slav: solidify the centre first (the c8-bishop stays home, but you get a rock-hard structure and ...c5/...e5 breaks).' },
        { san: 'e3' }, { san: 'Nbd7' },
        { san: 'Bd3' }, { san: 'dxc4', why: 'Take on c4 only now, with tempo on the bishop — the Meran move order.' },
        { san: 'Bxc4' }, { san: 'b5', why: 'Gain queenside space and prepare ...b4, ...c5 and ...Bb7. The Meran is one of Black\'s most respected, battle-tested weapons — dynamic equality.' },
      ],
    },
    {
      id: 'sl-early-bf5',
      name: 'vs 3.Nf3 — early ...Bf5 & ...e6',
      moves: [
        { san: 'd4' }, { san: 'd5' },
        { san: 'c4' }, { san: 'c6' },
        { san: 'Nf3' }, { san: 'Nf6' },
        { san: 'e3', why: 'A quiet Colle/Slow-Slav try from White.' },
        { san: 'Bf5', why: 'The Slav\'s soul: the bishop gets out to f5 BEFORE ...e6 locks it in — the same idea as your Caro-Kann.' },
        { san: 'Nc3' }, { san: 'e6' },
        { san: 'Nh4', why: 'White tries to grab the bishop pair.' },
        { san: 'Bg6', why: 'Keep the bishop; if Nxg6 hxg6 you get the half-open h-file for free. Black is completely equal with a harmonious setup.' },
        { san: 'Nxg6' }, { san: 'hxg6' },
      ],
    },
  ],
};
