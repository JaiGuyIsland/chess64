const PIECES = [
  ["q", "♛"],
  ["r", "♜"],
  ["b", "♝"],
  ["n", "♞"],
] as const;

export function Promotion({ onPick, onCancel }: { onPick: (p: "q" | "r" | "b" | "n") => void; onCancel: () => void }) {
  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div>Promote to</div>
        <div className="promo-row">
          {PIECES.map(([p, glyph]) => (
            <button key={p} className="btn promo" onClick={() => onPick(p)} aria-label={p}>
              {glyph}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
