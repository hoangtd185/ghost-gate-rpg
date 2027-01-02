// Will-o'-wisp as pixel art: a small ghost flame that flickers. (x, y) = its middle, in world units
import { shade } from './draw.js';

const WISP_ART = [
  ['....1....', '...1.....', '..11.1...', '..121....', '.1122.1..', '.12221...', '.122321..', '1223321..', '1233321..', '1233321..', '.12321...', '..111....'],
  ['.....1...', '..1......', '...11....', '...121...', '.11221...', '..122211.', '.1223221.', '.1233221.', '.1233321.', '.1233321.', '..12321..', '...111...'],
];

export function drawWisp(ctx, x, y, color, t) {
  const art = WISP_ART[Math.floor(t * 7) % WISP_ART.length], px = 1 / 2.2;
  const tones = [null, color, shade(color, 0.55), '#ffffff'];
  ctx.save();
  const x0 = x - 4.5 * px, y0 = y - 6.5 * px;
  art.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') { ctx.fillStyle = tones[+row[i]]; ctx.fillRect(x0 + i * px, y0 + j * px, px + 0.05, px + 0.05); } });
  ctx.restore();
}
