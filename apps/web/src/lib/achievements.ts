import type { Data, SavedGame } from "./store";
import { dailyStreak } from "./dates";
import { LESSONS } from "./lessons";
import { OPENINGS } from "./openingTrainer";

export interface Achievement { id: string; icon: string; title: string; desc: string; test: (d: Data) => boolean }

export const isWin = (g: SavedGame) => g.result !== "1/2-1/2" && (g.result === "1-0") === (g.userColor === "white");
const wins = (d: Data) => d.games.filter(isWin);
const bestRating = (d: Data) => Math.max(d.ratings.bullet.rating, d.ratings.blitz.rating, d.ratings.rapid.rating);

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first_win", icon: "🏆", title: "First victory", desc: "Win a game against a bot", test: (d) => wins(d).length >= 1 },
  { id: "ten_games", icon: "🎲", title: "Regular", desc: "Play 10 games", test: (d) => d.games.length >= 10 },
  { id: "mate", icon: "♚", title: "Checkmate!", desc: "Win a game by checkmate", test: (d) => wins(d).some((g) => g.reason === "checkmate") },
  { id: "beat_1400", icon: "🥈", title: "Climbing", desc: "Beat a bot rated 1400+", test: (d) => wins(d).some((g) => g.botElo >= 1400) },
  { id: "beat_2000", icon: "🥇", title: "Giant killer", desc: "Beat a bot rated 2000+", test: (d) => wins(d).some((g) => g.botElo >= 2000) },
  { id: "beat_sf", icon: "🤖", title: "Man vs. machine", desc: "Beat the 2800 Stockfish bot", test: (d) => wins(d).some((g) => g.botElo >= 2800) },
  { id: "rating_1600", icon: "📈", title: "Rising", desc: "Reach a 1600 game rating", test: (d) => bestRating(d) >= 1600 },
  { id: "puzzles_10", icon: "🧩", title: "Puzzler", desc: "Solve 10 puzzles", test: (d) => d.solvedPuzzles.length >= 10 },
  { id: "puzzles_100", icon: "🧠", title: "Tactician", desc: "Solve 100 puzzles", test: (d) => d.solvedPuzzles.length >= 100 },
  { id: "puzzle_1500", icon: "🎯", title: "Sharp", desc: "Reach a 1500 puzzle rating", test: (d) => d.ratings.puzzle.rating >= 1500 },
  { id: "rush_10", icon: "⚡", title: "Rusher", desc: "Score 10 in Puzzle Rush", test: (d) => d.rushBest >= 10 },
  { id: "rush_25", icon: "🔥", title: "On fire", desc: "Score 25 in Puzzle Rush", test: (d) => d.rushBest >= 25 },
  { id: "daily_3", icon: "📅", title: "Habit", desc: "Solve the daily puzzle 3 days in a row", test: (d) => dailyStreak(d.dailyDone) >= 3 },
  { id: "daily_7", icon: "🗓️", title: "Dedicated", desc: "Solve the daily puzzle 7 days in a row", test: (d) => dailyStreak(d.dailyDone) >= 7 },
  { id: "lesson_1", icon: "📘", title: "Student", desc: "Finish a lesson", test: (d) => d.lessonsDone.length >= 1 },
  { id: "lessons_all", icon: "🎓", title: "Graduate", desc: "Finish every lesson", test: (d) => d.lessonsDone.length >= LESSONS.length },
  { id: "book_3", icon: "📖", title: "Bookworm", desc: "Complete 3 opening lines", test: (d) => d.openingsDone.length >= 3 },
  { id: "book_all", icon: "🏛️", title: "Theory master", desc: "Complete every opening in the trainer", test: (d) => new Set(d.openingsDone.map((x) => x.split(":")[0])).size >= OPENINGS.length },
  { id: "champion", icon: "🏆", title: "Champion", desc: "Win a tournament", test: (d) => d.trophies.length >= 1 },
  { id: "master_champion", icon: "👑", title: "Master champion", desc: "Win the Master Cup", test: (d) => d.trophies.includes("master") },
  { id: "analyst", icon: "🔍", title: "Analyst", desc: "Review a game with the engine", test: (d) => d.analyses >= 1 },
];

export function newlyUnlocked(d: Data): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !d.achievements[a.id] && a.test(d));
}

export function xpOf(d: Data): number {
  return (
    d.games.length * 20 + wins(d).length * 30 + d.solvedPuzzles.length * 5 + d.lessonsDone.length * 50 + d.openingsDone.length * 40 + d.trophies.length * 150 +
    Object.keys(d.achievements).length * 100 + d.rushBest * 10
  );
}

export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 40)) + 1;
  const floor = 40 * (level - 1) ** 2;
  const ceil = 40 * level ** 2;
  return { level, into: xp - floor, need: ceil - floor };
}
