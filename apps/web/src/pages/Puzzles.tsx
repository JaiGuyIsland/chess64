import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Chess, checkSolverMove, legalDests, needsPromotion, puzzleStart, toColor, uciToMove, type Puzzle, type Square } from "@chess64/chess-core";
import { Board } from "../components/Board";
import { Confetti } from "../components/Confetti";
import { Promotion } from "../components/Promotion";
import { dailyPuzzle, dailyStreak, todayKey } from "../lib/daily";
import { pickPuzzle } from "../lib/puzzleData";
import { moveSound, playSound } from "../lib/sound";
import { applyRating, getData, update, useData } from "../lib/store";

const THEMES = ["any", "mateIn1", "mateIn2", "fork", "pin", "skewer", "hangingPiece", "backRankMate", "discoveredAttack", "endgame", "opening", "sacrifice", "short", "long"];

type Mode = "train" | "daily" | "rush";
type State = "waiting" | "solving" | "wrong" | "solved" | "lost";

export function PuzzlesPage() {
  const [mode, setMode] = useState<Mode>("train");
  return (
    <>
      <div className="controls" style={{ marginBottom: 14 }}>
        {(["train", "daily", "rush"] as const).map((m) => (
          <button key={m} className={`btn ${m === mode ? "primary" : ""}`} onClick={() => setMode(m)}>
            {m === "train" ? "Train" : m === "daily" ? "Daily puzzle" : "Puzzle Rush"}
          </button>
        ))}
      </div>
      {mode === "train" && <TrainView />}
      {mode === "daily" && <DailyView />}
      {mode === "rush" && <RushView />}
    </>
  );
}

/* ------------------------------------------------------------------ Train */

function TrainView() {
  const data = useData();
  const [theme, setTheme] = useState("any");
  const [puzzle, setPuzzle] = useState<Puzzle>(() => pickPuzzle(getData().ratings.puzzle.rating, { exclude: new Set(getData().solvedPuzzles) }));
  const [streak, setStreak] = useState(0);
  const next = (t = theme) =>
    setPuzzle(pickPuzzle(getData().ratings.puzzle.rating, { theme: t, exclude: new Set(getData().solvedPuzzles), skip: puzzle.id }));
  return (
    <PuzzleView
      key={puzzle.id}
      puzzle={puzzle}
      rated
      onFinish={(ok) => {
        setStreak((s) => (ok ? s + 1 : 0));
        if (ok) update((d) => ({ ...d, puzzleStreakBest: Math.max(d.puzzleStreakBest, streak + 1) }));
      }}
      stats={
        <>
          <Stat label="Streak" value={streak} sub={`best ${data.puzzleStreakBest}`} />
        </>
      }
      footer={({ state }) => (
        <>
          <label className="muted">
            Theme:{" "}
            <select value={theme} onChange={(e) => { setTheme(e.target.value); next(e.target.value); }}>
              {THEMES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <button className="btn primary" disabled={state === "waiting"} onClick={() => next()}>{state === "solved" ? "Next puzzle" : "Skip"}</button>
        </>
      )}
    />
  );
}

/* ------------------------------------------------------------------ Daily */

function DailyView() {
  const data = useData();
  const key = todayKey();
  const puzzle = useMemo(() => dailyPuzzle(key), [key]);
  const done = data.dailyDone.includes(key);
  const streak = dailyStreak(data.dailyDone);
  return (
    <PuzzleView
      key={key}
      puzzle={puzzle}
      rated={!done}
      onSolved={() => update((d) => (d.dailyDone.includes(key) ? d : { ...d, dailyDone: [...d.dailyDone, key] }))}
      stats={<Stat label="Daily streak" value={`${streak} 🔥`} sub={done ? "done today ✓" : "not solved yet"} />}
      footer={() => <div className="muted">{done ? "You've solved today's puzzle. Come back tomorrow for a new one!" : `Puzzle of the day — ${key}. Same puzzle for everyone.`}</div>}
    />
  );
}

/* ------------------------------------------------------------------- Rush */

const RUSH_MS = 180_000;

function RushView() {
  const data = useData();
  const [phase, setPhase] = useState<"ready" | "run" | "over">("ready");
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(RUSH_MS);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const scoreRef = useRef(0);
  const strikesRef = useRef(0);
  const seen = useRef(new Set<string>());
  const [newBest, setNewBest] = useState(false);

  const nextPuzzle = () => {
    const p = pickPuzzle(Math.min(2400, 500 + scoreRef.current * 120), { exclude: seen.current });
    seen.current.add(p.id);
    setPuzzle(p);
  };

  function start() {
    scoreRef.current = 0;
    strikesRef.current = 0;
    seen.current = new Set();
    setScore(0);
    setStrikes(0);
    setTimeLeft(RUSH_MS);
    setNewBest(false);
    setPhase("run");
    nextPuzzle();
    playSound("start");
  }

  const end = () => {
    setPhase("over");
    const best = getData().rushBest;
    if (scoreRef.current > best) {
      setNewBest(true);
      update((d) => ({ ...d, rushBest: scoreRef.current }));
    }
    playSound(scoreRef.current > 0 ? "win" : "lose");
  };

  useEffect(() => {
    if (phase !== "run") return;
    const id = setInterval(() => setTimeLeft((t) => t - 200), 200);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (phase === "run" && timeLeft <= 0) end();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase]);

  function onFinish(ok: boolean) {
    if (ok) {
      scoreRef.current++;
      setScore(scoreRef.current);
    } else {
      strikesRef.current++;
      setStrikes(strikesRef.current);
    }
    setTimeout(() => {
      if (strikesRef.current >= 3) end();
      else nextPuzzle();
    }, ok ? 350 : 900);
  }

  if (phase === "ready") {
    return (
      <div className="side" style={{ maxWidth: 560 }}>
        <h2>Puzzle Rush</h2>
        <div className="panel">
          Solve as many puzzles as you can in <b>3 minutes</b>. Puzzles get harder as you go. Three wrong moves and the run is over.
          <div className="muted" style={{ marginTop: 8 }}>Your best: {data.rushBest}</div>
        </div>
        <button className="btn primary" onClick={start}>Start rush</button>
      </div>
    );
  }
  if (phase === "over") {
    return (
      <div className="side" style={{ maxWidth: 560 }}>
        {newBest && <Confetti />}
        <h2>Rush over</h2>
        <div className="stats">
          <div className="panel"><div className="muted">Score</div><div className="stat">{score}</div></div>
          <div className="panel"><div className="muted">Best</div><div className="stat">{Math.max(score, data.rushBest)}</div></div>
        </div>
        {newBest && <div className="banner good">New personal best! 🎉</div>}
        <button className="btn primary" onClick={start}>Play again</button>
      </div>
    );
  }
  const secs = Math.max(0, Math.ceil(timeLeft / 1000));
  return (
    <PuzzleView
      key={puzzle!.id}
      puzzle={puzzle!}
      rated={false}
      rush
      onFinish={onFinish}
      stats={
        <>
          <Stat label="Score" value={score} />
          <Stat label="Strikes" value={"✖".repeat(strikes) + "·".repeat(3 - strikes)} />
        </>
      }
      footer={() => (
        <>
          <div className="rushbar"><div style={{ width: `${Math.max(0, (timeLeft / RUSH_MS) * 100)}%` }} /></div>
          <div className={`stat ${secs <= 15 ? "lowtext" : ""}`}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</div>
          <button className="btn danger" onClick={end}>End run</button>
        </>
      )}
    />
  );
}

/* ------------------------------------------------------------ Puzzle view */

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="panel">
      <div className="muted">{label}</div>
      <div className="stat">{value}</div>
      {sub && <div className="muted">{sub}</div>}
    </div>
  );
}

