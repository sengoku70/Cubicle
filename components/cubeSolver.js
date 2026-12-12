import Cube from 'cubejs';

// Initialize the solver algorithm
Cube.initSolver();

const FACES = ['U', 'R', 'F', 'D', 'L', 'B'];
const ALL_MOVES = FACES.flatMap(f => [f, `${f}'`, `${f}2`]);
const INV_MOVE = Object.fromEntries(
  FACES.flatMap(f => [[f, `${f}'`], [`${f}'`, f], [`${f}2`, `${f}2`]])
);
const AXIS = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 };

// Mapping from standard Rubik's notation to Cubefunc.jsx move indices
const BUTTON_MAP = {
  "U": "3", "U'": "6",
  "D": "4", "D'": "1",
  "L": "18", "L'": "13",
  "R": "15", "R'": "16",
  "F": "11", "F'": "9",
  "B": "7", "B'": "12"
};

let solvedTableCache = null;

function getSolvedTable() {
  if (solvedTableCache) return solvedTableCache;
  const table = new Map();
  const root = new Cube();
  table.set(root.asString(), '');
  let frontier = [{ cube: root, path: '', lastFace: '' }];

  for (let d = 1; d <= 3; d++) {
    const nextFrontier = [];
    for (const node of frontier) {
      for (const m of ALL_MOVES) {
        const f = m[0];
        if (f === node.lastFace) continue;
        if (node.lastFace && AXIS[f] === AXIS[node.lastFace] && f < node.lastFace) continue;
        const nc = node.cube.clone();
        nc.move(m);
        const s = nc.asString();
        if (!table.has(s)) {
          const path = node.path ? `${node.path} ${m}` : m;
          table.set(s, path);
          if (d < 3) {
            nextFrontier.push({ cube: nc, path, lastFace: f });
          }
        }
      }
    }
    frontier = nextFrontier;
  }

  solvedTableCache = table;
  return table;
}

function invertAlg(alg) {
  if (!alg) return '';
  return alg.split(' ').reverse().map(m => INV_MOVE[m]).join(' ');
}

/**
 * Finds an optimal solution up to 6 moves via bidirectional BFS before falling
 * back to cubejs's two-phase solver (which forces >=1 Phase-1 non-G1 move even
 * on single-turn U/D/R2/L2/F2/B2 states).
 */
export function solveCubeShortest(cube) {
  const table = getSolvedTable();
  const startStr = cube.asString();
  if (table.has(startStr)) {
    return invertAlg(table.get(startStr));
  }

  const visited = new Set([startStr]);
  let frontier = [{ cube: cube.clone(), path: '', lastFace: '' }];

  for (let d = 1; d <= 3; d++) {
    const nextFrontier = [];
    for (const node of frontier) {
      for (const m of ALL_MOVES) {
        const f = m[0];
        if (f === node.lastFace) continue;
        if (node.lastFace && AXIS[f] === AXIS[node.lastFace] && f < node.lastFace) continue;
        const nc = node.cube.clone();
        nc.move(m);
        const s = nc.asString();
        const path = node.path ? `${node.path} ${m}` : m;
        if (table.has(s)) {
          const tail = invertAlg(table.get(s));
          return tail ? `${path} ${tail}` : path;
        }
        if (d < 3 && !visited.has(s)) {
          visited.add(s);
          nextFrontier.push({ cube: nc, path, lastFace: f });
        }
      }
    }
    frontier = nextFrontier;
  }

  return cube.solve();
}

let stepSeq = 0;

export function solveCubeState({ top, left, right, bottom, front, back }) {
  const colorMap = {
    [top[4]]: 'U',
    [right[4]]: 'R',
    [front[4]]: 'F',
    [bottom[4]]: 'D',
    [left[4]]: 'L',
    [back[4]]: 'B'
  };

  const cubeString = [
    ...top.map(c => colorMap[c]),
    ...right.map(c => colorMap[c]),
    ...front.map(c => colorMap[c]),
    ...bottom.map(c => colorMap[c]),
    ...left.map(c => colorMap[c]),
    ...back.map(c => colorMap[c])
  ].join('');
  const cube = Cube.fromString(cubeString);

  if (cube.isSolved()) {
    return [{ id: `solved-${++stepSeq}`, notation: "✓", button: "solved", label: "Solved", isDouble: false }];
  }

  const rawSolution = solveCubeShortest(cube);
  return rawSolution.trim().split(/\s+/).filter(Boolean).map(move => {
    const isDouble = move.endsWith("2");
    const baseMove = isDouble ? move.slice(0, -1) : move;
    return {
      id: `${++stepSeq}-${move}`,
      notation: move,
      button: `a${BUTTON_MAP[baseMove]}`,
      label: `a${BUTTON_MAP[baseMove]}${isDouble ? ' x2' : ''}`,
      isDouble: isDouble
    };
  });
}
