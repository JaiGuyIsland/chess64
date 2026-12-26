import { useEffect, useMemo, useRef, useState } from "react";
import { gameStatus, legalDests, needsPromotion, random960Fen, replayGame, toColor, validatePosition, type ChessLike, type Variant } from "@chess64/chess-core";
import { PRESETS, START } from "../lib/positions";
import { TournamentPage } from "./Tournament";
import { Board } from "../components/Board";
import { Clock } from "../components/Clock";
import { MoveList } from "../components/MoveList";
import { Promotion } from "../components/Promotion";
import { BOTS, botMove, getEngine, type BotLevel } from "../lib/engine";
import { applyRating, getData, ratingKeyForTime, saveGame, useData } from "../lib/store";
import { moveSound, playSound } from "../lib/sound";
import { Confetti } from "../components/Confetti";
import { go } from "../lib/router";

const TIME_CONTROLS: [string, number, number][] = [
  ["1+0", 1, 0], ["3+0", 3, 0], ["3+2", 3, 2], ["5+0", 5, 0], ["10+0", 10, 0], ["15+10", 15, 10], ["30+0", 30, 0], ["Unlimited", 0, 0],
];

export interface Config { onResult?: (r: "win" | "draw" | "loss") => void; noTakeback?: boolean; exitLabel?: string; fen?: string; variant: Variant; nonce: number; bot: BotLevel; color: "white" | "black"; tc: [string, number, number]; rated: boolean }
interface Outcome { result: "1-0" | "0-1" | "1/2-1/2"; reason: string; delta?: number; id: string }

function replay(sans: string[], fen?: string, variant: Variant = "standard"): ChessLike {
  return replayGame(variant, sans, fen);
}

export function PlayPage({ fen }: { fen?: string }) {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [tab, setTab] = useState<"quick" | "tournament">("quick");
  const [busy, setBusy] = useState(false); // a tournament game is in progress
  if (cfg) return <GameView key={cfg.nonce} cfg={cfg} onExit={() => setCfg(null)} />;
  return (
    <>
      {!busy && (
        <div className="controls" style={{ marginBottom: 14 }}>
          <button className={`btn ${tab === "quick" ? "primary" : ""}`} onClick={() => setTab("quick")}>Quick game</button>
          <button className={`btn ${tab === "tournament" ? "primary" : ""}`} onClick={() => setTab("tournament")}>Tournament</button>
        </div>
      )}
      {tab === "quick" ? <Setup initialFen={fen} onStart={setCfg} /> : <TournamentPage onBusy={setBusy} />}
    </>
  );
}

