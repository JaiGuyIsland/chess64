import { createGame, type Variant } from "@chess64/chess-core";
import type { BotLevel } from "./bots";

export { BOTS, type BotLevel } from "./bots";

export interface EvalResult {
  /** Centipawns from the side-to-move's point of view. */
  cp?: number;
  mate?: number;
  depth: number;
  pv: string[];
  best: string;
}

export interface GoOptions {
  depth?: number;
  movetime?: number;
  skill?: number; // 0..20, undefined = full strength
  chess960?: boolean;
}

/** Thin promise-based UCI wrapper around Stockfish running in a Web Worker. Requests are serialized. */
export class Engine {
  private worker: Worker;
  private ready: Promise<void>;
  private chain: Promise<unknown> = Promise.resolve();
  private listener: ((line: string) => void) | null = null;

  constructor() {
    this.worker = new Worker(new URL("stockfish/stockfish-19-lite-single.js", document.baseURI));
    this.worker.onmessage = (ev) => this.listener?.(String(ev.data));
    this.ready = this.handshake();
  }

  private handshake(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.worker.onerror = (e) => reject(new Error("Stockfish failed to load: " + e.message));
      this.listener = (line) => {
        if (line.startsWith("uciok")) this.worker.postMessage("isready");
        if (line.startsWith("readyok")) {
          this.listener = null;
          resolve();
        }
      };
      this.worker.postMessage("uci");
    });
  }

  /** Abort the search that is currently running (its promise resolves with what was found so far). */
  stop() {
    this.worker.postMessage("stop");
  }

  go(fen: string, opts: GoOptions = {}): Promise<EvalResult> {
    const run = async (): Promise<EvalResult> => {
      await this.ready;
      return new Promise((resolve) => {
        let last: EvalResult = { depth: 0, pv: [], best: "" };
        this.listener = (line) => {
          if (line.startsWith("info") && line.includes(" score ")) {
            const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
            const cp = /score cp (-?\d+)/.exec(line)?.[1];
            const mate = /score mate (-?\d+)/.exec(line)?.[1];
            const pv = / pv (.+)$/.exec(line)?.[1]?.split(" ") ?? last.pv;
            last = { depth, cp: cp !== undefined ? Number(cp) : undefined, mate: mate !== undefined ? Number(mate) : undefined, pv, best: pv[0] ?? last.best };
          } else if (line.startsWith("bestmove")) {
            const best = line.split(" ")[1] ?? "";
            this.listener = null;
            resolve({ ...last, best: best === "(none)" ? "" : best });
          }
        };
        const skill = opts.skill;
        this.worker.postMessage(`setoption name Skill Level value ${skill ?? 20}`);
        this.worker.postMessage(`setoption name UCI_Chess960 value ${opts.chess960 ? "true" : "false"}`);
        this.worker.postMessage(`position fen ${fen}`);
        const limit = opts.movetime ? `movetime ${opts.movetime}` : `depth ${opts.depth ?? 12}`;
        this.worker.postMessage(`go ${limit}`);
      });
    };
    const p = this.chain.then(run, run);
    this.chain = p.catch(() => undefined);
    return p;
  }
}

let shared: Engine | null = null;
export function getEngine(): Engine {
  return (shared ??= new Engine());
}

export async function botMove(fen: string, bot: BotLevel, variant: Variant = "standard"): Promise<string> {
  const game = createGame(variant, fen);
  const legal = game.moves({ verbose: true });
  if (legal.length === 0) return "";
  if (Math.random() < bot.blunder) {
    const m = legal[Math.floor(Math.random() * legal.length)];
    return m.from + m.to + (m.promotion ?? "");
  }
  const r = await getEngine().go(fen, { depth: bot.depth, skill: bot.skill, chess960: variant === "chess960" });
  return r.best;
}
