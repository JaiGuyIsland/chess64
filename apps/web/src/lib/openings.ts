// Small opening-name lookup keyed by SAN move prefix. Longest match wins.
const OPENINGS: [string, string][] = [
  ["e4", "King's Pawn Game"], ["e4 e5", "Open Game"], ["e4 e5 Nf3 Nc6", "King's Knight Opening"],
  ["e4 e5 Nf3 Nc6 Bb5", "Ruy Lopez"], ["e4 e5 Nf3 Nc6 Bb5 a6", "Ruy Lopez: Morphy Defense"],
  ["e4 e5 Nf3 Nc6 Bc4", "Italian Game"], ["e4 e5 Nf3 Nc6 Bc4 Bc5", "Italian Game: Giuoco Piano"],
  ["e4 e5 Nf3 Nc6 Bc4 Nf6", "Italian Game: Two Knights Defense"], ["e4 e5 Nf3 Nc6 d4", "Scotch Game"],
  ["e4 e5 Nf3 Nf6", "Petrov's Defense"], ["e4 e5 Nf3 d6", "Philidor Defense"], ["e4 e5 f4", "King's Gambit"],
  ["e4 e5 Nc3", "Vienna Game"], ["e4 e5 Bc4", "Bishop's Opening"], ["e4 e5 Nf3 Nc6 Nc3 Nf6", "Four Knights Game"],
  ["e4 c5", "Sicilian Defense"], ["e4 c5 Nf3 d6", "Sicilian: Najdorf/Dragon setup"], ["e4 c5 Nf3 Nc6", "Sicilian: Old Sicilian"],
  ["e4 c5 Nf3 e6", "Sicilian: Kan/Taimanov setup"], ["e4 c5 c3", "Sicilian: Alapin"],
  ["e4 e6", "French Defense"], ["e4 e6 d4 d5", "French Defense"], ["e4 c6", "Caro-Kann Defense"],
  ["e4 c6 d4 d5", "Caro-Kann Defense: Main Line"], ["e4 d5", "Scandinavian Defense"], ["e4 d6", "Pirc Defense"],
  ["e4 g6", "Modern Defense"], ["e4 Nf6", "Alekhine's Defense"],
  ["d4", "Queen's Pawn Game"], ["d4 d5", "Closed Game"], ["d4 d5 c4", "Queen's Gambit"],
  ["d4 d5 c4 e6", "Queen's Gambit Declined"], ["d4 d5 c4 dxc4", "Queen's Gambit Accepted"],
  ["d4 d5 c4 c6", "Slav Defense"], ["d4 Nf6", "Indian Defense"], ["d4 Nf6 c4 g6", "King's Indian / Grünfeld setup"],
  ["d4 Nf6 c4 e6", "Indian: Nimzo/Queen's Indian setup"], ["d4 Nf6 c4 e6 Nc3 Bb4", "Nimzo-Indian Defense"],
  ["d4 Nf6 Bg5", "Trompowsky Attack"], ["d4 d5 Bf4", "London System"], ["d4 Nf6 Nf3 g6 Bf4", "London System"],
  ["c4", "English Opening"], ["Nf3", "Réti Opening"], ["Nf3 d5 g3", "Réti: King's Indian Attack"],
  ["f4", "Bird's Opening"], ["b3", "Nimzo-Larsen Attack"], ["g3", "King's Fianchetto Opening"], ["b4", "Polish Opening"],
];

export function openingName(sans: string[]): string | null {
  let best: string | null = null;
  let bestLen = 0;
  for (const [line, name] of OPENINGS) {
    const parts = line.split(" ");
    if (parts.length <= sans.length && parts.length > bestLen && parts.every((p, i) => sans[i] === p)) {
      best = name;
      bestLen = parts.length;
    }
  }
  return best;
}