function Setup({ onStart, initialFen }: { onStart: (c: Config) => void; initialFen?: string }) {
  const data = useData();
  const [botId, setBotId] = useState(3);
  const [color, setColor] = useState<"white" | "black" | "random">("white");
  const [tcIdx, setTcIdx] = useState(4);
  const [rated, setRated] = useState(true);
  const [fen, setFen] = useState<string | undefined>(() => (initialFen && validatePosition(initialFen).ok ? initialFen : undefined));
  const [is960, setIs960] = useState(false);
  const tc = TIME_CONTROLS[tcIdx];
  const unlimited = tc[1] === 0 || !!fen;
  const unrated = unlimited || is960;
  const preset = PRESETS.find((p) => p.fen === fen);
  return (
    <div className="side" style={{ maxWidth: 720 }}>
      <h2>Play vs. computer</h2>
      <div className="grid">
        {BOTS.map((b) => (
          <button key={b.id} className={`card ${b.id === botId ? "sel" : ""}`} onClick={() => setBotId(b.id)}>
            <b>{b.name}</b>
            <div className="muted">~{b.elo}</div>
          </button>
        ))}
      </div>
      <div className="panel">
        <div className="muted">Starting position</div>
        <div className="controls" style={{ margin: "6px 0" }}>
          <select
            value={is960 ? "960" : preset ? preset.id : fen ? "custom" : "standard"}
            onChange={(e) => {
              const v = e.target.value;
              setIs960(v === "960");
              if (v === "standard" || v === "960") setFen(undefined);
              else if (v !== "custom") setFen(PRESETS.find((p) => p.id === v)!.fen);
            }}
          >
            <option value="standard">Standard game</option>
            <option value="960">Chess960 (random start)</option>
            {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            {fen && !preset && <option value="custom">Custom position</option>}
          </select>
          <button className="btn" onClick={() => go(`editor/${encodeURIComponent(fen ?? START)}`)}>Edit position…</button>
        </div>
        {preset && <div className="muted">{preset.note}</div>}
        {is960 && <div className="muted">A random back rank, same rules. To castle, drag your king onto your rook. Chess960 games are unrated.</div>}
        {fen && <div className="muted">Games from a custom position are unrated and untimed.</div>}
      </div>
      <div className="panel">
        <div className="muted">Time control</div>
        <div className="controls" style={{ margin: "6px 0 12px" }}>
          {TIME_CONTROLS.map((t, i) => (
            <button key={t[0]} className={`btn ${i === tcIdx ? "primary" : ""}`} onClick={() => setTcIdx(i)}>{t[0]}</button>
          ))}
        </div>
        <div className="muted">Play as</div>
        <div className="controls" style={{ margin: "6px 0 12px" }}>
          {(["white", "black", "random"] as const).map((c) => (
            <button key={c} className={`btn ${c === color ? "primary" : ""}`} onClick={() => setColor(c)}>{c}</button>
          ))}
        </div>
        <label>
          <input type="checkbox" checked={rated && !unrated} disabled={unrated} onChange={(e) => setRated(e.target.checked)} /> Rated
          {!unrated && <span className="muted"> ({ratingKeyForTime(tc[1], tc[2])}: {Math.round(data.ratings[ratingKeyForTime(tc[1], tc[2])].rating)})</span>}
        </label>
      </div>
      <button
        className="btn primary"
        onClick={() => onStart({ fen: is960 ? random960Fen() : fen, variant: is960 ? "chess960" : "standard", nonce: Date.now(), bot: BOTS.find((b) => b.id === botId)!, color: color === "random" ? (Math.random() < 0.5 ? "white" : "black") : color, tc: fen ? TIME_CONTROLS[TIME_CONTROLS.length - 1] : tc, rated: rated && !unrated })}
      >
        Start game
      </button>
    </div>
  );
}

export function GameView({ cfg, onExit }: { cfg: Config; onExit: () => void }) {
  const { bot, color: userColor, tc, rated } = cfg;
  const rp = (list: string[]) => replay(list, cfg.fen, cfg.variant);
  const [sans, setSans] = useState<string[]>([]);
  const [ply, setPly] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const [boardKey, setBoardKey] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [note, setNote] = useState("");
  const base = tc[1] * 60 * 1000;
  const inc = tc[2] * 1000;
  const [clocks, setClocks] = useState<[number, number]>([base, base]); // white, black
  const timed = base > 0;

  const sansRef = useRef(sans);
  sansRef.current = sans;
  const outcomeRef = useRef(outcome);
  outcomeRef.current = outcome;
  const gameId = useRef(String(Date.now()));

  const game = useMemo(() => rp(sans.slice(0, ply)), [sans, ply]);
  const live = rp(sans);
  const atEnd = ply === sans.length;
  const userTurn = toColor(live.turn()) === userColor;
  const history = game.history({ verbose: true });
  const last = history[history.length - 1];

  function finish(result: Outcome["result"], reason: string, finalSans: string[]) {
    if (outcomeRef.current) return;
    const userScore = result === "1/2-1/2" ? 0.5 : (result === "1-0") === (userColor === "white") ? 1 : 0;
    let delta: number | undefined;
    const ratingKey = rated ? ratingKeyForTime(tc[1], tc[2]) : undefined;
    // Games under 4 plies aren't rated (stops rating farming by abandoning at move 1).
    if (ratingKey && finalSans.length >= 4) delta = applyRating(ratingKey, bot.elo, userScore);
    const g = rp(finalSans);
    g.setHeader("White", userColor === "white" ? getData().name : bot.name);
    g.setHeader("Black", userColor === "black" ? getData().name : bot.name);
    g.setHeader("Result", result);
    const o: Outcome = { result, reason, delta, id: gameId.current };
    saveGame({
      id: gameId.current, date: Date.now(), pgn: g.pgn(), result, reason, userColor, botName: bot.name, botElo: bot.elo,
      timeLabel: tc[0], rated: !!ratingKey && finalSans.length >= 4, ratingKey, ratingDelta: delta,
      variant: cfg.variant === "chess960" ? "chess960" : undefined,
    });
    setOutcome(o);
    cfg.onResult?.(userScore === 1 ? "win" : userScore === 0 ? "loss" : "draw");
    setTimeout(() => playSound(userScore === 1 ? "win" : userScore === 0 ? "lose" : "draw"), 300);
  }

  function commit(uci: string) {
    const g = rp(sansRef.current);
    let m;
    try {
      m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    } catch {
      return;
    }
    const next = [...sansRef.current, m.san];
    setSans(next);
    setPly(next.length);
    moveSound(m.san);
    if (timed) setClocks((c) => (m.color === "w" ? [c[0] + inc, c[1]] : [c[0], c[1] + inc]));
    const st = gameStatus(g);
    if (st.over) finish(st.result, st.reason, next);
  }

  useEffect(() => playSound("start"), []);

  // Tick once per second when the user's clock is under 10 seconds
  const lowSecond = timed && !outcome && sans.length >= 2 ? Math.ceil(clocks[userColor === "white" ? 0 : 1] / 1000) : 99;
  useEffect(() => {
    if (lowSecond <= 10 && lowSecond > 0 && userTurn) playSound("tick");
  }, [lowSecond, userTurn]);

  // Bot replies
  useEffect(() => {
    if (outcome || userTurn || live.isGameOver()) return;
    let cancelled = false;
    setThinking(true);
    const started = performance.now();
    botMove(live.fen(), bot, cfg.variant).then(async (uci) => {
      const wait = Math.max(0, 350 - (performance.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      if (cancelled || outcomeRef.current) return;
      setThinking(false);
      if (uci) commit(uci);
    });
    return () => {
      cancelled = true;
      setThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sans.length, outcome]);

  // Clock ticking: a side's clock runs on its turn once each side has moved.
  useEffect(() => {
    if (!timed || outcome) return;
    let prev = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - prev;
      prev = now;
      const n = sansRef.current.length;
      if (n < 2) return;
      const idx = n % 2; // 0 = white to move
      setClocks((c) => {
        const next: [number, number] = [c[0], c[1]];
        next[idx] = Math.max(0, next[idx] - dt);
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [timed, outcome]);

  useEffect(() => {
    if (!timed || outcomeRef.current) return;
    if (clocks[0] <= 0) finish("0-1", "time", sansRef.current);
    else if (clocks[1] <= 0) finish("1-0", "time", sansRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clocks]);

  function onBoardMove(from: string, to: string) {
    // A premove is only checked for piece geometry by the board, so make sure it is truly legal now.
    if (!live.moves({ verbose: true }).some((m) => m.from === from && m.to === to)) {
      setBoardKey((k) => k + 1);
      return;
    }
    if (needsPromotion(live, from, to)) setPending({ from, to });
    else commit(from + to);
  }

  function takeback() {
    if (!userTurn || outcomeRef.current || sansRef.current.length < 2 || thinking) return;
    const n = sansRef.current.slice(0, -2);
    setSans(n);
    setPly(n.length);
    setNote("");
    playSound("move");
  }

  function resign() {
    finish(userColor === "white" ? "0-1" : "1-0", "resignation", sansRef.current);
  }

  async function offerDraw() {
    setNote("Bot is thinking about your draw offer…");
    getEngine().stop();
    const r = await getEngine().go(live.fen(), { depth: 8, chess960: cfg.variant === "chess960" });
    const cpUser = ((r.mate !== undefined ? (r.mate > 0 ? 1000 : -1000) : r.cp ?? 0) * (userTurn ? 1 : -1));
    // Bot accepts when it isn't better by much (its eval ≤ +0.30 and the position is roughly level or worse for it).
    if (-cpUser <= 30 && sansRef.current.length >= (cfg.fen ? 6 : 20)) finish("1/2-1/2", "agreement", sansRef.current);
    else setNote(sansRef.current.length < (cfg.fen ? 6 : 20) ? "The bot declines: too early for a draw." : "The bot declines your draw offer.");
  }

  const status = outcome
    ? ""
    : `${toColor(live.turn()) === "white" ? "White" : "Black"} to move${live.inCheck() ? " (check)" : ""}${thinking ? " — bot is thinking…" : ""}`;
  const orientation = userColor;
  const oppColor = userColor === "white" ? "black" : "white";
  const clockOf = (c: "white" | "black") => (timed ? clocks[c === "white" ? 0 : 1] : null);
  const over = !!outcome;

  const userWon = !!outcome && outcome.result !== "1/2-1/2" && (outcome.result === "1-0") === (userColor === "white");
  return (
    <div className="layout">
      {userWon && <Confetti />}
      <div className="board-col">
        <Clock label={`${bot.name} (~${bot.elo})`} ms={clockOf(oppColor)} active={!over && toColor(live.turn()) === oppColor && sans.length >= 2} />
        <div className={`board-wrap ${userWon ? "glow-win" : ""}`}>
          <Board
            key={boardKey}
            fen={game.fen()}
            turnColor={toColor(game.turn())}
            dests={atEnd && userTurn && !over ? legalDests(game) : undefined}
            check={game.inCheck()}
            lastMove={last ? [last.from, last.to] : undefined}
            orientation={orientation}
            onMove={onBoardMove}
            premove={!over && atEnd}
          />
        </div>
        <Clock label={getData().name} ms={clockOf(userColor)} active={!over && toColor(live.turn()) === userColor && sans.length >= 2} />
      </div>
      <div className="side">
        {outcome ? (
          <div className={`banner ${outcome.result === "1/2-1/2" ? "info" : (outcome.result === "1-0") === (userColor === "white") ? "good" : "bad"}`}>
            {outcome.result === "1/2-1/2" ? "Draw" : (outcome.result === "1-0") === (userColor === "white") ? "You won!" : "You lost"} by {outcome.reason} ({outcome.result})
            {outcome.delta !== undefined && <div>Rating {outcome.delta >= 0 ? "+" : ""}{outcome.delta}</div>}
          </div>
        ) : (
          <div className="panel">{status}</div>
        )}
        {note && !outcome && <div className="muted">{note}</div>}
        <MoveList sans={sans} ply={ply} onSelect={setPly} />
        {!over && <div className="muted">Tip: move while the opponent is thinking to queue a premove. Right-click and drag to draw arrows.</div>}
        <div className="controls">
          <button className="btn" onClick={() => setPly(Math.max(0, ply - 1))}>◀</button>
          <button className="btn" onClick={() => setPly(Math.min(sans.length, ply + 1))}>▶</button>
          <button className="btn" onClick={() => setPly(sans.length)}>⏭</button>
        </div>
        {!over ? (
          <div className="controls">
            <button className="btn danger" onClick={resign}>Resign</button>
            <button className="btn" onClick={offerDraw}>Offer draw</button>
            {!rated && !cfg.noTakeback && <button className="btn" disabled={!userTurn || thinking || sans.length < 2} onClick={takeback}>Takeback</button>}
          </div>
        ) : (
          <div className="controls">
            <button className="btn primary" onClick={() => go(`analysis/${outcome.id}`)}>Analyze game</button>
            <button className="btn" onClick={onExit}>{cfg.exitLabel ?? "New game"}</button>
          </div>
        )}
      </div>
      {pending && (
        <Promotion
          onPick={(p) => {
            const { from, to } = pending;
            setPending(null);
            commit(from + to + p);
          }}
          onCancel={() => {
            setPending(null);
            setBoardKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
