import { Component, type ReactNode } from "react";

/** Shows a friendly message instead of a blank screen if something throws while rendering. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="side" style={{ maxWidth: 560, margin: "40px auto" }}>
        <h2>Something went wrong</h2>
        <div className="panel">
          <div className="muted">{this.state.error.message}</div>
        </div>
        <div className="controls">
          <button className="btn primary" onClick={() => window.location.reload()}>Reload</button>
          <button
            className="btn danger"
            onClick={() => {
              if (confirm("This deletes all saved ratings, games and progress in this browser. Continue?")) {
                localStorage.clear();
                window.location.hash = "";
                window.location.reload();
              }
            }}
          >
            Reset saved data
          </button>
        </div>
        <div className="muted">If this keeps happening, resetting your saved data usually fixes it. Download a backup from the Profile page first if you can.</div>
      </div>
    );
  }
}
