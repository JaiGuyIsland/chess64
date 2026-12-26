export interface LessonStep {
  title: string;
  text: string;
  fen: string;
  /** Accepted moves in UCI (e.g. "e2e4", "e7e8q"). */
  solutions: string[];
  orientation?: "white" | "black";
  /** Also accept any move that delivers checkmate. */
  mate?: boolean;
  /** Shown when the player picks a plausible-but-wrong move that matches a key in this map (uci -> message). */
  wrong?: Record<string, string>;
}
export interface Lesson { id: string; title: string; blurb: string; steps: LessonStep[] }

export const LESSONS: Lesson[] = [
  {
    id: "moves",
    title: "How the pieces move",
    blurb: "Learn every piece, plus castling, en passant and promotion.",
    steps: [
      { title: "The rook", text: "Rooks slide any distance along ranks and files. Move the rook to d7.", fen: "7k/8/8/8/3R4/8/8/4K3 w - - 0 1", solutions: ["d4d7"] },
      { title: "The bishop", text: "Bishops slide diagonally and always stay on one color. Move the bishop to h6.", fen: "7k/8/8/8/8/8/8/2B1K3 w - - 0 1", solutions: ["c1h6"] },
      { title: "The knight", text: "Knights jump in an L-shape and can hop over pieces. Move the knight to c3.", fen: "7k/8/8/8/8/8/8/1N2K3 w - - 0 1", solutions: ["b1c3"] },
      { title: "Pawn captures", text: "Pawns move straight but capture diagonally. Capture the black pawn on d5.", fen: "7k/8/8/3p4/4P3/8/8/4K3 w - - 0 1", solutions: ["e4d5"] },
      { title: "Castling", text: "Castling moves the king two squares toward a rook, and the rook jumps over. Castle kingside (short).", fen: "3k4/8/8/8/8/8/8/R3K2R w KQ - 0 1", solutions: ["e1g1"] },
      { title: "En passant", text: "Black just played d7-d5, passing your pawn. You may capture it as if it had moved one square. Capture en passant.", fen: "7k/8/8/3pP3/8/8/8/4K3 w - d6 0 2", solutions: ["e5d6"] },
      { title: "Promotion", text: "A pawn reaching the last rank becomes a piece. Promote to a queen.", fen: "7k/4P3/8/8/8/8/8/4K3 w - - 0 1", solutions: ["e7e8q"] },
    ],
  },
  {
    id: "mates",
    title: "Checkmate patterns",
    blurb: "Five mates every player should recognize.",
    steps: [
      { title: "Back-rank mate", text: "The black king is trapped behind its own pawns. Deliver mate with the rook.", fen: "6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1", solutions: ["a1a8"] },
      { title: "Queen + king", text: "Your king protects the queen. Find the checkmate.", fen: "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", solutions: ["g1g7"] },
      { title: "Two-rook ladder", text: "One rook cuts off the 7th rank, the other delivers mate on the 8th.", fen: "7k/R7/8/8/8/8/8/1R2K3 w - - 0 1", solutions: ["b1b8"] },
      { title: "Smothered mate", text: "The king is boxed in by its own pieces. Only a knight can check it. Find mate.", fen: "6rk/6pp/8/6N1/8/8/8/4K3 w - - 0 1", solutions: ["g5f7"] },
      { title: "Scholar's mate", text: "The f7 square is only guarded by the king early in the game. Finish it.", fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", solutions: ["h5f7"] },
    ],
  },
  {
    id: "tactics",
    title: "Basic tactics",
    blurb: "Forks, pins, skewers and free material.",
    steps: [
      { title: "Take what's free", text: "Always check what your opponent left undefended. Win the queen.", fen: "3k4/8/8/3q4/8/8/8/3RK3 w - - 0 1", solutions: ["d1d5"] },
      { title: "The fork", text: "A fork attacks two pieces at once. Fork the king and rook with your knight.", fen: "r3k3/8/4N3/8/8/8/8/4K3 w - - 0 1", solutions: ["e6c7"] },
      { title: "The pin", text: "A pinned piece can't move without exposing something more valuable. Pin the knight to the king.", fen: "4k3/3n4/8/8/8/8/8/4KB2 w - - 0 1", solutions: ["f1b5"] },
      { title: "Discovered attack", text: "Moving one piece can unleash another. Move the bishop so the rook gives check — and win the queen.", fen: "q3k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1", solutions: ["e4a8", "e4b7", "e4c6", "e4d5"] },
      { title: "The skewer", text: "A skewer attacks a valuable piece that must move, exposing a piece behind it. Check the king so you win the queen.", fen: "7q/8/8/7k/8/8/4K3/R7 w - - 0 1", solutions: ["a1h1"] },
    ],
  },
  {
    id: "openings",
    title: "Opening principles",
    blurb: "Center, development and king safety, the three rules of the opening.",
    steps: [
      { title: "Fight for the center", text: "Pawns in the center give your pieces room. Play a central pawn two squares: e4 or d4.", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", solutions: ["e2e4", "d2d4"] },
      { title: "Develop a knight", text: "Black just took a share of the center. Bring a knight out where it attacks something. Which knight move hits the e5 pawn?", fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", solutions: ["g1f3"], wrong: { b1c3: "Nc3 is fine, but Nf3 develops *and* attacks e5. Look for that one." } },
      { title: "Develop the bishop", text: "Aim a bishop at the enemy king's weak spot. Which bishop move targets f7?", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", solutions: ["f1c4"], wrong: { f1b5: "Bb5 is the Ruy Lopez, also a good move. Here, find the bishop move aimed at f7." } },
      { title: "Castle early", text: "Your king is still in the center. Tuck it away and bring a rook toward the action: castle kingside.", fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", solutions: ["e1g1"] },
      { title: "Don't rush the queen", text: "White brought the queen out on move 2 and Black ignored it to develop. Don't spend more tempi on the queen: bring a knight out, which also supports the attack on e5.", fen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3", solutions: ["g1f3"] },
    ],
  },
  {
    id: "endgames",
    title: "Endgame essentials",
    blurb: "Avoid stalemate, finish the rook mate, and escort a pawn home.",
    steps: [
      { title: "Beware stalemate!", text: "With a huge material edge, the danger is stalemating the enemy king. Qg6 would leave Black with no legal move (a draw). Find the checkmate instead.", fen: "7k/5K2/8/8/8/8/8/6Q1 w - - 0 1", solutions: ["g1g7"], mate: true, wrong: { g1g6: "That's stalemate: Black has no legal moves, so the game is a draw!" } },
      { title: "Rook and king mate", text: "Your king has cut off the black king. Finish with the rook.", fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1", solutions: ["h1h8"], mate: true },
      { title: "Key squares: pawn on e5", text: "Your king in front of the pawn on the 6th rank wins whatever the opponent does. But the wrong king move throws it away. Step aside to f6 or d6 so the pawn can advance.", fen: "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1", solutions: ["e6f6", "e6d6"], wrong: { e6d5: "Backing off lets Black's king hold the draw. Keep your king ahead of the pawn!" } },
      { title: "Key squares: the g-pawn", text: "Same idea with a rook's-edge pawn on g5: your king on g6 is in front of the pawn. Step to f6 or h6 and the pawn promotes.", fen: "6k1/8/6K1/6P1/8/8/8/8 w - - 0 1", solutions: ["g6f6", "g6h6"], wrong: { g6f5: "Stepping back lets the black king take the key square — a draw." } },
    ],
  },
];
