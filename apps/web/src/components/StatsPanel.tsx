import { useMemo, useState } from "react";
import { RatingChart } from "./RatingChart";
import { groupBy, openingOf, outcomeOf, overall, pct, streaks, type Tally } from "../lib/stats";
import { useData, type RatingKey } from "../lib/store";

function Bar({ t }: { t: Tally }) {
  return (
    <div className="wdl" title={`${t.win}W ${t.draw}D ${t.loss}L`}>
      <div style={{ width: `${pct(t, "win")}%`, background: "#7fa650" }} />
      <div style={{ width: `${pct(t, "draw")}%`, background: "#888" }} />
      <div style={{ width: `${pct(t, "loss")}%`, background: "#c0504d" }} />
    </div>
  );
}

function Table({ title, rows }: { title: string; rows: [string, Tally][] }) {
  if (rows.length === 0) return null;
  return (
    <div>
      <div className="muted" style={{ margin: "10px 0 4px" }}>{title}</div>
      <table>
        <tbody>
          {rows.slice(0, 6).map(([name, t]) => (
            <tr key={name}>
              <td style={{ width: "38%" }}>{name}</td>
              <td style={{ width: "14%" }}>{t.total}</td>
              <td><Bar t={t} /></td>
              <td style={{ width: "16%", textAlign: "right" }}>{pct(t, "win")}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatsPanel() {
  const data = useData();
  const [key, setKey] = useState<RatingKey>("rapid");
  const games = data.games;
  const total = useMemo(() => overall(games), [games]);
  const st = useMemo(() => streaks(games), [games]);
  const byColor = useMemo(() => groupBy(games, (g) => g.userColor), [games]);
  const byBot = useMemo(() => groupBy(games, (g) => `${g.botName} (${g.botElo})`), [games]);
  const byTime = useMemo(() => groupBy(games, (g) => g.timeLabel), [games]);
  const byOpening = useMemo(() => groupBy(games, (g) => openingOf(g)), [games]);
  const points = data.ratingHistory.filter((p) => p.key === key);
  const first = points.length ? [{ t: 0, rating: key === "puzzle" ? 1000 : 1500 }, ...points] : points;

  return (
    <div className="panel">
      <b>Statistics</b>
      <div className="controls" style={{ margin: "8px 0" }}>
        {(["bullet", "blitz", "rapid", "puzzle"] as const).map((k) => (
          <button key={k} className={`btn ${k === key ? "primary" : ""}`} onClick={() => setKey(k)}>{k}</button>
        ))}
      </div>
      <RatingChart points={first} />
      {games.length > 0 ? (
        <>
          <div className="stats" style={{ marginTop: 12 }}>
            <div className="panel" style={{ background: "var(--bg)" }}><div className="muted">Win rate</div><div className="stat">{pct(total, "win")}%</div><div className="muted">{total.total} games</div></div>
            <div className="panel" style={{ background: "var(--bg)" }}><div className="muted">Win streak</div><div className="stat">{st.current}</div><div className="muted">best {st.best}</div></div>
            <div className="panel" style={{ background: "var(--bg)" }}><div className="muted">Recent form</div><div className="stat" style={{ fontSize: 20 }}>{games.slice(0, 8).map((g) => ({ win: "🟢", draw: "⚪", loss: "🔴" })[outcomeOf(g)]).join("")}</div></div>
          </div>
          <Table title="By color" rows={byColor} />
          <Table title="By opponent" rows={byBot} />
          <Table title="By time control" rows={byTime} />
          <Table title="By opening" rows={byOpening} />
        </>
      ) : (
        <div className="muted" style={{ marginTop: 8 }}>Play some games to see your breakdown by color, opponent and opening.</div>
      )}
    </div>
  );
}
