// The water simulation behind the ocean background, on a coarse grid of cells.
//
// - Flow: the mouse pushes the water along, and the flow is kept incompressible, so a stroke
//   curls into eddies that drift and die down. Gentle currents never stop.
// - Foam layers: the flow carries two sheets of foam (`moved`: how far the water in each cell has
//   travelled). They take turns: one dissolves while the other forms, and a dissolved sheet
//   starts again as fresh, unstretched foam. Stirred foam therefore never springs back, and
//   never stays smeared either.
// - Waves: the mouse also presses a groove in the surface that spreads out and fades.

// each frame the cursor closes this much of the gap to the real mouse, which rounds off jerks
const FOLLOW = 0.4;
const BRUSH = 2.2; // cells
const FLOW_BRUSH = 6; // cells
// how strongly touched water follows the cursor, its top speed (cells per frame), and how much
// of its speed it keeps each frame afterwards
const GRIP = 0.6;
const TOP_SPEED = 2.2;
const GLIDE = 0.965;
const PRESSURE_STEPS = 14;
// speed of the currents that are always there, in cells per frame
const CURRENT = 0.016;
/** seconds for one sheet of foam to form and dissolve again */
const LAYER_SECONDS = 30;

const WAVE_STEPS = 2;
const WAVE_SPEED = 0.2; // squared, in cells per step; must stay under 0.5 to be stable
const WAVE_DAMPING = 0.978;
const STIR_FADE = 0.97;

type Point = { x: number; y: number };
type Layer = { x: Float32Array; y: Float32Array; age: number; seed: [number, number] };

const freshSeed = (): [number, number] => [Math.random() * 40, Math.random() * 40];

export class WaterRipples {
  /** for each cell: distance moved x and y (in cells) for the first layer, then the second */
  readonly moved: Float32Array;
  /** for each cell: light on the waves, stirred-up foam, and two unused values */
  readonly surface: Float32Array;
  readonly layers: [Layer, Layer];

  private flowX: Float32Array;
  private flowY: Float32Array;
  private pressure: Float32Array;
  private excess: Float32Array; // where water is piling up, while the flow is being evened out
  private height: Float32Array;
  private before: Float32Array;
  private stirred: Float32Array;
  private spare: Float32Array;
  private spare2: Float32Array;
  private cursor: Point | null = null;
  private target: Point | null = null;
  private flowing = false;
  private waving = false;

  constructor(readonly columns: number, readonly rows: number) {
    const cells = () => new Float32Array(columns * rows);
    this.moved = new Float32Array(columns * rows * 4);
    this.surface = new Float32Array(columns * rows * 4);
    // the first layer starts fully formed and the second is about to begin
    this.layers = [
      { x: cells(), y: cells(), age: 0.5, seed: [0, 0] },
      { x: cells(), y: cells(), age: 0, seed: freshSeed() },
    ];
    this.flowX = cells();
    this.flowY = cells();
    this.pressure = cells();
    this.excess = cells();
    this.height = cells();
    this.before = cells();
    this.stirred = cells();
    this.spare = cells();
    this.spare2 = cells();
  }

  /** keeps the foam as it is when the window (and so the grid) changes size */
  copyFrom(old: WaterRipples) {
    const columns = Math.min(this.columns, old.columns);
    this.layers.forEach((layer, n) => {
      const from = old.layers[n];
      layer.age = from.age;
      layer.seed = from.seed;
      for (let y = 0; y < Math.min(this.rows, old.rows); y++) {
        const start = y * old.columns;
        layer.x.set(from.x.subarray(start, start + columns), y * this.columns);
        layer.y.set(from.y.subarray(start, start + columns), y * this.columns);
      }
    });
    this.pack();
  }

  /** how solid each layer's foam is, from 0 (dissolved) to 1; together they always make 1 */
  weights(): [number, number] {
    const first = 1 - Math.abs(this.layers[0].age * 2 - 1);
    const eased = first * first * (3 - 2 * first);
    return [eased, 1 - eased];
  }

  /** where the mouse is, in cells */
  moveTo(x: number, y: number) {
    this.target = { x, y };
    this.cursor ??= { x, y };
  }

  /** the mouse left: the next move starts a new stroke instead of joining up across the page */
  lift() {
    this.cursor = this.target = null;
  }

  splash(x: number, y: number) {
    this.press({ x, y }, { x, y }, BRUSH * 1.6, 1.2);
  }

  step(seconds: number, now: number) {
    this.followMouse();
    if (this.flowing) {
      this.driftFlow();
      this.balanceFlow();
    }
    for (const layer of this.layers) {
      layer.age += seconds / LAYER_SECONDS;
      if (layer.age >= 1) {
        // fully dissolved, so nobody sees it start over as fresh foam
        layer.age -= 1;
        layer.x.fill(0);
        layer.y.fill(0);
        layer.seed = freshSeed();
      }
    }
    this.carryFoam(now);
    if (this.waving) for (let i = 0; i < WAVE_STEPS; i++) this.spreadWaves();
    this.pack();
  }

