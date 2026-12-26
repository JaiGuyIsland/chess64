import { useEffect, useRef } from "react";
import { Chessground } from "@lichess-org/chessground";
import type { Api } from "@lichess-org/chessground/api";
import type { DrawShape } from "@lichess-org/chessground/draw";
import type { Key } from "@lichess-org/chessground/types";
import type { Color, Dests } from "@chess64/chess-core";

export interface BoardProps {
  fen: string;
  turnColor: Color;
  /** Legal destinations; pass undefined/empty to make the board read-only. */
  dests?: Dests;
  check?: boolean;
  lastMove?: [string, string];
  orientation: Color;
  onMove?: (from: string, to: string) => void;
  arrows?: { from: string; to: string; brush?: string }[];
  highlight?: string;
  /** Let pieces be moved anywhere (position editor). */
  free?: boolean;
  onSelect?: (square: string) => void;
  /** Allow queueing a move for the player's color while the opponent is to move. */
  premove?: boolean;
}

const destsKey = (d?: Dests) => (d ? [...d].map(([k, v]) => k + ":" + v.join(",")).join("|") : "");

export function Board({ fen, turnColor, dests, check, lastMove, orientation, onMove, arrows, highlight, free, onSelect, premove }: BoardProps) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const destsRef = useRef(dests);
  destsRef.current = dests;

  useEffect(() => {
    if (!el.current) return;
    api.current = Chessground(el.current, {
      movable: { free: false, events: { after: (o, d) => onMoveRef.current?.(o, d) } },
      draggable: { showGhost: true },
      events: { select: (k) => onSelectRef.current?.(k) },
      highlight: { lastMove: true, check: true },
      animation: { enabled: true, duration: 220 },
      drawable: { enabled: true, visible: true }, // right-click and drag to draw arrows
    });
    return () => api.current?.destroy();
  }, []);

  // Position. Only runs when the position actually changes, so arrows drawn by the user are not wiped.
  const lastKey = lastMove ? lastMove.join("") : "";
  useEffect(() => {
    api.current?.set({
      fen,
      turnColor,
      orientation,
      check: !!check,
      lastMove: lastMove as Key[] | undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, turnColor, orientation, check, lastKey]);

  // Interaction: who can move where, and premoves.
  const dKey = destsKey(dests);
  useEffect(() => {
    const a = api.current;
    if (!a) return;
    const playable = !!destsRef.current && destsRef.current.size > 0;
    a.set({
      viewOnly: false,
      movable: {
        free: !!free,
        color: free ? "both" : premove ? orientation : playable ? turnColor : undefined,
        dests: (destsRef.current ?? new Map()) as Map<Key, Key[]>,
      },
      premovable: { enabled: !!premove, showDests: true },
    });
    if (!premove) a.cancelPremove();
    else if (turnColor === orientation) a.playPremove(); // fires onMove if a premove was queued
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dKey, free, premove, turnColor, orientation]);

  // Engine arrows / highlights (kept separate from user-drawn shapes).
  const arrowKey = (arrows ?? []).map((a) => a.from + a.to + (a.brush ?? "")).join("|") + "#" + (highlight ?? "");
  useEffect(() => {
    const shapes: DrawShape[] = (arrows ?? []).map((a) => ({ orig: a.from as Key, dest: a.to as Key, brush: a.brush ?? "green" }));
    if (highlight) shapes.push({ orig: highlight as Key, brush: "yellow" });
    api.current?.set({ drawable: { autoShapes: shapes } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrowKey]);

  return <div ref={el} style={{ width: "100%", height: "100%" }} />;
}
