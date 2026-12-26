import { useState } from "react";
import { Chess, legalDests, needsPromotion, toColor, type Square } from "@chess64/chess-core";
import { Board } from "../components/Board";
import { Promotion } from "../components/Promotion";
import { LESSONS, type Lesson } from "../lib/lessons";
import { Confetti } from "../components/Confetti";
import { moveSound, playSound } from "../lib/sound";
import { update, useData } from "../lib/store";

export function LearnPage() {
  const data = useData();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  if (lesson) return <LessonView lesson={lesson} onExit={() => setLesson(null)} />;
  return (
    <div className="side" style={{ maxWidth: 720 }}>
      <h2>Learn</h2>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {LESSONS.map((l) => (
          <button key={l.id} className="card" onClick={() => setLesson(l)}>
            <b>{l.title}</b> {data.lessonsDone.includes(l.id) && "✓"}
            <div className="muted">{l.blurb}</div>
            <div className="muted">{l.steps.length} exercises</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function LessonView({ lesson, onExit }: { lesson: Lesson; onExit: () => void }) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false);
  const [wrong, setWrong] = useState<boolean | string>(false);
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const [boardKey, setBoardKey] = useState(0);
  const [fen, setFen] = useState(lesson.steps[0].fen);
  const step = lesson.steps[i];
  const game = new Chess(fen);
  const finished = i === lesson.steps.length - 1 && done;

  function attempt(from: string, to: string, promo?: string) {
    const uci = from + to + (promo ?? "");
    let ok = step.solutions.includes(uci) || step.solutions.includes(from + to);
    if (!ok && step.mate) {
      const probe = new Chess(fen);
      try {
        probe.move({ from: from as Square, to: to as Square, promotion: promo });
        ok = probe.isCheckmate();
      } catch {
        /* illegal: handled below as wrong */
      }
    }
    if (ok) {
      const mv = game.move({ from: from as Square, to: to as Square, promotion: promo });
      moveSound(mv.san);
      setTimeout(() => playSound("correct"), 180);
      setFen(game.fen());
      setWrong(false);
      setDone(true);
      if (i === lesson.steps.length - 1) update((d) => ({ ...d, lessonsDone: [...new Set([...d.lessonsDone, lesson.id])] }));
    } else {
      setWrong(step.wrong?.[from + to] ?? true);
      playSound("wrong");
      setBoardKey((k) => k + 1);
    }
  }

  function next() {
    const n = i + 1;
    setI(n);
    setFen(lesson.steps[n].fen);
    setDone(false);
    setWrong(false);
  }

  return (
    <div className="layout">
      {finished && <Confetti />}
      <div className="board-col">
        <div className={`board-wrap ${wrong ? "shake" : ""}`}>
          <Board
            key={`${i}-${boardKey}`}
            fen={fen}
            turnColor={toColor(game.turn())}
            dests={done ? undefined : legalDests(game)}
            check={game.inCheck()}
            orientation={step.orientation ?? "white"}
            onMove={(f, t) => (needsPromotion(game, f as Square, t as Square) ? setPending({ from: f, to: t }) : attempt(f, t))}
          />
        </div>
      </div>
      <div className="side">
        <div className="muted">{lesson.title} · {i + 1}/{lesson.steps.length}</div>
        <h2>{step.title}</h2>
        <div className="panel">{step.text}</div>
        {wrong && <div className="banner bad">{typeof wrong === "string" ? wrong : "Not quite — try again."}</div>}
        {done && <div className="banner good">{finished ? "Lesson complete! 🎉" : "Correct!"}</div>}
        <div className="controls">
          {done && !finished && <button className="btn primary" onClick={next}>Next</button>}
          <button className="btn" onClick={onExit}>{finished ? "Back to lessons" : "Exit lesson"}</button>
        </div>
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
