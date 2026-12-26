import { useEffect, useMemo, useRef, useState } from "react";
import { classifyMove, createGame, legalDests, loadAnyPgn, moveAccuracy, needsPromotion, scoreToCp, toColor, winChance, type MoveClass, type Variant } from "@chess64/chess-core";
import { Board } from "../components/Board";
import { MoveList } from "../components/MoveList";
import { getEngine } from "../lib/engine";
import { openingName } from "../lib/openings";
import { update, useData } from "../lib/store";
import { go } from "../lib/router";
import { moveSound, playSound } from "../lib/sound";

interface Review {
  evals: number[]; // white-POV centipawns per position (0..n)
  bests: string[]; // engine best move (uci) per position
  classes: MoveClass[]; // per move (index = ply-1)
  losses: number[]; // win-chance % lost per move
  accuracy: { white: number; black: number };
}

const DEPTH = 12;

export function AnalysisPage({ gameId }: { gameId?: string }) {
  const data = useData();
  const saved = gameId ? data.games.find((g) => g.id === gameId) : undefined;
  const [pgnText, setPgnText] = useState("");
  const [loaded, setLoaded] = useState<{ pgn: string; flipped: boolean } | null>(null);

  const pgn = loaded?.pgn ?? saved?.pgn;
  if (!pgn) {
    return (
      <div className="side" style={{ maxWidth: 720 }}>
        <h2>Analysis</h2>
        {data.games.length > 0 && (
          <div className="panel">
            <div className="muted" style={{ marginBottom: 6 }}>Recent games</div>
            <table>
              <tbody>
                {data.games.slice(0, 8).map((g) => (
                  <tr key={g.id}>
                    <td>{new Date(g.date).toLocaleString()}</td>
                    <td>vs {g.botName}</td>
                    <td>{g.result}</td>
                    <td><button className="btn" onClick={() => go(`analysis/${g.id}`)}>Analyze</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="panel">
          <div className="muted" style={{ marginBottom: 6 }}>Or paste a PGN</div>
          <textarea value={pgnText} onChange={(e) => setPgnText(e.target.value)} placeholder="1. e4 e5 2. Nf3 ..." />
          <div className="controls" style={{ marginTop: 8 }}>
            <button
              className="btn primary"
              onClick={() => (loadAnyPgn(pgnText) ? setLoaded({ pgn: pgnText, flipped: false }) : alert("Could not parse that PGN."))}
            >
              Analyze PGN
            </button>
          </div>
        </div>
      </div>
    );
  }
  return <Review key={pgn} pgn={pgn} flipped={saved?.userColor === "black"} userColor={saved?.userColor} />;
}

function sanOf(fen: string, uci: string, variant: Variant): string {
  try {
    return createGame(variant, fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
  } catch {
    return uci;
  }
}

interface Practice { k: number; tries: number; result: "idle" | "checking" | "good" | "bad" | "revealed"; fen: string }

function Review({ pgn, flipped: startFlipped, userColor }: { pgn: string; flipped: boolean; userColor?: "white" | "black" }) {
  const parsed = useMemo(() => loadAnyPgn(pgn), [pgn]);
  const startFen = parsed?.startFen;
  const variant: Variant = parsed?.variant ?? "standard";
  const moves = useMemo(() => parsed?.game.history({ verbose: true }) ?? [], [parsed]);
  const sans = moves.map((m) => m.san);
  const fens = useMemo(() => {
    const g = createGame(variant, startFen);
    const out = [g.fen()];
    for (const m of moves) {
      g.move(m.san);
      out.push(g.fen());
    }
    return out;
  }, [moves, startFen, variant]);

  const [ply, setPly] = useState(0);
  const [flipped, setFlipped] = useState(startFlipped);
  const [progress, setProgress] = useState(0);
  const [review, setReview] = useState<Review | null>(null);
  const [evals, setEvals] = useState<(number | undefined)[]>([]);
  const [bests, setBests] = useState<string[]>([]);
  const cancel = useRef(false);

  useEffect(() => {
    cancel.current = false;
    const engine = getEngine();
    (async () => {
      const ev: number[] = [];
      const bs: string[] = [];
      for (let i = 0; i < fens.length; i++) {
        if (cancel.current) return;
        const g = createGame(variant, fens[i]);
        let cpWhite: number;
        let best = "";
        if (g.isCheckmate()) cpWhite = g.turn() === "w" ? -10000 : 10000;
        else if (g.isGameOver()) cpWhite = 0;
        else {
          const r = await engine.go(fens[i], { depth: DEPTH, chess960: variant === "chess960" });
          if (cancel.current) return;
          const cp = scoreToCp(r);
          cpWhite = g.turn() === "w" ? cp : -cp;
          best = r.best;
        }
        ev.push(cpWhite);
        bs.push(best);
        setEvals([...ev]);
        setBests([...bs]);
        setProgress(i + 1);
      }
      if (cancel.current) return;
      update((d) => ({ ...d, analyses: d.analyses + 1 }));
      // classify
      const classes: MoveClass[] = [];
      const losses: number[] = [];
      const acc = { white: [] as number[], black: [] as number[] };
      moves.forEach((m, k) => {
        const sign = m.color === "w" ? 1 : -1;
        const before = winChance(ev[k] * sign);
        const after = winChance(ev[k + 1] * sign);
        const loss = Math.max(0, before - after);
        const uci = m.from + m.to + (m.promotion ?? "");
        classes.push(classifyMove(loss, uci === bs[k]));
        losses.push(loss);
        (m.color === "w" ? acc.white : acc.black).push(moveAccuracy(loss));
      });
      const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 100);
      setReview({ evals: ev, bests: bs, classes, losses, accuracy: { white: avg(acc.white), black: avg(acc.black) } });
    })();
    return () => {
      cancel.current = true;
      engine.stop();
    };
  }, [fens, moves]);

  const firstPly = useRef(true);
  useEffect(() => {
    if (firstPly.current) { firstPly.current = false; return; }
    if (ply > 0 && sans[ply - 1]) moveSound(sans[ply - 1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ply]);

  const [practice, setPractice] = useState<Practice | null>(null);
  const [boardKey, setBoardKey] = useState(0);
  const practiceRef = useRef(practice);
  practiceRef.current = practice;

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || practiceRef.current) return;
      if (e.key === "ArrowLeft") setPly((p) => Math.max(0, p - 1));
      if (e.key === "ArrowRight") setPly((p) => Math.min(sans.length, p + 1));
      if (e.key === "Home") setPly(0);
      if (e.key === "End") setPly(sans.length);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [sans.length]);

  if (!parsed) return <div>Could not load that game.</div>;

  const mistakes = review
    ? moves
        .map((m, k) => ({ k, loss: review.losses[k], cls: review.classes[k], white: m.color === "w" }))
        .filter((x) => (x.cls === "inaccuracy" || x.cls === "mistake" || x.cls === "blunder") && (!userColor || x.white === (userColor === "white")))
        .sort((a, b) => b.loss - a.loss)
        .slice(0, 6)
    : [];

  function startPractice(k: number) {
    setPly(k);
    setPractice({ k, tries: 0, result: "idle", fen: fens[k] });
    setBoardKey((n) => n + 1);
  }
  function nextPractice() {
    const order = mistakes.map((m) => m.k);
    const at = practice ? order.indexOf(practice.k) : -1;
    const nextK = order[at + 1];
    if (nextK === undefined) setPractice(null);
    else startPractice(nextK);
  }

  async function tryPractice(from: string, to: string) {
    const pr = practiceRef.current;
    if (!pr || !review || (pr.result !== "idle" && pr.result !== "bad")) return;
    const g = createGame(variant, fens[pr.k]);
    const promo = needsPromotion(g, from, to) ? "q" : undefined;
    const uci = from + to + (promo ?? "");
    setPractice({ ...pr, result: "checking" });
    const m = g.move({ from, to, promotion: promo });
    let ok = uci === review.bests[pr.k] || g.isCheckmate();
    if (!ok && !g.isGameOver()) {
      const r = await getEngine().go(g.fen(), { depth: DEPTH, chess960: variant === "chess960" });
      const sign = moves[pr.k].color === "w" ? 1 : -1;
      ok = winChance(review.evals[pr.k] * sign) - winChance(-scoreToCp(r)) < 10; // same bar as a "good" move in the review
    }
    if (ok) {
      moveSound(m.san);
      setTimeout(() => playSound("correct"), 150);
      setPractice({ ...pr, result: "good", fen: g.fen() });
    } else {
      playSound("wrong");
      setPractice({ ...pr, tries: pr.tries + 1, result: "bad", fen: fens[pr.k] });
      setBoardKey((n) => n + 1);
    }
  }

  const game = createGame(variant, practice ? practice.fen : fens[ply]);
  const last = practice ? (practice.k > 0 ? moves[practice.k - 1] : undefined) : ply > 0 ? moves[ply - 1] : undefined;
  const cp = evals[ply];
  const barPct = cp === undefined ? 50 : winChance(cp);
  const best = bests[ply];
  const marks: Record<number, string> = {};
  review?.classes.forEach((c, i) => (marks[i + 1] = c));
  const opening = variant === "chess960" ? "Chess960" : (openingName(sans.slice(0, ply)) ?? openingName(sans));
  const analyzing = progress < fens.length;

  const cpLabel = cp === undefined ? "…" : Math.abs(cp) >= 9000 ? (cp > 0 ? "M" : "-M") : (cp / 100 > 0 ? "+" : "") + (cp / 100).toFixed(1);

  return (
    <div className="layout">
      <div className="board-col">
        <div className="row">
          <div className="evalbar" title={cpLabel}>
            <div style={{ height: `${flipped ? 100 - barPct : barPct}%`, background: flipped ? "#111" : "#eee" }} />
          </div>
          <div className="board-wrap" style={{ flex: 1 }}>
            <Board
              key={boardKey}
              fen={practice ? practice.fen : fens[ply]}
              turnColor={toColor(game.turn())}
              dests={practice && (practice.result === "idle" || practice.result === "bad") ? legalDests(game) : undefined}
              onMove={tryPractice}
              check={game.inCheck()}
              lastMove={last ? [last.from, last.to] : undefined}
              orientation={flipped ? "black" : "white"}
              arrows={practice ? (practice.result === "revealed" ? [{ from: bests[practice.k].slice(0, 2), to: bests[practice.k].slice(2, 4) }] : []) : best ? [{ from: best.slice(0, 2), to: best.slice(2, 4) }] : []}
            />
          </div>
        </div>
        <div className="controls">
          <button className="btn" onClick={() => setPly(0)}>⏮</button>
          <button className="btn" onClick={() => setPly(Math.max(0, ply - 1))}>◀</button>
          <button className="btn" onClick={() => setPly(Math.min(sans.length, ply + 1))}>▶</button>
          <button className="btn" onClick={() => setPly(sans.length)}>⏭</button>
          <button className="btn" onClick={() => setFlipped(!flipped)}>Flip</button>
        </div>
      </div>
      <div className="side">
        <div className="panel">
          <b>{cpLabel}</b> <span className="muted">engine eval (depth {DEPTH}, white's view)</span>
          {opening && <div className="muted">{opening}</div>}
          {analyzing && <div className="muted">Analyzing… {progress}/{fens.length}</div>}
        </div>
        <EvalGraph evals={evals} total={fens.length} ply={ply} onPick={setPly} />
        {review && (
          <div className="sidebyside">
            <div className="panel"><div className="muted">White accuracy</div><div className="stat">{review.accuracy.white.toFixed(1)}%</div></div>
            <div className="panel"><div className="muted">Black accuracy</div><div className="stat">{review.accuracy.black.toFixed(1)}%</div></div>
          </div>
        )}
        {review && ply > 0 && (
          <div className="muted">
            {sans[ply - 1]}: <span className={`mark ${review.classes[ply - 1]}`}>{review.classes[ply - 1]}</span>
            {review.classes[ply - 1] !== "best" && bests[ply - 1] && ` — engine preferred ${sanOf(fens[ply - 1], bests[ply - 1], variant)}`}
          </div>
        )}
        {review && (
          <CoachPanel
            review={review}
            variant={variant}
            moves={moves}
            fens={fens}
            bests={bests}
            userColor={userColor}
            mistakes={mistakes}
            practice={practice}
            onPractice={startPractice}
            onNext={nextPractice}
            onExit={() => { setPractice(null); setBoardKey((n) => n + 1); }}
            onReveal={() => practice && setPractice({ ...practice, result: "revealed" })}
            onRetry={() => practice && startPractice(practice.k)}
          />
        )}
        <MoveList sans={sans} ply={practice ? practice.k : ply} onSelect={(p) => { if (!practice) setPly(p); }} marks={marks} />
        <details>
          <summary className="muted">PGN</summary>
          <textarea readOnly value={pgn} />
        </details>
      </div>
    </div>
  );
}

function EvalGraph({ evals, total, ply, onPick }: { evals: (number | undefined)[]; total: number; ply: number; onPick: (p: number) => void }) {
  const W = 400, H = 90;
  const pts = evals.map((cp, i) => `${(i / Math.max(1, total - 1)) * W},${H - (winChance(cp ?? 0) / 100) * H}`);
  return (
    <svg
      className="graph"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onPick(Math.round(((e.clientX - r.left) / r.width) * (total - 1)));
      }}
    >
      <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="#555" strokeDasharray="4" />
      {pts.length > 1 && <polygon points={`0,${H} ${pts.join(" ")} ${(evals.length - 1) / Math.max(1, total - 1) * W},${H}`} fill="#ddd" opacity=".85" />}
      <line x1={(ply / Math.max(1, total - 1)) * W} x2={(ply / Math.max(1, total - 1)) * W} y1="0" y2={H} stroke="#7fa650" strokeWidth="2" />
    </svg>
  );
}

const CLASS_LABEL: Record<string, string> = { best: "Best", excellent: "Excellent", good: "Good", inaccuracy: "Inaccuracies", mistake: "Mistakes", blunder: "Blunders" };

function CoachPanel(props: {
  review: Review;
  variant: Variant;
  moves: { color: string; san: string }[];
  fens: string[];
  bests: string[];
  userColor?: "white" | "black";
  mistakes: { k: number; loss: number; cls: MoveClass; white: boolean }[];
  practice: Practice | null;
  onPractice: (k: number) => void;
  onNext: () => void;
  onExit: () => void;
  onReveal: () => void;
  onRetry: () => void;
}) {
  const { review, variant, moves, fens, bests, userColor, mistakes, practice } = props;
  const count = (cls: MoveClass) =>
    moves.filter((m, k) => review.classes[k] === cls && (!userColor || (m.color === "w") === (userColor === "white"))).length;
  const label = (k: number) => `${Math.floor(k / 2) + 1}${moves[k].color === "w" ? "." : "..."} ${moves[k].san}`;
  const who = userColor ? "Your" : "The";

  if (practice) {
    const k = practice.k;
    const hasNext = mistakes.findIndex((m) => m.k === k) < mistakes.length - 1;
    return (
      <div className="panel coach">
        <b>Find a better move</b>
        <div className="muted">
          You played {label(k)} here ({mistakes.find((m) => m.k === k)?.cls ?? review.classes[k]}). {practice.fen === fens[k] && "Make the move you think was best."}
        </div>
        {practice.result === "checking" && <div className="muted">Checking…</div>}
        {practice.result === "bad" && <div className="banner bad">Not quite — try again.</div>}
        {practice.result === "good" && <div className="banner good">Good move! That keeps the position healthy.</div>}
        {practice.result === "revealed" && <div className="banner info">Engine's choice: <b>{sanOf(fens[k], bests[k], variant)}</b></div>}
        <div className="controls" style={{ marginTop: 8 }}>
          {(practice.result === "idle" || practice.result === "bad") && practice.tries >= 1 && <button className="btn" onClick={props.onReveal}>Show best move</button>}
          {(practice.result === "good" || practice.result === "revealed") && <button className="btn" onClick={props.onRetry}>Try again</button>}
          {(practice.result === "good" || practice.result === "revealed") && hasNext && <button className="btn primary" onClick={props.onNext}>Next mistake</button>}
          <button className="btn" onClick={props.onExit}>Back to review</button>
        </div>
      </div>
    );
  }

  const worst = mistakes[0];
  return (
    <div className="panel coach">
      <b>Coach</b>
      <table style={{ margin: "6px 0" }}>
        <tbody>
          {(["best", "excellent", "good", "inaccuracy", "mistake", "blunder"] as MoveClass[]).map((c) => (
            <tr key={c}>
              <td><span className={`mark ${c}`}>{CLASS_LABEL[c]}</span></td>
              <td style={{ textAlign: "right" }}>{count(c)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {worst ? (
        <>
          <div className="muted">
            {who} biggest slip: <b>{label(worst.k)}</b> cost about {Math.round(worst.loss)}% win chance. The engine preferred <b>{sanOf(fens[worst.k], bests[worst.k], variant)}</b>.
          </div>
          <div className="muted" style={{ marginTop: 8 }}>Key moments:</div>
          <div className="moments">
            {mistakes.map((m) => (
              <button key={m.k} className="btn" onClick={() => props.onPractice(m.k)}>
                {label(m.k)} <span className={`mark ${m.cls}`}>−{Math.round(m.loss)}%</span>
              </button>
            ))}
          </div>
          <div className="muted" style={{ marginTop: 6 }}>Click one to try finding the better move.</div>
        </>
      ) : (
        <div className="banner good">Clean game — no real mistakes found. Nice!</div>
      )}
    </div>
  );
}
