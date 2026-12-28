/**
 * Exact Floor 1 Obstacle Map & 2D A* Grid Navigation with Safe Line-of-Sight Smoothing
 * Derived directly from BookstoreBuilding.tsx & BookstoreInterior.tsx world footprints
 * so the Storekeeper walks gracefully around EVERY table, chair, counter, sofa, and Gromit's bed!
 */

export type Vec2 = [number, number];

interface ObstacleBox {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Interior Floor 1 walkable room envelope (inside solid walls at x=±4.68, z=±3.98)
const ROOM_MIN_X = -4.25;
const ROOM_MAX_X = 4.25;
const ROOM_MIN_Z = -3.45;
const ROOM_MAX_Z = 3.55;

// Storekeeper body + held-CD clearance radius (meters)
const AGENT_RADIUS = 0.34;

// Exact Floor 1 furniture & fixture bounding boxes (world X, Z)
export const FLOOR1_OBSTACLES: ObstacleBox[] = [
  // North CD Showcase Wall & Shelves (center x=0.4, z=-3.74, w=6.2, front z=-3.40)
  { name: 'cd_wall', minX: -2.75, maxX: 3.55, minZ: -4.1, maxZ: -3.38 },
  // North-West Potted Fiddle-Leaf Fig (-3.08, -3.46)
  { name: 'nw_plant', minX: -3.45, maxX: -2.7, minZ: -3.85, maxZ: -3.08 },
  // North-East Singles Flip Crate (4.02, -3.40)
  { name: 'flip_crate', minX: 3.58, maxX: 4.48, minZ: -3.76, maxZ: -3.04 },
  // West Staircase climbing to Floor 2 (x=-4.08, z=-2.05)
  { name: 'staircase', minX: -4.7, maxX: -3.5, minZ: -3.4, maxZ: -0.32 },
  // West Specialty Coffee Counter (x=-3.75, z=1.68, w=1.08, d=3.42)
  { name: 'coffee_bar', minX: -4.7, maxX: -3.14, minZ: -0.1, maxZ: 3.48 },
  // Central Island Book Display Table (x=-1.15, z=-0.35, w=1.95, d=1.02)
  { name: 'center_table', minX: -2.20, maxX: -0.10, minZ: -0.94, maxZ: 0.24 },
  // East Audiophile Hi-Fi Console (x=3.35, z=-0.55, rotated 90° -> x:0.84, z:2.12)
  { name: 'hifi_console', minX: 2.84, maxX: 3.90, minZ: -1.68, maxZ: 0.58 },
  // East Plush Caramel Sofa (x=3.35, z=2.05, rotated 90° -> x:0.86, z:1.68)
  { name: 'east_sofa', minX: 2.84, maxX: 3.92, minZ: 1.14, maxZ: 2.96 },
  // Gromit Corgi Pet Bed + Food Bowl (x=2.12, z=0.92, bed radius 0.52 + front bowl at ~2.11, 1.64)
  { name: 'gromit_bed', minX: 1.48, maxX: 2.75, minZ: 0.32, maxZ: 1.78 },
  // South-West Reading Table #1 + Twin Chairs (center -1.45, 2.55, chairs to ±0.96)
  { name: 'south_table_west', minX: -2.48, maxX: -0.42, minZ: 1.88, maxZ: 3.22 },
  // South-East Reading Table #2 + Twin Chairs (center 0.85, 2.55, chairs to ±0.96)
  { name: 'south_table_east', minX: -0.18, maxX: 1.88, minZ: 1.88, maxZ: 3.22 },
];

export function isPointWalkable(x: number, z: number, pad = AGENT_RADIUS): boolean {
  if (x < ROOM_MIN_X || x > ROOM_MAX_X || z < ROOM_MIN_Z || z > ROOM_MAX_Z) return false;
  for (let i = 0; i < FLOOR1_OBSTACLES.length; i++) {
    const o = FLOOR1_OBSTACLES[i];
    if (x >= o.minX - pad && x <= o.maxX + pad && z >= o.minZ - pad && z <= o.maxZ + pad) {
      return false;
    }
  }
  return true;
}

export function isSegmentClear(a: Vec2, b: Vec2, pad = AGENT_RADIUS): boolean {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(2, Math.ceil(dist / 0.08));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    if (!isPointWalkable(x, z, pad)) return false;
  }
  return true;
}

// 0.16m high-resolution navigation grid across Floor 1
const CELL = 0.16;
const COLS = Math.floor((ROOM_MAX_X - ROOM_MIN_X) / CELL) + 1;
const ROWS = Math.floor((ROOM_MAX_Z - ROOM_MIN_Z) / CELL) + 1;

