export interface BotLevel {
  id: number;
  name: string;
  elo: number;
  skill: number;
  depth: number;
  /** Chance of replacing the engine move with a random legal move. */
  blunder: number;
}

// Ratings are approximate: they set the bot's rating for Glicko updates, not a calibrated strength.
export const BOTS: BotLevel[] = [
  { id: 1, name: "Pip", elo: 500, skill: 0, depth: 1, blunder: 0.45 },
  { id: 2, name: "Maple", elo: 800, skill: 0, depth: 1, blunder: 0.25 },
  { id: 3, name: "Jasper", elo: 1100, skill: 2, depth: 2, blunder: 0.12 },
  { id: 4, name: "Nova", elo: 1400, skill: 5, depth: 4, blunder: 0.05 },
  { id: 5, name: "Orion", elo: 1700, skill: 9, depth: 6, blunder: 0.02 },
  { id: 6, name: "Atlas", elo: 2000, skill: 13, depth: 8, blunder: 0 },
  { id: 7, name: "Titan", elo: 2300, skill: 17, depth: 11, blunder: 0 },
  { id: 8, name: "Stockfish", elo: 2800, skill: 20, depth: 15, blunder: 0 },
];
