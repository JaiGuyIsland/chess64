export interface Glicko { rating: number; rd: number; vol: number }
export const DEFAULT_GLICKO: Glicko = { rating: 1500, rd: 350, vol: 0.06 };

const Q = 173.7178;
const TAU = 0.5;
const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
const E = (mu: number, muJ: number, phiJ: number) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

/** One Glicko-2 rating update against a single opponent. score: 1 win, 0.5 draw, 0 loss. */
export function glickoUpdate(p: Glicko, opp: { rating: number; rd: number }, score: number): Glicko {
  const mu = (p.rating - 1500) / Q;
  const phi = p.rd / Q;
  const muJ = (opp.rating - 1500) / Q;
  const phiJ = opp.rd / Q;
  const gj = g(phiJ);
  const e = E(mu, muJ, phiJ);
  const v = 1 / (gj * gj * e * (1 - e));
  const delta = v * gj * (score - e);

  const a = Math.log(p.vol * p.vol);
  const f = (x: number) => {
    const ex = Math.exp(x);
    return (ex * (delta * delta - phi * phi - v - ex)) / (2 * (phi * phi + v + ex) ** 2) - (x - a) / (TAU * TAU);
  };
  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else {
    let k = 1;
    while (f(a - k * TAU) < 0) k++;
    B = a - k * TAU;
  }
  let fA = f(A), fB = f(B);
  while (Math.abs(B - A) > 1e-6) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
    B = C; fB = fC;
  }
  const newVol = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + newVol * newVol);
  const newPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const newMu = mu + newPhi * newPhi * gj * (score - e);
  return { rating: newMu * Q + 1500, rd: Math.min(350, newPhi * Q), vol: newVol };
}
