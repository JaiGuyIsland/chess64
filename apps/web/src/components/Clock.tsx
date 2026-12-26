export function formatClock(ms: number): string {
  const t = Math.max(0, ms);
  if (t < 10000) return `${Math.floor(t / 1000)}:${String(Math.floor((t % 1000) / 100)).padStart(1, "0")}`.replace(/^(\d+):(\d)$/, "$1.$2");
  const s = Math.ceil(t / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function Clock({ ms, active, label }: { ms: number | null; active: boolean; label: string }) {
  return (
    <div className={`clock-row ${active ? "active" : ""}`}>
      <span>{label}</span>
      {ms !== null && <span className={`clock ${ms < 10000 ? "low" : ""}`}>{formatClock(ms)}</span>}
    </div>
  );
}
