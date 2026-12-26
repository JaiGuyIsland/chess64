export interface OpeningLine {
  id: string;
  name: string;
  blurb: string;
  /** Main line in SAN, starting from the initial position. */
  moves: string[];
  /** Short comment shown after the move at this index (0 = White's first move). */
  notes: Record<number, string>;
}

export const OPENINGS: OpeningLine[] = [
  {
    id: "italian", name: "Italian Game", blurb: "Classical development and pressure on f7.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
    notes: { 0: "Claim the center and open lines for the queen and bishop.", 2: "Develop with tempo: Nf3 attacks e5.", 4: "The bishop eyes f7, Black's weakest square early on.", 6: "c3 prepares d4 to build a big pawn center.", 8: "d3 is the calm 'Giuoco Pianissimo' setup.", 10: "Castle to safety and connect the rooks." },
  },
  {
    id: "ruy", name: "Ruy Lopez", blurb: "The classic: pressure the knight that guards e5.",
    moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O"],
    notes: { 4: "Bb5 pressures Nc6, the defender of e5.", 6: "Retreat, keeping the pin idea alive: Bxc6 is always possible.", 10: "Re1 protects e4, so ...Nxe4 is no longer a threat.", 12: "The bishop keeps its diagonal pointed toward f7.", 14: "c3 prepares d4 for a strong center." },
  },
  {
    id: "scotch", name: "Scotch Game", blurb: "Open the center immediately.",
    moves: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6", "Nxc6", "bxc6", "e5", "Qe7", "Qe2", "Nd5"],
    notes: { 4: "Strike at the center right away.", 6: "White's knight lands on a strong, central square.", 8: "Trade off Black's defender and double its pawns.", 10: "e5 gains space with tempo against the knight." },
  },
  {
    id: "qgd", name: "Queen's Gambit Declined", blurb: "Solid and strategic, a classic for both colors.",
    moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "Nbd7", "Rc1", "c6"],
    notes: { 2: "The Queen's Gambit offers a pawn to deflect Black's d-pawn.", 3: "Declining with ...e6 supports d5 solidly.", 6: "Pin the knight to increase pressure on d5.", 8: "e3 supports the center and opens the bishop's retreat." },
  },
  {
    id: "london", name: "London System", blurb: "A simple, reliable setup for White.",
    moves: ["d4", "d5", "Bf4", "Nf6", "e3", "c5", "c3", "Nc6", "Nd2", "e6", "Ngf3", "Bd6", "Bg3", "O-O"],
    notes: { 2: "Develop the bishop outside the pawn chain before playing e3.", 4: "e3 locks in a solid structure.", 6: "c3 keeps a sturdy triangle: c3-d4-e3.", 12: "Bg3 keeps the bishop from being traded off." },
  },
  {
    id: "najdorf", name: "Sicilian: Najdorf", blurb: "The sharpest main line of the Sicilian.",
    moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e5", "Nb3", "Be6"],
    notes: { 1: "The Sicilian fights for d4 from the flank, creating an unbalanced game.", 5: "Black trades a wing pawn for White's central d-pawn.", 9: "...a6 stops Nb5 and prepares ...b5: the Najdorf's calling card.", 11: "...e5 kicks the knight and claims space in the center." },
  },
  {
    id: "french", name: "French Defense", blurb: "A solid pawn chain and a counter-strike with ...c5.",
    moves: ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "Bg5", "Be7", "e5", "Nfd7", "Bxe7", "Qxe7", "f4", "O-O"],
    notes: { 1: "Black builds a solid center, planning ...d5.", 8: "e5 gains space and cramps Black's kingside.", 9: "The knight retreats; Black will attack the pawn chain with ...c5.", 12: "f4 supports e5 and prepares the knights." },
  },
  {
    id: "caro", name: "Caro-Kann Defense", blurb: "Solid, with a free light-squared bishop.",
    moves: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6", "Nf3", "Nd7"],
    notes: { 1: "Prepare ...d5 with ...c6, keeping the light bishop free.", 7: "Bishop out before ...e6: the key Caro-Kann idea.", 10: "h4 threatens h5 to trap the bishop; ...h6 gives it a retreat." },
  },
  {
    id: "kid", name: "King's Indian Defense", blurb: "Let White build a center, then attack it.",
    moves: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6"],
    notes: { 3: "Black will fianchetto and let White take the center.", 6: "White grabs a big center.", 11: "...e5 is the main strike against White's center." },
  },
  {
    id: "scandi", name: "Scandinavian Defense", blurb: "Challenge e4 at once.",
    moves: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6", "Bc4", "Bf5"],
    notes: { 1: "Black hits e4 immediately.", 3: "The queen comes out early, so White gains time with Nc3.", 5: "The queen retreats to a safe square, pinning down c3.", 9: "...c6 supports the queen's retreat and builds a solid structure." },
  },
  {
    id: "english", name: "English Opening", blurb: "Control d5 from the flank.",
    moves: ["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6", "O-O", "Be7"],
    notes: { 0: "The English controls d5 from the side, like a Sicilian with colors reversed.", 6: "Fianchetto the bishop to pressure the long diagonal.", 8: "Open the c-file and the diagonal by taking on d5." },
  },
];
