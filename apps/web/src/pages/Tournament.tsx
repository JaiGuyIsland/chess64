import { useEffect, useState } from "react";
import { Confetti } from "../components/Confetti";
import { CUPS, ROUND_NAMES, botOf, champion, colorFor, createTournament, nameOf, opponentOf, recordResult, userMatch, type Cup, type Match, type Result, type Tournament } from "../lib/tournament";
import { getData, update, useData } from "../lib/store";
import { GameView, type Config } from "./Play";

const TCS: [string, number, number][] = [["3+2", 3, 2], ["5+0", 5, 0], ["10+0", 10, 0]];

export function TournamentPage({ onBusy }: { onBusy: (b: boolean) => void }) {
  const data = useData();
  const t = data.tournament;
  const [game, setGame] = useState<Config | null>(null);
  useEffect(() => onBusy(!!game), [game, onBusy]);

  if (game) return <GameView key={game.nonce} cfg={game} onExit={() => setGame(null)} />;
  if (!t) return <Start />;

  const opp = opponentOf(t);
  const bot = opp ? botOf(opp) : undefined;

  function play() {
    if (!t || !bot) return;
    setGame({
      nonce: Date.now(),
      bot,
      color: colorFor(t),
      tc: t.tc,
      rated: false,
      variant: "standard",
      noTakeback: true,
      exitLabel: "Back to bracket",
      onResult: (r: Result) => {
        const cur = getData().tournament;
        if (!cur) return;
        const next = recordResult(cur, r, getData().ratings.rapid.rating);
        update((d) => ({
          ...d,
          tournament: next,
          trophies: next.status === "won" && cur.status !== "won" ? [...d.trophies, next.cup] : d.trophies,
        }));
      },
    });
  }

  return (
    <div className="side" style={{ maxWidth: 900 }}>
      {t.status === "won" && <Confetti />}
      <h2>{CUPS[t.cup].name}</h2>
      {t.status === "active" && bot && (
        <div className="panel">
          <b>{ROUND_NAMES[t.round]}</b>: you vs. <b>{bot.name}</b> (~{bot.elo}), {t.tc[0]}, you play {colorFor(t)}.
          {t.draws > 0 && <div className="muted">The last game was drawn — replaying with colors swapped.</div>}
          <div className="controls" style={{ marginTop: 8 }}>
            <button className="btn primary" onClick={play}>Play round</button>
            <button className="btn danger" onClick={() => confirm("Abandon this tournament?") && update((d) => ({ ...d, tournament: null }))}>Abandon</button>
          </div>
          <div className="muted" style={{ marginTop: 6 }}>Tournament games are unrated. Closing the tab mid-game forfeits the current game attempt (not the tournament).</div>
        </div>
      )}
      {t.status === "won" && <div className="banner good">🏆 You won the {CUPS[t.cup].name}!</div>}
      {t.status === "out" && (
        <div className="banner bad">
          Eliminated in the {ROUND_NAMES[t.round].toLowerCase()}. {nameOf(champion(t) ?? "")} took the cup.
        </div>
      )}
      <Bracket t={t} />
      {t.status !== "active" && (
        <div className="controls">
          <button className="btn primary" onClick={() => update((d) => ({ ...d, tournament: null }))}>New tournament</button>
        </div>
      )}
    </div>
  );
}

function Start() {
  const data = useData();
  const [cup, setCup] = useState<Cup>("rookie");
  const [tcIdx, setTcIdx] = useState(1);
  const name = data.name;
  return (
    <div className="side" style={{ maxWidth: 720 }}>
      <h2>Tournament</h2>
      <div className="muted">An 8-player knockout: win three rounds to take the cup. The other matches are simulated from the bots' ratings, and you play yours against the real thing. Drawn games are replayed with colors swapped.</div>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
        {(Object.keys(CUPS) as Cup[]).map((c) => (
          <button key={c} className={`card ${cup === c ? "sel" : ""}`} onClick={() => setCup(c)}>
            <b>{CUPS[c].name}</b> {data.trophies.includes(c) && "🏆"}
            <div className="muted">{CUPS[c].blurb}</div>
          </button>
        ))}
      </div>
      <div className="panel">
        <div className="muted">Time control</div>
        <div className="controls" style={{ marginTop: 6 }}>
          {TCS.map((t, i) => (
            <button key={t[0]} className={`btn ${i === tcIdx ? "primary" : ""}`} onClick={() => setTcIdx(i)}>{t[0]}</button>
          ))}
        </div>
      </div>
      <div className="muted">Trophies: {data.trophies.length === 0 ? "none yet" : data.trophies.map((c) => CUPS[c].name).join(", ")} · Playing as {name}</div>
      <button className="btn primary" onClick={() => update((d) => ({ ...d, tournament: createTournament(cup, TCS[tcIdx], d.ratings.rapid.rating) }))}>
        Start {CUPS[cup].name}
      </button>
    </div>
  );
}

function Bracket({ t }: { t: Tournament }) {
  const data = useData();
  const you = data.name;
  const cols = ROUND_NAMES.map((name, r) => ({ name, matches: t.rounds[r] }));
  const cur = userMatch(t);
  return (
    <div className="bracket">
      {cols.map((col, r) => (
        <div key={col.name} className="bracket-col">
          <div className="muted">{col.name}</div>
          <div className="bracket-matches">
            {(col.matches ?? Array.from({ length: 2 ** (ROUND_NAMES.length - 1 - r) }, () => null)).map((m, i) => (
              <MatchBox key={i} m={m} you={you} current={!!m && m === cur} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function MatchBox({ m, you, current }: { m: Match | null; you: string; current: boolean }) {
  const row = (id: string | undefined) => {
    if (!id) return <div className="player tbd">TBD</div>;
    const elo = botOf(id)?.elo;
    const won = m?.winner === id;
    const lost = !!m?.winner && !won;
    return (
      <div className={`player ${id === "you" ? "me" : ""} ${won ? "won" : ""} ${lost ? "lost" : ""}`}>
        <span>{nameOf(id, you)}</span>
        {elo && <span className="muted">{elo}</span>}
      </div>
    );
  };
  return (
    <div className={`match ${current ? "current" : ""}`}>
      {row(m?.a)}
      {row(m?.b)}
    </div>
  );
}