interface PuzzleViewProps {
  puzzle: Puzzle;
  /** Whether this attempt changes the puzzle rating. */
  rated: boolean;
  /** Rush rules: no retries, no hints, a wrong move ends the puzzle. */
  rush?: boolean;
  /** Called once per puzzle with whether it was solved cleanly. */
  onFinish?: (ok: boolean) => void;
  /** Called when the puzzle is eventually solved (even after mistakes). */
  onSolved?: () => void;
  stats?: ReactNode;
  footer: (s: { state: State; failed: boolean }) => ReactNode;
}

function PuzzleView({ puzzle, rated, rush, onFinish, onSolved, stats, footer }: PuzzleViewProps) {
  const data = useData();
  const start = useMemo(() => puzzleStart(puzzle), [puzzle]);
  const [fen, setFen] = useState(puzzle.fen);
  const [lastMove, setLastMove] = useState<[string, string] | undefined>();
  const [idx, setIdx] = useState(1);
  const [state, setState] = useState<State>("waiting");
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState<string | undefined>();
  const [arrow, setArrow] = useState<{ from: string; to: string }[]>([]);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const [boardKey, setBoardKey] = useState(0);
  const [delta, setDelta] = useState<number | null>(null);
  const game = useRef(new Chess(puzzle.fen));
  const finished = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const m = uciToMove(puzzle.moves[0]);
      const mv = game.current.move(m);
      moveSound(mv.san);
      setFen(game.current.fen());
      setLastMove([m.from, m.to]);
      setState("solving");
    }, rush ? 250 : 500);
    return () => clearTimeout(t);
  }, [puzzle, rush]);

  function finish(ok: boolean) {
    if (finished.current) return;
    finished.current = true;
    if (rated) setDelta(applyRating("puzzle", puzzle.rating, ok ? 1 : 0));
    onFinish?.(ok);
  }

  function attempt(from: string, to: string, promotion?: string) {
    const expected = puzzle.moves[idx];
    if (checkSolverMove(game.current, expected, from, to, promotion)) {
      const m = game.current.move({ from: from as Square, to: to as Square, promotion });
      setLastMove([m.from, m.to]);
      setHint(undefined);
      setArrow([]);
      moveSound(m.san);
      const next = idx + 1;
      if (game.current.isCheckmate() || next >= puzzle.moves.length) {
        setFen(game.current.fen());
        setState("solved");
        setTimeout(() => playSound("correct"), 200);
        update((d) => ({ ...d, solvedPuzzles: [...new Set([...d.solvedPuzzles, puzzle.id])] }));
        finish(!failed);
        onSolved?.();
        return;
      }
      setFen(game.current.fen());
      setState("waiting");
      setTimeout(() => {
        const r = uciToMove(puzzle.moves[next]);
        moveSound(game.current.move(r).san);
        setFen(game.current.fen());
        setLastMove([r.from, r.to]);
        setIdx(next + 1);
        setState("solving");
      }, 400);
    } else {
      setFailed(true);
      finish(false);
      playSound("wrong");
      setBoardKey((k) => k + 1);
      if (rush) {
        setState("lost");
      } else {
        setState("wrong");
        setTimeout(() => setState((s) => (s === "wrong" ? "solving" : s)), 900);
      }
    }
  }

  function onMove(from: string, to: string) {
    if (needsPromotion(game.current, from as Square, to as Square)) setPending({ from, to });
    else attempt(from, to);
  }

  function showSolution() {
    setFailed(true);
    finish(false);
    const m = uciToMove(puzzle.moves[idx]);
    setHint(m.from);
    setArrow([{ from: m.from, to: m.to }]);
  }

  const g = new Chess(fen);
  const canMove = state === "solving" || state === "wrong";
  const themes = puzzle.themes.filter((t) => t !== "short" && t !== "long" && t !== "veryLong");
  const clean = state === "solved" && !failed;

  return (
    <div className="layout">
      {clean && !rush && <Confetti />}
      <div className="board-col">
        <div className={`board-wrap ${state === "wrong" || state === "lost" ? "shake" : ""} ${clean ? "glow-win" : ""}`}>
          <Board
            key={boardKey}
            fen={fen}
            turnColor={toColor(g.turn())}
            dests={canMove ? legalDests(g) : undefined}
            check={g.inCheck()}
            lastMove={lastMove}
            orientation={start.solverColor}
            onMove={onMove}
            highlight={hint}
            arrows={arrow}
          />
        </div>
      </div>
      <div className="side">
        {!rush && <h2>Puzzles</h2>}
        <div className={`banner ${clean ? "good" : state === "wrong" || state === "lost" ? "bad" : "info"}`}>
          {state === "waiting" && "…"}
          {state === "solving" && `Your move — find the best move for ${start.solverColor}.`}
          {state === "wrong" && "That's not it. Try again."}
          {state === "lost" && "Wrong move — strike!"}
          {state === "solved" && (failed ? "Solved (with mistakes)." : "Correct! Puzzle solved.")}
        </div>
        <div className="stats">
          {rated && (
            <div className="panel">
              <div className="muted">Your puzzle rating</div>
              <div className="stat">{Math.round(data.ratings.puzzle.rating)}</div>
              {delta !== null && <div className="muted">{delta >= 0 ? "+" : ""}{delta}</div>}
            </div>
          )}
          {!rush && (
            <div className="panel"><div className="muted">Puzzle rating</div><div className="stat">{state === "solved" || failed ? puzzle.rating : "?"}</div></div>
          )}
          {stats}
        </div>
        {(state === "solved" || failed) && !rush && <div className="muted">Themes: {themes.join(", ")}</div>}
        {!rush && state !== "solved" && (
          <div className="controls">
            <button className="btn" disabled={!canMove} onClick={() => setHint(uciToMove(puzzle.moves[idx]).from)}>Hint</button>
            <button className="btn" disabled={!canMove} onClick={showSolution}>Show solution</button>
          </div>
        )}
        <div className="controls" style={{ alignItems: "center" }}>{footer({ state, failed })}</div>
        <div className="muted">Puzzles from the open <a href="https://database.lichess.org/#puzzles" target="_blank" rel="noreferrer">Lichess puzzle database</a> (CC0).</div>
      </div>
      {pending && (
        <Promotion
          onPick={(p) => { const { from, to } = pending; setPending(null); attempt(from, to, p); }}
          onCancel={() => { setPending(null); setBoardKey((k) => k + 1); }}
        />
      )}
    </div>
  );
}