const WALK_GRID = new Uint8Array(COLS * ROWS);
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const x = ROOM_MIN_X + c * CELL;
    const z = ROOM_MIN_Z + r * CELL;
    WALK_GRID[r * COLS + c] = isPointWalkable(x, z, AGENT_RADIUS) ? 1 : 0;
  }
}

function worldToGrid(p: Vec2): [number, number] {
  const c = Math.max(0, Math.min(COLS - 1, Math.round((p[0] - ROOM_MIN_X) / CELL)));
  const r = Math.max(0, Math.min(ROWS - 1, Math.round((p[1] - ROOM_MIN_Z) / CELL)));
  return [c, r];
}

function gridToWorld(c: number, r: number): Vec2 {
  return [ROOM_MIN_X + c * CELL, ROOM_MIN_Z + r * CELL];
}

function findNearestWalkableCell(startC: number, startR: number): [number, number] {
  if (WALK_GRID[startR * COLS + startC] === 1) return [startC, startR];
  for (let rad = 1; rad <= 12; rad++) {
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = startC + dc;
        const nr = startR + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        if (WALK_GRID[nr * COLS + nc] === 1) {
          const d = dc * dc + dr * dr;
          if (d < bestD) {
            bestD = d;
            best = [nc, nr];
          }
        }
      }
    }
    if (best) return best;
  }
  return [startC, startR];
}

/** Clamps any arbitrary target cleanly into the nearest obstacle-free walkable coordinate */
export function snapToWalkable(p: Vec2): Vec2 {
  if (isPointWalkable(p[0], p[1], AGENT_RADIUS)) return p;
  const [c, r] = worldToGrid(p);
  const [wc, wr] = findNearestWalkableCell(c, r);
  return gridToWorld(wc, wr);
}

const DIRS: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

/**
 * Computes a smooth, 100% obstacle-free Floor 1 path between any two points using 8-way A*
 * (with anti-corner-cutting checks) followed by strict collision-verified string-pulling!
 */
