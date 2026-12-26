import type { ReactNode } from "react";

export function MoveList({ sans, ply, onSelect, marks }: { sans: string[]; ply: number; onSelect: (ply: number) => void; marks?: Record<number, string> }) {
  const rows: ReactNode[] = [];
  for (let i = 0; i < sans.length; i += 2) {
    const n = i / 2 + 1;
    const cell = (idx: number) =>
      sans[idx] ? (
        <button key={idx} className={ply === idx + 1 ? "active" : ""} onClick={() => onSelect(idx + 1)}>
          {sans[idx]}
          {marks?.[idx + 1] && <span className={`mark ${marks[idx + 1]}`} title={marks[idx + 1]}>{MARK_GLYPH[marks[idx + 1]]}</span>}
        </button>
      ) : (
        <span key={idx} />
      );
    rows.push(
      <span className="num" key={"n" + n}>{n}.</span>,
      cell(i),
      cell(i + 1),
    );
  }
  return <div className="moves">{rows}</div>;
}

const MARK_GLYPH: Record<string, string> = { best: "★", excellent: "", good: "", inaccuracy: "?!", mistake: "?", blunder: "??" };
