export function RatingChart({ points }: { points: { t: number; rating: number }[] }) {
  if (points.length < 2) return <div className="muted">Play a few more rated games to see your rating curve.</div>;
  const W = 420, H = 150, PAD = 6;
  const vals = points.map((p) => p.rating);
  const min = Math.min(...vals) - 15;
  const max = Math.max(...vals) + 15;
  const x = (i: number) => PAD + (i / (points.length - 1)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - ((v - min) / (max - min)) * (H - 2 * PAD);
  const line = points.map((p, i) => `${x(i)},${y(p.rating)}`).join(" ");
  const last = points[points.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="graph" style={{ height: "auto", aspectRatio: "420 / 150", cursor: "default" }} role="img" aria-label="Rating over time">
      <polygon points={`${x(0)},${H - PAD} ${line} ${x(points.length - 1)},${H - PAD}`} fill="#7fa650" opacity=".18" />
      <polyline points={line} fill="none" stroke="#7fa650" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx={x(points.length - 1)} cy={y(last.rating)} r="4" fill="#fff" />
      <text x={PAD + 2} y="14" fill="#999" fontSize="11">{Math.round(max)}</text>
      <text x={PAD + 2} y={H - 10} fill="#999" fontSize="11">{Math.round(min)}</text>
    </svg>
  );
}