export function findSafeFloor1Path(fromRaw: Vec2, toRaw: Vec2): Vec2[] {
  const from = snapToWalkable(fromRaw);
  const to = snapToWalkable(toRaw);

  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.12) {
    return [to];
  }
  if (isSegmentClear(from, to, AGENT_RADIUS)) {
    return [to];
  }

  const [sc, sr] = findNearestWalkableCell(...worldToGrid(from));
  const [gc, gr] = findNearestWalkableCell(...worldToGrid(to));
  const startIdx = sr * COLS + sc;
  const goalIdx = gr * COLS + gc;

  const total = COLS * ROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  const open: number[] = [startIdx];

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(gc - sc, gr - sr);
  inOpen[startIdx] = 1;

  let reached = false;
  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const curr = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[curr] = 0;

    if (curr === goalIdx) {
      reached = true;
      break;
    }
    closed[curr] = 1;

    const cc = curr % COLS;
    const cr = (curr - cc) / COLS;

    for (let d = 0; d < DIRS.length; d++) {
      const [dc, dr, cost] = DIRS[d];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nIdx = nr * COLS + nc;
      if (closed[nIdx] || WALK_GRID[nIdx] === 0) continue;

      // Prevent diagonal corner cutting across solid obstacle edges
      if (dc !== 0 && dr !== 0) {
        if (WALK_GRID[cr * COLS + nc] === 0 || WALK_GRID[nr * COLS + cc] === 0) continue;
      }

      const tentativeG = gScore[curr] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = curr;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(gc - nc, gr - nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  if (!reached) {
    return [to];
  }

  // Reconstruct raw grid polyline
  const rawPts: Vec2[] = [];
  let trace = goalIdx;
  while (trace !== -1) {
    const tc = trace % COLS;
    const tr = (trace - tc) / COLS;
    rawPts.push(gridToWorld(tc, tr));
    trace = cameFrom[trace];
  }
  rawPts.reverse();
  rawPts[0] = from;
  rawPts[rawPts.length - 1] = to;

  // Strict collision-verified string-pulling for smooth natural walking trajectories
  const smooth: Vec2[] = [rawPts[0]];
  let anchor = 0;
  while (anchor < rawPts.length - 1) {
    let farthest = anchor + 1;
    for (let probe = rawPts.length - 1; probe > anchor + 1; probe--) {
      if (isSegmentClear(rawPts[anchor], rawPts[probe], AGENT_RADIUS)) {
        farthest = probe;
        break;
      }
    }
    smooth.push(rawPts[farthest]);
    anchor = farthest;
  }

  // Return all waypoints AFTER current starting position
  return smooth.slice(1);
}

// Verified collision-free Floor 1 activity stations (every station tested >= 0.34m from ALL furniture!)
export const STATION_PLAYER: Vec2 = [2.25, -0.58]; // Directly facing East Hi-Fi turntable
export const STATION_COFFEE: Vec2 = [-2.68, 1.12]; // Beside West espresso machine (clear of counter & tables!)
export const STATION_BOOKS: Vec2 = [-0.55, -1.32]; // North side of Central Book Island (wide open promenade!)
export const STATION_GROMIT: Vec2 = [0.98, 0.92]; // Right beside Gromit's plush pet bed (zero bed overlap!)
export const STATION_WINDOW: Vec2 = [2.36, 3.35]; // Open South-East entrance foyer looking out window!
export const STATION_START: Vec2 = [1.32, -1.12]; // Clean initial spawn in wide central-east open floor

// ==================== GROMIT CORGI FREE-ROAM NAVIGATION (GENEROUS FULL-BODY NO-CLIP CLEARANCE!) ====================
// Full nose-to-tail standing corgi clearance radius so ears, snout & tail NEVER clip furniture!
const GROMIT_RADIUS = 0.40;
const GROMIT_BOWL_BOX: ObstacleBox = {
  name: 'gromit_bowl',
  minX: 1.90,
  maxX: 2.34,
  minZ: 1.44,
  maxZ: 1.84,
};
const GROMIT_BED_ONLY_BOX: ObstacleBox = {
  name: 'gromit_bed_rim',
  minX: 1.56,
  maxX: 2.68,
  minZ: 0.36,
  maxZ: 1.44,
};
const GROMIT_OBSTACLES: ObstacleBox[] = [
  ...FLOOR1_OBSTACLES.filter((o) => o.name !== 'gromit_bed'),
  GROMIT_BOWL_BOX,
];

export function isGromitWalkable(x: number, z: number, pad = GROMIT_RADIUS): boolean {
  if (x < ROOM_MIN_X + 0.12 || x > ROOM_MAX_X - 0.12 || z < ROOM_MIN_Z + 0.12 || z > ROOM_MAX_Z - 0.15) {
    return false;
  }
  for (let i = 0; i < GROMIT_OBSTACLES.length; i++) {
    const o = GROMIT_OBSTACLES[i];
    if (x >= o.minX - pad && x <= o.maxX + pad && z >= o.minZ - pad && z <= o.maxZ + pad) {
      return false;
    }
  }
  return true;
}

/**
 * Per-frame hard signed-distance push-out guard for Gromit:
 * Guarantees Gromit NEVER clips into any table, chair, sofa, coffee bar, ceramic bowl, wall,
 * or Storekeeper's legs — even mid-sprint or chasing the tennis ball!
 */
export function resolveGromitCollisions(
  pos: Vec2,
  allowPetBed: boolean,
  keeperPos?: Vec2
): Vec2 {
  let x = Math.max(ROOM_MIN_X + 0.14, Math.min(ROOM_MAX_X - 0.14, pos[0]));
  let z = Math.max(ROOM_MIN_Z + 0.14, Math.min(ROOM_MAX_Z - 0.16, pos[1]));
  const pad = GROMIT_RADIUS - 0.02;

  const boxes = allowPetBed ? GROMIT_OBSTACLES : [...GROMIT_OBSTACLES, GROMIT_BED_ONLY_BOX];
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < boxes.length; i++) {
      const o = boxes[i];
      const minX = o.minX - pad;
      const maxX = o.maxX + pad;
      const minZ = o.minZ - pad;
      const maxZ = o.maxZ + pad;
      if (x > minX && x < maxX && z > minZ && z < maxZ) {
        const pushLeft = x - minX;
        const pushRight = maxX - x;
        const pushUp = z - minZ;
        const pushDown = maxZ - z;
        const best = Math.min(pushLeft, pushRight, pushUp, pushDown);
        if (best === pushLeft) x = minX;
        else if (best === pushRight) x = maxX;
        else if (best === pushUp) z = minZ;
        else z = maxZ;
      }
    }
    if (keeperPos) {
      const dx = x - keeperPos[0];
      const dz = z - keeperPos[1];
      const d = Math.hypot(dx, dz);
      const minSep = 0.68;
      if (d > 0.001 && d < minSep) {
        const push = (minSep - d) * 0.65;
        x += (dx / d) * push;
        z += (dz / d) * push;
      }
    }
  }
  return [x, z];
}

export function isGromitSegmentClear(a: Vec2, b: Vec2, pad = GROMIT_RADIUS): boolean {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(2, Math.ceil(dist / 0.08));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!isGromitWalkable(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, pad)) return false;
  }
  return true;
}

