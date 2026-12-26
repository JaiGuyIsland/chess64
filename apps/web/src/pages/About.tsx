export function AboutPage() {
  return (
    <div className="side" style={{ maxWidth: 760 }}>
      <h2>About chess64</h2>
      <div className="panel">
        chess64 is a free chess site that runs entirely in your browser: play bots, review games with an engine, train with puzzles, lessons and openings, and
        climb a ladder of tournaments. Nothing is sent to a server: your ratings and games live in this browser only.
      </div>
      <div className="panel">
        <b>Tips</b>
        <ul>
          <li><b>Premoves:</b> while the bot is thinking, drag a piece to queue your next move. It plays automatically if it's legal.</li>
          <li><b>Arrows:</b> right-click and drag on the board to draw an arrow; right-click a square to circle it.</li>
          <li><b>Chess960:</b> choose "Chess960" in Play setup. To castle, drag your king onto the rook you want to castle with.</li>
          <li><b>Analysis:</b> use the arrow keys to step through a game; click a key moment in the Coach panel to practice a better move.</li>
          <li><b>Install it:</b> in Chrome or Safari, "Add to Home Screen" gives you an app that works offline.</li>
          <li><b>Backups:</b> Profile → Download backup saves your data, and Restore moves it to another device.</li>
        </ul>
      </div>
      <div className="panel">
        <b>Credits</b>
        <ul>
          <li><a href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">stockfish.js</a>, the Stockfish chess engine compiled to WebAssembly (GPL-3.0)</li>
          <li><a href="https://github.com/lichess-org/chessground" target="_blank" rel="noreferrer">Chessground</a>, the Lichess board (GPL-3.0)</li>
          <li><a href="https://github.com/jhlywa/chess.js" target="_blank" rel="noreferrer">chess.js</a> and <a href="https://github.com/niklasf/chessops" target="_blank" rel="noreferrer">chessops</a>, chess rules</li>
          <li><a href="https://database.lichess.org/#puzzles" target="_blank" rel="noreferrer">Lichess puzzle database</a> (CC0)</li>
        </ul>
        chess64 is open source under the GPL-3.0 license.
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="side" style={{ maxWidth: 560 }}>
      <h2>Page not found</h2>
      <div className="muted">That page doesn't exist.</div>
      <div className="controls"><a className="btn primary" href="#/play" style={{ textDecoration: "none" }}>Back to Play</a></div>
    </div>
  );
}
