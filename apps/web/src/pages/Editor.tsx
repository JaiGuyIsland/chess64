import { useMemo, useState } from "react";
import { Chess, validatePosition } from "@chess64/chess-core";
import { Board } from "../components/Board";
import { go } from "../lib/router";
import { PRESETS, START } from "../lib/positions";

type Tool = "move" | "erase" | string; // "wK", "bP", ...
const FILES = "abcdefgh";
const GLYPH: Record<string, string> = { wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙", bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟" };

function parsePlacement(fen: string): Record<string, string> {
  const out: Record<string, string> = {};
  fen.split(" ")[0].split("/").forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += +ch;
      else {
        out[FILES[f] + (8 - i)] = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase();
        f++;
      }
    }
  });
  return out;
}

function toPlacement(p: Record<string, string>): string {
  const rows: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let row = "";
    let empty = 0;
    for (const f of FILES) {
      const pc = p[f + r];
      if (!pc) empty++;
      else {
        if (empty) row += empty;
        empty = 0;
        row += pc[0] === "w" ? pc[1] : pc[1].toLowerCase();
      }
    }
    rows.push(row + (empty || ""));
  }
  return rows.join("/");
}

/** Only grant castling rights that the piece placement allows. */
function castlingFor(p: Record<string, string>): string {
  let c = "";
  if (p.e1 === "wK" && p.h1 === "wR") c += "K";
  if (p.e1 === "wK" && p.a1 === "wR") c += "Q";
  if (p.e8 === "bK" && p.h8 === "bR") c += "k";
  if (p.e8 === "bK" && p.a8 === "bR") c += "q";
  return c || "-";
}

export function EditorPage({ fen }: { fen?: string }) {
  const initial = useMemo(() => {
    try {
      const g = new Chess(fen ?? START);
      return { pieces: parsePlacement(g.fen()), turn: g.turn() };
    } catch {
      return { pieces: parsePlacement(START), turn: "w" as const };
    }
  }, [fen]);
  const [pieces, setPieces] = useState(initial.pieces);
  const [turn, setTurn] = useState<"w" | "b">(initial.turn);
  const [tool, setTool] = useState<Tool>("move");
  const [flipped, setFlipped] = useState(false);
  const [text, setText] = useState("");
  const [loadErr, setLoadErr] = useState("");

  const placement = toPlacement(pieces);
  const fullFen = `${placement} ${turn} ${castlingFor(pieces)} - 0 1`;
  const check = useMemo(() => validatePosition(fullFen), [fullFen]);

  function onSelect(sq: string) {
    if (tool === "move") return;
    setPieces((p) => {
      const next = { ...p };
      if (tool === "erase") delete next[sq];
      else next[sq] = tool;
      return next;
    });
  }

  function onMove(from: string, to: string) {
    setPieces((p) => {
      const next = { ...p };
      next[to] = next[from];
      delete next[from];
      return next;
    });
  }

  function load(f: string) {
    try {
      const g = new Chess(f.trim());
      setPieces(parsePlacement(g.fen()));
      setTurn(g.turn());
      setLoadErr("");
      setText("");
    } catch {
      setLoadErr("Couldn't read that FEN.");
    }
  }

  return (
    <div className="layout">
      <div className="board-col">
        <div className="board-wrap">
          <Board
            fen={placement}
            turnColor={turn === "w" ? "white" : "black"}
            orientation={flipped ? "black" : "white"}
            free={tool === "move"}
            onMove={onMove}
            onSelect={onSelect}
          />
        </div>
        <div className="palette">
          {["wK", "wQ", "wR", "wB", "wN", "wP"].map((c) => (
            <button key={c} className={`btn pal ${tool === c ? "primary" : ""}`} onClick={() => setTool(c)} aria-label={c}>{GLYPH[c]}</button>
          ))}
          <button className={`btn pal ${tool === "move" ? "primary" : ""}`} onClick={() => setTool("move")} title="Drag pieces">✋</button>
        </div>
        <div className="palette">
          {["bK", "bQ", "bR", "bB", "bN", "bP"].map((c) => (
            <button key={c} className={`btn pal ${tool === c ? "primary" : ""}`} onClick={() => setTool(c)} aria-label={c}>{GLYPH[c]}</button>
          ))}
          <button className={`btn pal ${tool === "erase" ? "primary" : ""}`} onClick={() => setTool("erase")} title="Erase a piece">🗑</button>
        </div>
      </div>
      <div className="side">
        <h2>Position editor</h2>
        <div className="muted">Pick a piece and click squares to place it, use 🗑 to erase, or ✋ to drag pieces around.</div>
        <div className="controls">
          <button className={`btn ${turn === "w" ? "primary" : ""}`} onClick={() => setTurn("w")}>White to move</button>
          <button className={`btn ${turn === "b" ? "primary" : ""}`} onClick={() => setTurn("b")}>Black to move</button>
          <button className="btn" onClick={() => setFlipped(!flipped)}>Flip board</button>
        </div>
        <div className="controls">
          <button className="btn" onClick={() => load(START)}>Standard</button>
          <button className="btn" onClick={() => { setPieces({}); setTool("wK"); }}>Clear</button>
          <select value="" onChange={(e) => { const p = PRESETS.find((x) => x.id === e.target.value); if (p) load(p.fen); }}>
            <option value="">Load a preset…</option>
            {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        {check.ok ? (
          <div className="banner good">Valid position ✓</div>
        ) : (
          <div className="banner bad">{check.error}</div>
        )}
        <div className="panel">
          <div className="muted">FEN</div>
          <code style={{ wordBreak: "break-all" }}>{check.ok ? check.fen : fullFen}</code>
        </div>
        <div className="panel">
          <div className="muted" style={{ marginBottom: 6 }}>Load from FEN</div>
          <input type="text" style={{ width: "100%" }} value={text} onChange={(e) => setText(e.target.value)} placeholder="paste a FEN here" />
          <div className="controls" style={{ marginTop: 6 }}>
            <button className="btn" disabled={!text.trim()} onClick={() => load(text)}>Load</button>
            {loadErr && <span className="muted" style={{ color: "#ef4444" }}>{loadErr}</span>}
          </div>
        </div>
        <div className="controls">
          <button className="btn primary" disabled={!check.ok} onClick={() => check.ok && go(`play/${encodeURIComponent(check.fen)}`)}>Play vs. computer from here</button>
        </div>
      </div>
    </div>
  );
}
