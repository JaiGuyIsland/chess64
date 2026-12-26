import { useEffect, useMemo, useRef, useState } from "react";
import { Chess, legalDests, toColor } from "@chess64/chess-core";
import { Board } from "../components/Board";
import { Confetti } from "../components/Confetti";
import { MoveList } from "../components/MoveList";
import { OPENINGS, type OpeningLine } from "../lib/openingTrainer";
import { moveSound, playSound } from "../lib/sound";
import { update, useData } from "../lib/store";

export function OpeningsPage() {
  const data = useData();
  const [sel, setSel] = useState<{ line: OpeningLine; side: "white" | "black" } | null>(null);
  const [pick, setPick] = useState<OpeningLine | null>(null);
  if (sel) return <Trainer key={sel.line.id + sel.side} {...sel} onExit={() => { setSel(null); setPick(null); }} />;
  return (
    <div className="side" style={{ maxWidth: 760 }}>
      <h2>Opening trainer</h2>
      <div className="muted">Pick an opening and a side, then play the book moves. Your opponent plays the other side of the line.</div>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {OPENINGS.map((o) => {
          const w = data.openingsDone.includes(o.id + ":white");
          const b = data.openingsDone.includes(o.id + ":black");
          return (
            <button key={o.id} className={`card ${pick?.id === o.id ? "sel" : ""}`} onClick={() => setPick(o)}>
              <b>{o.name}</b>
              <div className="muted">{o.blurb}</div>
              <div className="muted">{w ? "⚪✓ " : "⚪ "}{b ? "⚫✓" : "⚫"}</div>
            </button>
          );
        })}
      </div>
      {pick && (
        <div className="panel">
          <b>{pick.name}</b>
          <div className="controls" style={{ marginTop: 8 }}>
            <button className="btn primary" onClick={() => setSel({ line: pick, side: "white" })}>Play as White</button>
            <button className="btn primary" onClick={() => setSel({ line: pick, side: "black" })}>Play as Black</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Trainer({ line, side, onExit }: { line: OpeningLine; side: "white" | "black"; onExit: () => void }) {
  const [idx, setIdx] = useState(0); // plies played
  const [wrong, setWrong] = useState(0);
  const [msg, setMsg] = useState("");
  const [note, setNote] = useState("");
  const [boardKey, setBoardKey] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const idxRef = useRef(0);
  idxRef.current = idx;

  const sans = line.moves.slice(0, idx);
  const game = useMemo(() => {
    const g = new Chess();
    for (const m of sans) g.move(m);
    return g;
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = idx >= line.moves.length;
  const userToMove = !done && (idx % 2 === 0) === (side === "white");
  const history = game.history({ verbose: true });
  const last = history[history.length - 1];

  // expected move in from/to form
  const expected = useMemo(() => {
    if (done) return null;
    try {
      const m = new Chess(game.fen()).move(line.moves[idx]);
      return { from: m.from, to: m.to, san: m.san };
    } catch {
      return null;
    }
  }, [idx, done]); // eslint-disable-line react-hooks/exhaustive-deps

  function advance(newIdx: number) {
    const san = line.moves[newIdx - 1];
    moveSound(san);
    setIdx(newIdx);
    const n = line.notes[newIdx - 1];
    if (n) setNote(n);
    setMsg("");
    setWrong(0);
    if (newIdx >= line.moves.length) {
      playSound("win");
      update((d) => (d.openingsDone.includes(line.id + ":" + side) ? d : { ...d, openingsDone: [...d.openingsDone, line.id + ":" + side] }));
    }
  }

  // opponent's scripted replies
  useEffect(() => {
    if (done || userToMove) return;
    const t = setTimeout(() => advance(idxRef.current + 1), idx === 0 ? 400 : 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, userToMove, done]);

  function onMove(from: string, to: string) {
    if (!expected || !userToMove) return;
    if (from === expected.from && to === expected.to) advance(idx + 1);
    else {
      playSound("wrong");
      setWrong((w) => w + 1);
      setMistakes((m) => m + 1);
      setMsg("That's not the book move here.");
      setBoardKey((k) => k + 1);
    }
  }

  const hintArrow = wrong >= 2 && expected ? [{ from: expected.from, to: expected.to }] : [];
  return (
    <div className="layout">
      {done && <Confetti />}
      <div className="board-col">
        <div className={`board-wrap ${done ? "glow-win" : ""}`}>
          <Board
            key={boardKey}
            fen={game.fen()}
            turnColor={toColor(game.turn())}
            dests={userToMove ? legalDests(game) : undefined}
            check={game.inCheck()}
            lastMove={last ? [last.from, last.to] : undefined}
            orientation={side}
            onMove={onMove}
            arrows={hintArrow}
          />
        </div>
      </div>
      <div className="side">
        <div className="muted">{line.name} · playing {side}</div>
        <h2>{done ? "Line complete! 🎉" : userToMove ? "Your move" : "Opponent's move…"}</h2>
        <div className="rushbar"><div style={{ width: `${(idx / line.moves.length) * 100}%` }} /></div>
        {note && <div className="panel">💡 {note}</div>}
        {msg && <div className="banner bad">{msg}{wrong >= 2 && " An arrow shows the book move."}{wrong >= 4 && expected && ` (${expected.san})`}</div>}
        {done && <div className="banner good">You played the whole line with {mistakes} mistake{mistakes === 1 ? "" : "s"}.</div>}
        <MoveList sans={sans} ply={sans.length} onSelect={() => {}} />
        <div className="controls">
          {done && <button className="btn primary" onClick={() => { setIdx(0); setMistakes(0); setNote(""); setMsg(""); setWrong(0); setBoardKey((k) => k + 1); }}>Practice again</button>}
          <button className="btn" onClick={onExit}>{done ? "Choose another" : "Exit"}</button>
        </div>
      </div>
    </div>
  );
}
