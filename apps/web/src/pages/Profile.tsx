import { useRef, useState } from "react";
import { exportBackup, importBackup, resetAll, update, useData, type BoardTheme } from "../lib/store";
import { ACHIEVEMENTS, levelOf, xpOf } from "../lib/achievements";
import { dailyStreak } from "../lib/dates";
import { StatsPanel } from "../components/StatsPanel";
import { go } from "../lib/router";

export function ProfilePage() {
  const data = useData();
  const [name, setName] = useState(data.name);
  const file = useRef<HTMLInputElement>(null);
  const wins = data.games.filter((g) => (g.result === "1-0") === (g.userColor === "white") && g.result !== "1/2-1/2").length;
  const draws = data.games.filter((g) => g.result === "1/2-1/2").length;
  const losses = data.games.length - wins - draws;

  const xp = xpOf(data);
  const lv = levelOf(xp);
  const THEME_LIST: BoardTheme[] = ["brown", "blue", "green", "gray", "purple"];

  function download() {
    const url = URL.createObjectURL(new Blob([exportBackup()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "chess64-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="side" style={{ maxWidth: 760 }}>
      <h2>Profile</h2>
      <div className="panel">
        <label>
          Display name{" "}
          <input type="text" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onBlur={() => update((d) => ({ ...d, name: name.trim() || "Player" }))} />
        </label>
        <div className="muted" style={{ marginTop: 6 }}>Your data is stored in this browser only. Use backup to move it between devices.</div>
      </div>
      <div className="panel">
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <b>Level {lv.level}</b>
          <span className="muted">{lv.into} / {lv.need} XP</span>
        </div>
        <div className="rushbar" style={{ marginTop: 8 }}><div style={{ width: `${(lv.into / lv.need) * 100}%` }} /></div>
      </div>
      <div className="stats">
        {(["bullet", "blitz", "rapid", "puzzle"] as const).map((k) => (
          <div key={k} className="panel">
            <div className="muted">{k}</div>
            <div className="stat">{Math.round(data.ratings[k].rating)}</div>
            <div className="muted">±{Math.round(data.ratings[k].rd * 2)}</div>
          </div>
        ))}
        <div className="panel"><div className="muted">W / D / L</div><div className="stat">{wins}/{draws}/{losses}</div></div>
        <div className="panel"><div className="muted">Puzzles solved</div><div className="stat">{data.solvedPuzzles.length}</div></div>
        <div className="panel"><div className="muted">Rush best</div><div className="stat">{data.rushBest}</div></div>
        <div className="panel"><div className="muted">Daily streak</div><div className="stat">{dailyStreak(data.dailyDone)} 🔥</div></div>
      </div>
      <div className="panel">
        <b>Board theme</b>
        <div className="controls" style={{ marginTop: 8 }}>
          {THEME_LIST.map((t) => (
            <button key={t} className={`swatch ${data.settings.board === t ? "on" : ""}`} data-theme={t} title={t}
              onClick={() => update((d) => ({ ...d, settings: { ...d.settings, board: t } }))} />
          ))}
        </div>
      </div>
      <div className="panel">
        <b>Achievements</b> <span className="muted">{Object.keys(data.achievements).length}/{ACHIEVEMENTS.length}</span>
        <div className="grid" style={{ marginTop: 8, gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
          {ACHIEVEMENTS.map((a) => {
            const got = !!data.achievements[a.id];
            return (
              <div key={a.id} className={`ach ${got ? "got" : ""}`}>
                <span className="ach-icon">{got ? a.icon : "🔒"}</span>
                <div><b>{a.title}</b><div className="muted">{a.desc}</div></div>
              </div>
            );
          })}
        </div>
      </div>
      <StatsPanel />
      <div className="panel">
        <b>Game history</b>
        <table>
          <thead><tr><th>Date</th><th>Opponent</th><th>Time</th><th>Result</th><th>Rating</th><th /></tr></thead>
          <tbody>
            {data.games.map((g) => (
              <tr key={g.id}>
                <td>{new Date(g.date).toLocaleDateString()}</td>
                <td>{g.botName} ({g.botElo})</td>
                <td>{g.timeLabel}</td>
                <td>{g.result === "1/2-1/2" ? "½" : (g.result === "1-0") === (g.userColor === "white") ? "Win" : "Loss"} · {g.reason}</td>
                <td>{g.ratingDelta === undefined ? "–" : (g.ratingDelta >= 0 ? "+" : "") + g.ratingDelta}</td>
                <td><button className="btn" onClick={() => go(`analysis/${g.id}`)}>Analyze</button></td>
              </tr>
            ))}
            {data.games.length === 0 && <tr><td colSpan={6} className="muted">No games yet — go play one!</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="controls">
        <button className="btn" onClick={download}>Download backup</button>
        <button className="btn" onClick={() => file.current?.click()}>Restore backup</button>
        <input
          ref={file}
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f && !importBackup(await f.text())) alert("That file isn't a valid chess64 backup.");
            e.target.value = "";
          }}
        />
        <button className="btn danger" onClick={() => confirm("Delete all ratings, games and progress?") && resetAll()}>Reset everything</button>
      </div>
      <footer>
        chess64 is open source (GPL-3.0). Engine: Stockfish via stockfish.js. Board: Lichess Chessground. Puzzles: Lichess (CC0).
      </footer>
    </div>
  );
}
