export interface Preset { id: string; name: string; fen: string; note: string }

export const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const PRESETS: Preset[] = [
  { id: "kq", name: "King + Queen vs King", fen: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1", note: "Practice the basic queen mate. Watch out for stalemate!" },
  { id: "kr", name: "King + Rook vs King", fen: "8/8/8/4k3/8/8/8/3RK3 w - - 0 1", note: "Drive the king to the edge with the rook." },
  { id: "kp", name: "King + Pawn: key squares", fen: "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1", note: "Win by stepping aside with the king (Kf6 or Kd6)." },
  { id: "lucena", name: "Lucena position", fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1", note: "A famous winning rook endgame: build the 'bridge'." },
  { id: "queenodds", name: "Queen odds (handicap)", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1", note: "White starts without the queen. Can you still win?" },
  { id: "knightodds", name: "Knight odds (handicap)", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1", note: "White starts without the b1 knight." },
];
