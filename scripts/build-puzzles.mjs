// Usage: node scripts/build-puzzles.mjs <lichess_puzzle_sample.csv> <out.json>
// Source data: https://database.lichess.org/#puzzles (CC0)
import { readFileSync, writeFileSync } from "node:fs";
const [, , input, output] = process.argv;
const lines = readFileSync(input, "utf8").split("\n").slice(1).filter(Boolean);
const rows = lines.map((l) => l.split(",")).map((c) => ({
  id: c[0], fen: c[1], moves: c[2], rating: +c[3], pop: +c[5], plays: +c[6], themes: c[7],
})).filter((r) => r.pop >= 90 && r.plays >= 500);
// bucket by 100 rating points, take up to 70 per bucket
const buckets = new Map();
for (const r of rows) {
  const b = Math.floor(r.rating / 100);
  if (!buckets.has(b)) buckets.set(b, []);
  if (buckets.get(b).length < 70) buckets.get(b).push(r);
}
const out = [...buckets.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, v]) => v)
  .map((r) => [r.id, r.fen, r.moves, r.rating, r.themes]);
writeFileSync(output, JSON.stringify(out));
console.log(`wrote ${out.length} puzzles`);