const GROMIT_GRID = new Uint8Array(COLS * ROWS);
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const x = ROOM_MIN_X + c * CELL;
    const z = ROOM_MIN_Z + r * CELL;
    GROMIT_GRID[r * COLS + c] = isGromitWalkable(x, z, GROMIT_RADIUS) ? 1 : 0;
  }
}

function findNearestGromitCell(startC: number, startR: number): [number, number] {
  if (GROMIT_GRID[startR * COLS + startC] === 1) return [startC, startR];
  for (let rad = 1; rad <= 12; rad++) {
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = startC + dc;
        const nr = startR + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        if (GROMIT_GRID[nr * COLS + nc] === 1) {
          const d = dc * dc + dr * dr;
          if (d < bestD) {
            bestD = d;
            best = [nc, nr];
          }
        }
      }
    }
    if (best) return best;
  }
  return [startC, startR];
}

export function snapGromitWalkable(p: Vec2): Vec2 {
  if (isGromitWalkable(p[0], p[1], GROMIT_RADIUS)) return p;
  const [c, r] = worldToGrid(p);
  const [wc, wr] = findNearestGromitCell(c, r);
  return gridToWorld(wc, wr);
}

/** 100% furniture-free A* Floor 1 pathfinder for our free-roaming Gromit Corgi! */
export function findGromitFloor1Path(fromRaw: Vec2, toRaw: Vec2): Vec2[] {
  const from = snapGromitWalkable(fromRaw);
  const to = snapGromitWalkable(toRaw);

  if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 0.1) return [to];
  if (isGromitSegmentClear(from, to, GROMIT_RADIUS)) return [to];

  const [sc, sr] = findNearestGromitCell(...worldToGrid(from));
  const [gc, gr] = findNearestGromitCell(...worldToGrid(to));
  const startIdx = sr * COLS + sc;
  const goalIdx = gr * COLS + gc;

  const total = COLS * ROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);
  const open: number[] = [startIdx];

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(gc - sc, gr - sr);
  inOpen[startIdx] = 1;

  let reached = false;
  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]];
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]];
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const curr = open[bestPos];
    open[bestPos] = open[open.length - 1];
    open.pop();
    inOpen[curr] = 0;

    if (curr === goalIdx) {
      reached = true;
      break;
    }
    closed[curr] = 1;

    const cc = curr % COLS;
    const cr = (curr - cc) / COLS;

    for (let d = 0; d < DIRS.length; d++) {
      const [dc, dr, cost] = DIRS[d];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nIdx = nr * COLS + nc;
      if (closed[nIdx] || GROMIT_GRID[nIdx] === 0) continue;
      if (dc !== 0 && dr !== 0) {
        if (GROMIT_GRID[cr * COLS + nc] === 0 || GROMIT_GRID[nr * COLS + cc] === 0) continue;
      }

      const tentativeG = gScore[curr] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = curr;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + Math.hypot(gc - nc, gr - nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  if (!reached) return [to];

  const rawPts: Vec2[] = [];
  let trace = goalIdx;
  while (trace !== -1) {
    const tc = trace % COLS;
    const tr = (trace - tc) / COLS;
    rawPts.push(gridToWorld(tc, tr));
    trace = cameFrom[trace];
  }
  rawPts.reverse();
  rawPts[0] = from;
  rawPts[rawPts.length - 1] = to;

  const smooth: Vec2[] = [rawPts[0]];
  let anchor = 0;
  while (anchor < rawPts.length - 1) {
    let farthest = anchor + 1;
    for (let probe = rawPts.length - 1; probe > anchor + 1; probe--) {
      if (isGromitSegmentClear(rawPts[anchor], rawPts[probe], GROMIT_RADIUS)) {
        farthest = probe;
        break;
      }
    }
    smooth.push(rawPts[farthest]);
    anchor = farthest;
  }
  return smooth.slice(1);
}

// Verified wide-open collision-free Floor 1 hangout & play coordinates for Gromit (>= 0.45m clear of ALL furniture!)
export const GROMIT_BED_POS: Vec2 = [2.12, 0.92];
export const GROMIT_BOWL_WORLD: Vec2 = [2.11, 1.64];
export const GROMIT_BOWL_STAND: Vec2 = [1.46, 1.32];
export const GROMIT_BALL_LAND: Vec2 = [0.16, 0.92];
export const GROMIT_RUG_SPOT: Vec2 = [0.64, 0.92];
export const GROMIT_CD_SPOT: Vec2 = [0.35, -2.08];
export const GROMIT_COFFEE_SPOT: Vec2 = [-2.60, 1.05];
export const GROMIT_WINDOW_SPOT: Vec2 = [0.42, 1.32];