  private followMouse() {
    const { cursor, target } = this;
    if (!cursor || !target) return;
    const next = {
      x: cursor.x + (target.x - cursor.x) * FOLLOW,
      y: cursor.y + (target.y - cursor.y) * FOLLOW,
    };
    const travelled = Math.hypot(next.x - cursor.x, next.y - cursor.y);
    if (travelled < 0.03) return;
    this.press(cursor, next, BRUSH, Math.min(travelled * 0.07, 0.2));
    this.push(cursor, next, travelled);
    this.cursor = next;
  }

  // runs `paint` over the cells near the whole line from a to b, with a soft 0-1 weight
  private stroke(a: Point, b: Point, radius: number, paint: (i: number, weight: number) => void) {
    const { columns, rows } = this;
    const reach = radius * 2.5;
    const dx = b.x - a.x, dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy || 1;
    const left = Math.max(1, Math.floor(Math.min(a.x, b.x) - reach));
    const right = Math.min(columns - 2, Math.ceil(Math.max(a.x, b.x) + reach));
    const bottom = Math.max(1, Math.floor(Math.min(a.y, b.y) - reach));
    const top = Math.min(rows - 2, Math.ceil(Math.max(a.y, b.y) + reach));
    for (let y = bottom; y <= top; y++) {
      for (let x = left; x <= right; x++) {
        const along = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / lengthSquared));
        const offX = x - a.x - dx * along, offY = y - a.y - dy * along;
        paint(y * columns + x, Math.exp(-(offX * offX + offY * offY) / (radius * radius)));
      }
    }
  }

  private press(a: Point, b: Point, radius: number, depth: number) {
    const { height, before, stirred } = this;
    this.stroke(a, b, radius, (i, weight) => {
      // moving both keeps the push gentle: it changes the height without adding a kick
      height[i] = Math.max(-1.2, height[i] - depth * weight);
      before[i] = Math.max(-1.2, before[i] - depth * weight);
      stirred[i] = Math.min(1, stirred[i] + depth * weight * 1.6);
    });
    this.waving = true;
  }

  private push(a: Point, b: Point, travelled: number) {
    const { flowX, flowY } = this;
    const speed = Math.min(travelled, TOP_SPEED) / travelled;
    const vx = (b.x - a.x) * speed, vy = (b.y - a.y) * speed;
    this.stroke(a, b, FLOW_BRUSH, (i, weight) => {
      flowX[i] += (vx - flowX[i]) * weight * GRIP;
      flowY[i] += (vy - flowY[i]) * weight * GRIP;
    });
    this.flowing = true;
  }

  // the flow carries itself along, which is what lets eddies travel
  private driftFlow() {
    const { columns, rows, flowX, flowY, spare, spare2 } = this;
    let fastest = 0;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < columns - 1; x++) {
        const i = y * columns + x;
        const sourceX = Math.max(0, Math.min(columns - 1.001, x - flowX[i]));
        const sourceY = Math.max(0, Math.min(rows - 1.001, y - flowY[i]));
        const left = Math.floor(sourceX), below = Math.floor(sourceY);
        const fx = sourceX - left, fy = sourceY - below;
        const at = below * columns + left, up = at + columns;
        const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
        spare[i] = (flowX[at] * a + flowX[at + 1] * b + flowX[up] * c + flowX[up + 1] * d) * GLIDE;
        spare2[i] = (flowY[at] * a + flowY[at + 1] * b + flowY[up] * c + flowY[up + 1] * d) * GLIDE;
        fastest = Math.max(fastest, Math.abs(spare[i]), Math.abs(spare2[i]));
      }
    }
    // the outermost cells hold still, so nothing flows through the edge of the screen
    for (let x = 0; x < columns; x++)
      for (const i of [x, (rows - 1) * columns + x]) spare[i] = spare2[i] = 0;
    for (let y = 0; y < rows; y++)
      for (const i of [y * columns, (y + 1) * columns - 1]) spare[i] = spare2[i] = 0;
    [this.flowX, this.spare] = [spare, flowX];
    [this.flowY, this.spare2] = [spare2, flowY];
    if (fastest < 0.004) {
      this.flowX.fill(0);
      this.flowY.fill(0);
      this.pressure.fill(0);
      this.flowing = false;
    }
  }

  // water can't pile up: find the pressure that evens it out and let it turn the flow aside
  private balanceFlow() {
    const { columns, rows, flowX, flowY, pressure, excess } = this;
    const each = (visit: (i: number) => void) => {
      for (let y = 1; y < rows - 1; y++)
        for (let i = y * columns + 1, end = i + columns - 2; i < end; i++) visit(i);
    };
    each((i) => {
      excess[i] = (flowX[i + 1] - flowX[i - 1] + flowY[i + columns] - flowY[i - columns]) / 2;
    });
    for (let n = 0; n < PRESSURE_STEPS; n++)
      each((i) => {
        pressure[i] = (pressure[i - 1] + pressure[i + 1] +
          pressure[i - columns] + pressure[i + columns] - excess[i]) / 4;
      });
    each((i) => {
      flowX[i] -= (pressure[i + 1] - pressure[i - 1]) / 2;
      flowY[i] -= (pressure[i + columns] - pressure[i - columns]) / 2;
    });
  }

  private carryFoam(now: number) {
    const { columns, rows, flowX, flowY } = this;
    // The steady currents: wide, slowly changing eddies. Each is a product of one wave across
    // and one wave up, so the sines are only worked out once per column and row.
    const eddies = [[0.055, 0.071, 0.11, 1], [0.12, 0.093, -0.17, 0.6], [0.031, 0.042, 0.07, 1.2]]
      .map(([kx, ky, turn, size], n) => {
        const wave = (count: number, k: number, phase: number) => ({
          sin: Float32Array.from({ length: count }, (_, i) => Math.sin(i * k + phase)),
          cos: Float32Array.from({ length: count }, (_, i) => Math.cos(i * k + phase)),
        });
        return {
          across: wave(columns, kx, now * turn + n * 2.1),
          up: wave(rows, ky, n * 1.3 - now * turn * 0.8),
          strength: CURRENT * size,
          // keeps the currents from piling water up where they meet
          balance: kx / ky,
        };
      });
    const next = this.layers.map(() => ({ x: this.takeSpare(), y: this.takeSpare() }));
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = y * columns + x;
        let vx = flowX[i], vy = flowY[i];
        for (const { across, up, strength, balance } of eddies) {
          vx += across.sin[x] * up.cos[y] * strength;
          vy -= across.cos[x] * up.sin[y] * strength * balance;
        }
        const sourceX = Math.max(0, Math.min(columns - 1.001, x - vx));
        const sourceY = Math.max(0, Math.min(rows - 1.001, y - vy));
        const left = Math.floor(sourceX), below = Math.floor(sourceY);
        const fx = sourceX - left, fy = sourceY - below;
        const at = below * columns + left, above = at + columns;
        const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy;
        for (let n = 0; n < 2; n++) {
          const from = this.layers[n], to = next[n];
          to.x[i] = from.x[at] * a + from.x[at + 1] * b + from.x[above] * c + from.x[above + 1] * d + vx;
          to.y[i] = from.y[at] * a + from.y[at + 1] * b + from.y[above] * c + from.y[above + 1] * d + vy;
        }
      }
    }
    this.layers.forEach((layer, n) => {
      this.pool.push(layer.x, layer.y);
      layer.x = next[n].x;
      layer.y = next[n].y;
    });
  }

  // arrays that get rewritten every frame are reused rather than thrown away
  private pool: Float32Array[] = [];
  private takeSpare() {
    return this.pool.pop() ?? new Float32Array(this.columns * this.rows);
  }

  private spreadWaves() {
    const { columns, rows, height, before, stirred, spare } = this;
    let most = 0;
    for (let y = 1; y < rows - 1; y++) {
      for (let i = y * columns + 1, end = i + columns - 2; i < end; i++) {
        const h = height[i];
        const around = height[i - 1] + height[i + 1] + height[i - columns] + height[i + columns];
        // `before` becomes the next height in place
        before[i] = (h + (h - before[i]) * WAVE_DAMPING + (around - 4 * h) * WAVE_SPEED) * 0.994;
        spare[i] = (stirred[i] * 0.6 + (stirred[i - 1] + stirred[i + 1] +
          stirred[i - columns] + stirred[i + columns]) * 0.1) * STIR_FADE;
        most = Math.max(most, Math.abs(before[i]), spare[i]);
      }
    }
    [this.height, this.before] = [before, height];
    [this.stirred, this.spare] = [spare, stirred];
    if (most < 0.004) {
      this.height.fill(0);
      this.before.fill(0);
      this.stirred.fill(0);
      this.waving = false;
    }
  }

  private pack() {
    const { columns, rows, height, stirred, moved, surface } = this;
    const [first, second] = this.layers;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const i = y * columns + x, at = i * 4;
        const edge = x === 0 || y === 0 || x === columns - 1 || y === rows - 1;
        const slopeX = edge ? 0 : height[i + 1] - height[i - 1];
        const slopeY = edge ? 0 : height[i + columns] - height[i - columns];
        // looking through a sloped surface shifts what's under it
        moved[at] = first.x[i] + slopeX * 6;
        moved[at + 1] = first.y[i] + slopeY * 6;
        moved[at + 2] = second.x[i] + slopeX * 6;
        moved[at + 3] = second.y[i] + slopeY * 6;
        surface[at] = slopeY * 1.2 - slopeX * 0.9;
        surface[at + 1] = edge ? 0 : stirred[i];
      }
    }
  }
}
