import { PHASE_COUNT, STEPS_PER_PHASE, TOTAL_STEPS } from '../data/home.js';

const WIDTH = 15;
const HEIGHT = 8;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const noiseFor = (seed, n) => {
  const value = Math.sin(n * 91.497 + seed * .113) * 43758.5453;
  return value - Math.floor(value);
};

export function phaseForStep(step) {
  return Math.min(PHASE_COUNT - 1, Math.max(0, Math.floor(step / STEPS_PER_PHASE)));
}

// These are procedural keyframes for an illustrative feature study rather than
// a neural network implementation or measured model output.
function keyframe(index, phase, x, y, seed) {
  const noise = noiseFor(seed, index * 1000 + x * 17 + y * 43);
  const peak = (cx, cy, spread) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / spread);

  if (index === 0) {
    const contour = 4 + 1.6 * Math.sin(x * .47 + seed % 5 * .13);
    const scene = y > contour ? .83 : .08;
    const edge = Math.exp(-((y - contour) ** 2) / 1.15);
    const fineEdge = Math.exp(-((y - contour) ** 2) / .46);
    const light = .16 + x / 14 * .24 + y / 7 * .31;
    const values = [
      scene * .27 + noise * .10,
      scene * .31 + edge * .43 + noise * .07,
      edge * .83 + noise * .09,
      .28 * edge + .70 * fineEdge + noise * .06,
      light * .85 + scene * .16 + noise * .06,
      scene * .56 + .24 * light + noise * .09,
      scene * .69 + fineEdge * .22 + noise * .07,
      scene * .78 + edge * .17 + noise * .08,
    ];
    return values[phase];
  }

  if (index === 1) {
    const offset = seed % 3;
    const local = peak(4 + offset, 3, 1.8) + peak(10, 5, 1.8);
    const fine = peak(4 + offset, 3, 3.5) + peak(10, 5, 3.5);
    const medium = peak(5 + offset, 3.5, 11) + .51 * peak(10, 5, 9);
    const context = peak(7, 3.5, 32);
    const values = [
      local * .75,
      local * .56 + fine * .42,
      fine * .76 + .24 * local,
      medium * .54 + .19 * fine,
      medium * .36 + context * .44,
      context * .91,
      context * .44 + medium * .22 + local * .46,
      context * .36 + local * .69 + medium * .17,
    ];
    return values[phase] + noise * .07;
  }

  if (index === 2) {
    const left = peak(5.3 + seed % 3 * .25, 2.6, 5.8);
    const right = peak(8.4, 5.0, 6.4);
    const alignedLeft = peak(4.5, 3.4, 6.2);
    const alignedRight = peak(9.7, 4.4, 6.2);
    const shared = peak(7, 3.9, 22);
    const values = [
      left * .84,
      right * .88,
      left * .56 + right * .56,
      alignedLeft * .64 + alignedRight * .64,
      shared * .58 + alignedLeft * .28 + alignedRight * .28,
      alignedLeft * .82 + alignedRight * .45 + shared * .12,
      alignedLeft * .72 + alignedRight * .73 + shared * .16,
      alignedLeft * .76 + alignedRight * .76 + shared * .32,
    ];
    return values[phase] + noise * .08;
  }

  const group = Math.floor(x / 3) + Math.floor(y / 2) * 5;
  const groupValue = noiseFor(seed, group + 301);
  const patch = noiseFor(seed, Math.floor(x / 5) * 13 + Math.floor(y / 4) + 800);
  const kept = (group + seed % 3) % 3 === 0;
  const values = [
    noise * .72,
    groupValue * .48 + noise * .26,
    groupValue * .84,
    groupValue * .46 + patch * .43,
    kept ? groupValue * .68 + .22 : groupValue * .24,
    kept ? groupValue * .75 + .16 : .07 + noise * .10,
    kept ? groupValue * .81 + .10 : patch * .15,
    kept ? groupValue * .89 + .08 : patch * .23,
  ];
  return values[phase];
}

export function featureFrame(index, step, seed) {
  step = clamp(Math.floor(step), 0, TOTAL_STEPS - 1);
  const phase = phaseForStep(step);
  const within = step % STEPS_PER_PHASE;
  const cells = Array.from({length: WIDTH * HEIGHT}, (_, n) => {
    const x = n % WIDTH;
    const y = Math.floor(n / WIDTH);
    const after = keyframe(index, phase, x, y, seed);
    const before = phase === 0 ? after * .65 : keyframe(index, phase - 1, x, y, seed);
    const t = phase === 0 ? within / (STEPS_PER_PHASE - 1) : (within + 1) / STEPS_PER_PHASE;
    // Every microstep advances the map; the same seed and step are reproducible.
    const movement = Math.sin(step * .55 + x * .44 + y * .39 + index) * .012;
    return clamp(lerp(before, after, t) + movement, .03, 1);
  });
  const columns = Array.from({length: WIDTH}, (_, x) => {
    let total = 0;
    for (let y = 0; y < HEIGHT; y++) total += cells[y * WIDTH + x];
    return total / HEIGHT;
  });
  const responses = Array.from({length: 16}, (_, j) => {
    const x = j * (WIDTH-1) / 15;
    const low = Math.floor(x);
    const high = Math.min(WIDTH - 1, low + 1);
    const response = lerp(columns[low], columns[high], x - low);
    const weight = .83 + .28 * noiseFor(seed, j * 7 + index * 33 + 923);
    return clamp(response * 1.75 * weight, .06, 1);
  });
  return { phase, cells, responses };
}
