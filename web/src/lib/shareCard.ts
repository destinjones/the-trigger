/**
 * The result card people download or send from /calculator: what goes in the
 * household link, and the words on the card. Pure apart from drawCard.
 */
export interface Household {
  adults: number;
  children: number;
}

const clamp = (v: string | null, min: number, max: number, fallback: number) => {
  const n = v === null || v === '' ? NaN : Number(v);
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function parseHousehold(search: string): Household {
  const q = new URLSearchParams(search);
  return { adults: clamp(q.get('adults'), 1, 8, 2), children: clamp(q.get('children'), 0, 8, 0) };
}

export const householdQuery = (h: Household) => `?adults=${h.adults}&children=${h.children}`;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function cardLines(h: Household, perMonth: string, plan: string) {
  return {
    who: `My household of ${count(h.adults, 'adult', 'adults')}${h.children ? ` and ${count(h.children, 'child', 'children')}` : ''}`,
    figure: `${perMonth} a month`,
    what: `if ${plan} passed as written.`,
    caveat: 'It is not law. Figures use the sponsor\'s own estimates.',
  };
}

export function drawCard(canvas: HTMLCanvasElement, lines: ReturnType<typeof cardLines>, url: string): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim();
  canvas.width = 1200;
  canvas.height = 630;
  g.fillStyle = token('--bg');
  g.fillRect(0, 0, 1200, 630);
  const text = (s: string, y: number, size: number, colour: string, face = '--f-sans', weight = 400) => {
    g.fillStyle = token(colour);
    let px = size;
    do g.font = `${weight} ${px}px ${token(face)}`; while (g.measureText(s).width > 1040 && --px > 12);
    g.fillText(s, 80, y);
  };
  text('THE TRIGGER_', 100, 30, '--mut', '--f-mono', 500);
  text(lines.who, 220, 40, '--fg');
  text(lines.figure, 350, 120, '--acc', '--f-mono', 500);
  text(lines.what, 430, 36, '--fg');
  text(lines.caveat, 490, 26, '--mut');
  text(url, 570, 24, '--mut', '--f-mono');
}
