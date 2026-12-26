import { Chess as CO } from "chessops/chess";
import { makeFen, parseFen } from "chessops/fen";
import { makeSan, makeSanAndPlay, parseSan } from "chessops/san";
import { charToRole, makeSquare, parseSquare, roleToChar } from "chessops/util";
import type { NormalMove } from "chessops/types";

/** The subset of the chess.js API the app relies on, so standard games and Chess960 games are interchangeable. */
export interface MoveLike {
  from: string;
  to: string;
  san: string;
  color: "w" | "b";
  captured?: string;
  promotion?: string;
}

export interface ChessLike {
  fen(): string;
  turn(): "w" | "b";
  inCheck(): boolean;
  isGameOver(): boolean;
  isCheckmate(): boolean;
  isStalemate(): boolean;
  isInsufficientMaterial(): boolean;
  isThreefoldRepetition(): boolean;
  isDraw(): boolean;
  moves(opts: { verbose: true }): MoveLike[];
  move(m: string | { from: string; to: string; promotion?: string }): MoveLike;
  history(): string[];
  history(opts: { verbose: true }): MoveLike[];
  pgn(): string;
  setHeader(key: string, value: string): unknown;
}

const PROMOS = ["queen", "rook", "bishop", "knight"] as const;

/** A random Chess960 back rank: bishops on opposite colors, king between the rooks. */
export function random960Fen(rng: () => number = Math.random): string {
  const rank: string[] = Array(8).fill("");
  const pick = <T,>(arr: T[]) => arr.splice(Math.floor(rng() * arr.length), 1)[0];
  rank[pick([0, 2, 4, 6])] = "b"; // dark squares
  rank[pick([1, 3, 5, 7])] = "b"; // light squares
  const free = () => rank.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  rank[pick(free())] = "q";
  rank[pick(free())] = "n";
  rank[pick(free())] = "n";
  const [a, b, c] = free();
  rank[a] = "r";
  rank[b] = "k";
  rank[c] = "r";
  const back = rank.join("");
  return `${back}/pppppppp/8/8/8/8/PPPPPPPP/${back.toUpperCase()} w KQkq - 0 1`;
}

const stripCounters = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

export class Game960 implements ChessLike {
  private pos: CO;
  private startFen: string;
  private list: MoveLike[] = [];
  private seen: string[];
  private headers: Record<string, string> = {};

  constructor(fen?: string) {
    const f = fen ?? random960Fen();
    const setup = parseFen(f);
    if (setup.isErr) throw new Error("Invalid FEN");
    const pos = CO.fromSetup(setup.value);
    if (pos.isErr) throw new Error("Invalid position");
    this.pos = pos.value;
    this.startFen = this.fen();
    this.seen = [stripCounters(this.startFen)];
  }

  fen() {
    return makeFen(this.pos.toSetup());
  }
  turn(): "w" | "b" {
    return this.pos.turn === "white" ? "w" : "b";
  }
  inCheck() {
    return this.pos.isCheck();
  }
  isCheckmate() {
    return this.pos.isCheckmate();
  }
  isStalemate() {
    return this.pos.isStalemate();
  }
  isInsufficientMaterial() {
    return this.pos.isInsufficientMaterial();
  }
  isThreefoldRepetition() {
    const key = stripCounters(this.fen());
    return this.seen.filter((k) => k === key).length >= 3;
  }
  isDraw() {
    return this.pos.halfmoves >= 100 || this.isStalemate() || this.isInsufficientMaterial() || this.isThreefoldRepetition();
  }
  isGameOver() {
    return this.pos.isEnd() || this.isDraw();
  }

  moves(_opts: { verbose: true }): MoveLike[] {
    const out: MoveLike[] = [];
    const color = this.turn();
    for (const [from, tos] of this.pos.allDests()) {
      for (const to of tos) {
        const piece = this.pos.board.get(from);
        const isPromo = piece?.role === "pawn" && (to < 8 || to >= 56);
        const variants: (NormalMove["promotion"] | undefined)[] = isPromo ? [...PROMOS] : [undefined];
        for (const promotion of variants) {
          const m: NormalMove = { from, to, promotion };
          const target = this.pos.board.get(to);
          out.push({
            from: makeSquare(from),
            to: makeSquare(to),
            san: makeSan(this.pos, m),
            color,
            promotion: promotion ? roleToChar(promotion) : undefined,
            captured: target && target.color !== this.pos.turn ? roleToChar(target.role) : undefined,
          });
        }
      }
    }
    return out;
  }

  move(m: string | { from: string; to: string; promotion?: string }): MoveLike {
    const color = this.turn();
    let move: NormalMove | undefined;
    if (typeof m === "string") {
      move = parseSan(this.pos, m) as NormalMove | undefined;
    } else {
      const from = parseSquare(m.from);
      const to = parseSquare(m.to);
      if (from !== undefined && to !== undefined) {
        const piece = this.pos.board.get(from);
        const isPromo = piece?.role === "pawn" && (to < 8 || to >= 56);
        move = { from, to, promotion: isPromo ? charToRole(m.promotion ?? "q") : undefined };
      }
    }
    if (!move || !this.pos.isLegal(move)) throw new Error("Illegal move: " + JSON.stringify(m));
    const target = this.pos.board.get(move.to);
    const captured = target && target.color !== this.pos.turn ? roleToChar(target.role) : undefined;
    const san = makeSanAndPlay(this.pos, move);
    const info: MoveLike = {
      from: makeSquare(move.from),
      to: makeSquare(move.to),
      san,
      color,
      captured,
      promotion: move.promotion ? roleToChar(move.promotion) : undefined,
    };
    this.list.push(info);
    this.seen.push(stripCounters(this.fen()));
    return info;
  }

  history(): string[];
  history(opts: { verbose: true }): MoveLike[];
  history(opts?: { verbose: true }): string[] | MoveLike[] {
    return opts?.verbose ? [...this.list] : this.list.map((m) => m.san);
  }

  setHeader(key: string, value: string) {
    this.headers[key] = value;
  }

  getHeaders() {
    return { Variant: "Chess960", SetUp: "1", FEN: this.startFen, ...this.headers };
  }

  pgn(): string {
    const head = Object.entries(this.getHeaders()).map(([k, v]) => `[${k} "${v}"]`).join("\n");
    const startsBlack = this.startFen.split(" ")[1] === "b";
    let n = startsBlack ? 1 : 1;
    const parts: string[] = [];
    this.list.forEach((m, i) => {
      if (m.color === "w") parts.push(`${n}. ${m.san}`);
      else {
        parts.push(i === 0 ? `${n}... ${m.san}` : m.san);
        n++;
      }
    });
    return `${head}\n\n${parts.join(" ")} ${this.headers.Result ?? "*"}`.trim();
  }
}

/** Parse a Chess960 PGN written by Game960.pgn(). Returns null if anything is off. */
export function loadPgn960(pgn: string): Game960 | null {
  const fen = /\[FEN "([^"]+)"\]/.exec(pgn)?.[1];
  if (!fen) return null;
  let game: Game960;
  try {
    game = new Game960(fen);
  } catch {
    return null;
  }
  const body = pgn.replace(/\[[^\]]*\]/g, "").replace(/\{[^}]*\}/g, "").replace(/\([^)]*\)/g, "");
  const tokens = body.split(/\s+/).filter(Boolean).filter((t) => !/^\d+\.+$/.test(t) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
  for (const t of tokens) {
    try {
      game.move(t.replace(/^\d+\.+/, ""));
    } catch {
      return null;
    }
  }
  const result = /\[Result "([^"]+)"\]/.exec(pgn)?.[1];
  if (result) game.setHeader("Result", result);
  return game;
}
