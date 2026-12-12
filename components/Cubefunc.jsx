

import React, { useEffect, useRef, useState } from 'react';
import Cube from './Cube.jsx';
import Cookies from "js-cookie";
import OpenedCubeView from './Opencube.jsx';
import RubiksSolver from './RubicksSolver.jsx';
import { solveCubeState } from './cubeSolver.js';

const DEFAULT_STATE = {
  top: ["y", "y", "y", "y", "y", "y", "y", "y", "y"],
  left: ["r", "r", "r", "r", "r", "r", "r", "r", "r"],
  right: ["o", "o", "o", "o", "o", "o", "o", "o", "o"],
  bottom: ["w", "w", "w", "w", "w", "w", "w", "w", "w"],
  front: ["g", "g", "g", "g", "g", "g", "g", "g", "g"],
  back: ["b", "b", "b", "b", "b", "b", "b", "b", "b"],
};

const INVERSE_MOVES = {
  a1: "a4", a6: "a3", a2: "a5", a5: "a2", a3: "a6", a4: "a1",
  a7: "a12", a12: "a7", a8: "a10", a11: "a9", a9: "a11", a10: "a8",
  a13: "a18", a18: "a13", a14: "a17", a17: "a14", a15: "a16", a16: "a15",
};

const rotateFace = (faceArr, clockwise = true) => {
  const [a, b, c, d, e, f, g, h, i] = faceArr;
  return clockwise
    ? [g, d, a, h, e, b, i, f, c]
    : [c, f, i, b, e, h, a, d, g];
};

const siftFaces = (state, kA, aIdx, kB, bIdx, kC, cIdx, kD, dIdx) => {
  const A = [...state[kA]];
  const B = [...state[kB]];
  const C = [...state[kC]];
  const D = [...state[kD]];
  const temp = dIdx.map(i => D[i]);
  dIdx.forEach((di, i) => { D[di] = C[cIdx[i]]; });
  cIdx.forEach((ci, i) => { C[ci] = B[bIdx[i]]; });
  bIdx.forEach((bi, i) => { B[bi] = A[aIdx[i]]; });
  aIdx.forEach((ai, i) => { A[ai] = temp[i]; });
  return { ...state, [kA]: A, [kB]: B, [kC]: C, [kD]: D };
};

const MOVE_DEFS = {
  a1:  { faces: ["right", [6,7,8], "front", [6,7,8], "left", [6,7,8], "back", [6,7,8]], spin: ["bottom", false] },
  a2:  { faces: ["right", [3,4,5], "front", [3,4,5], "left", [3,4,5], "back", [3,4,5]] },
  a3:  { faces: ["right", [0,1,2], "front", [0,1,2], "left", [0,1,2], "back", [0,1,2]], spin: ["top", true] },
  a4:  { faces: ["back", [6,7,8], "left", [6,7,8], "front", [6,7,8], "right", [6,7,8]], spin: ["bottom", true] },
  a5:  { faces: ["back", [3,4,5], "left", [3,4,5], "front", [3,4,5], "right", [3,4,5]] },
  a6:  { faces: ["back", [0,1,2], "left", [0,1,2], "front", [0,1,2], "right", [0,1,2]], spin: ["top", false] },
  a7:  { faces: ["right", [8,5,2], "top", [2,1,0], "left", [0,3,6], "bottom", [6,7,8]], spin: ["back", true] },
  a8:  { faces: ["right", [7,4,1], "top", [5,4,3], "left", [1,4,7], "bottom", [3,4,5]] },
  a9:  { faces: ["right", [6,3,0], "top", [8,7,6], "left", [2,5,8], "bottom", [0,1,2]], spin: ["front", false] },
  a10: { faces: ["bottom", [3,4,5], "left", [1,4,7], "top", [5,4,3], "right", [7,4,1]] },
  a11: { faces: ["bottom", [0,1,2], "left", [2,5,8], "top", [8,7,6], "right", [6,3,0]], spin: ["front", true] },
  a12: { faces: ["bottom", [6,7,8], "left", [0,3,6], "top", [2,1,0], "right", [8,5,2]], spin: ["back", false] },
  a13: { faces: ["bottom", [0,3,6], "front", [0,3,6], "top", [0,3,6], "back", [8,5,2]], spin: ["left", false] },
  a14: { faces: ["bottom", [1,4,7], "front", [1,4,7], "top", [1,4,7], "back", [7,4,1]] },
  a15: { faces: ["bottom", [2,5,8], "front", [2,5,8], "top", [2,5,8], "back", [6,3,0]], spin: ["right", true] },
  a16: { faces: ["back", [6,3,0], "top", [2,5,8], "front", [2,5,8], "bottom", [2,5,8]], spin: ["right", false] },
  a17: { faces: ["back", [7,4,1], "top", [1,4,7], "front", [1,4,7], "bottom", [1,4,7]] },
  a18: { faces: ["back", [8,5,2], "top", [0,3,6], "front", [0,3,6], "bottom", [0,3,6]], spin: ["left", true] },
};

const SLICE_ROTATIONS = {
  a1:  { axis: "Y", deg: -90, caps: [70] },
  a2:  { axis: "Y", deg: -90, caps: [-70, 70] },
  a3:  { axis: "Y", deg: -90, caps: [-70] },
  a4:  { axis: "Y", deg: 90,  caps: [70] },
  a5:  { axis: "Y", deg: 90,  caps: [-70, 70] },
  a6:  { axis: "Y", deg: 90,  caps: [-70] },
  a7:  { axis: "Z", deg: -90, caps: [-70] },
  a8:  { axis: "Z", deg: -90, caps: [-70, 70] },
  a9:  { axis: "Z", deg: -90, caps: [70] },
  a10: { axis: "Z", deg: 90,  caps: [-70, 70] },
  a11: { axis: "Z", deg: 90,  caps: [70] },
  a12: { axis: "Z", deg: 90,  caps: [-70] },
  a13: { axis: "X", deg: 90,  caps: [-70] },
  a14: { axis: "X", deg: 90,  caps: [-70, 70] },
  a15: { axis: "X", deg: 90,  caps: [70] },
  a16: { axis: "X", deg: -90, caps: [70] },
  a17: { axis: "X", deg: -90, caps: [-70, 70] },
  a18: { axis: "X", deg: -90, caps: [-70] },
};

const RING_GROUPS = {
  ring1: { cx: 390, cy: 250, angles: { right: 67, front: 111, left: 181, back: 357 } },
  ring2: { cx: 250, cy: 450, angles: { bottom: 51, left: 245, top: 309, right: 363 } },
  ring3: { cx: 530, cy: 450, angles: { bottom: 128, front: 177, top: 231, back: 293 } },
};

const RING_RIDER_DEFS = {
  a1:  { ring: "ring1", r: 250, dir: 1 },
  a2:  { ring: "ring1", r: 225, dir: 1 },
  a3:  { ring: "ring1", r: 200, dir: 1 },
  a4:  { ring: "ring1", r: 250, dir: -1 },
  a5:  { ring: "ring1", r: 225, dir: -1 },
  a6:  { ring: "ring1", r: 200, dir: -1 },
  a7:  { ring: "ring2", r: 250, dir: -1 },
  a8:  { ring: "ring2", r: 225, dir: -1 },
  a9:  { ring: "ring2", r: 200, dir: -1 },
  a10: { ring: "ring2", r: 225, dir: 1 },
  a11: { ring: "ring2", r: 200, dir: 1 },
  a12: { ring: "ring2", r: 250, dir: 1 },
  a13: { ring: "ring3", r: 250, dir: 1 },
  a14: { ring: "ring3", r: 225, dir: 1 },
  a15: { ring: "ring3", r: 200, dir: 1 },
  a16: { ring: "ring3", r: 200, dir: -1 },
  a17: { ring: "ring3", r: 225, dir: -1 },
  a18: { ring: "ring3", r: 250, dir: -1 },
};

const toCubeFaceKey = (k) => (k === "top" ? "up" : k === "bottom" ? "down" : k);

const buildSliceMeta = (moveName, state) => {
  const def = MOVE_DEFS[moveName];
  const rot = SLICE_ROTATIONS[moveName];
  const mask = {};
  const mask2D = {};
  for (let i = 0; i < def.faces.length; i += 2) {
    mask[toCubeFaceKey(def.faces[i])] = def.faces[i + 1];
    mask2D[def.faces[i]] = def.faces[i + 1];
  }
  if (def.spin) {
    mask[toCubeFaceKey(def.spin[0])] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  }

  const riderDef = RING_RIDER_DEFS[moveName];
  const ringInfo = RING_GROUPS[riderDef.ring];
  const pairs = [
    [def.faces[0], def.faces[1], def.faces[2]],
    [def.faces[2], def.faces[3], def.faces[4]],
    [def.faces[4], def.faces[5], def.faces[6]],
    [def.faces[6], def.faces[7], def.faces[0]],
  ];

  const riders2D = pairs.map(([srcKey, srcIdxs, dstKey]) => {
    const fromDeg = ringInfo.angles[srcKey];
    let toDeg = ringInfo.angles[dstKey];
    if (riderDef.dir === 1 && toDeg <= fromDeg) toDeg += 360;
    if (riderDef.dir === -1 && toDeg >= fromDeg) toDeg -= 360;
    return {
      cx: ringInfo.cx,
      cy: ringInfo.cy,
      r: riderDef.r,
      fromDeg,
      toDeg,
      colors: [srcIdxs[2], srcIdxs[1], srcIdxs[0]].map(idx => state[srcKey][idx]),
    };
  });

  const spin2D = def.spin ? { face: def.spin[0], deg: def.spin[1] ? 90 : -90 } : null;

  return { ...rot, mask, mask2D, riders2D, spin2D };
};

const applyCubeMove = (state, moveName) => {
  const def = MOVE_DEFS[moveName];
  if (!def) return state;
  let next = siftFaces(state, ...def.faces);
  if (def.spin) {
    const [spinFace, cw] = def.spin;
    next = { ...next, [spinFace]: rotateFace(next[spinFace], cw) };
  }
  return next;
};

const SCRAMBLE_MOVES = [
  { id: "a1",  face: "D", axis: "Y" }, { id: "a4",  face: "D", axis: "Y" },
  { id: "a3",  face: "U", axis: "Y" }, { id: "a6",  face: "U", axis: "Y" },
  { id: "a7",  face: "B", axis: "Z" }, { id: "a12", face: "B", axis: "Z" },
  { id: "a9",  face: "F", axis: "Z" }, { id: "a11", face: "F", axis: "Z" },
  { id: "a13", face: "L", axis: "X" }, { id: "a18", face: "L", axis: "X" },
  { id: "a15", face: "R", axis: "X" }, { id: "a16", face: "R", axis: "X" },
];

const generateScrambledState = (baseState, length = 20) => {
  let next = baseState;
  let lastFace = null;
  let secondLastFace = null;
  let lastAxis = null;

  for (let i = 0; i < length; i++) {
    const candidates = SCRAMBLE_MOVES.filter((m) => {
      if (m.face === lastFace) return false;
      if (m.axis === lastAxis && m.face === secondLastFace) return false;
      return true;
    });
    const choice = candidates[Math.floor(Math.random() * candidates.length)];
    next = applyCubeMove(next, choice.id);
    secondLastFace = lastFace;
    lastFace = choice.face;
    lastAxis = choice.axis;
  }

  const isUniform = Object.values(next).every((face) => face.every((c) => c === face[4]));
  if (isUniform) {
    next = applyCubeMove(next, "a3");
  }
  return next;
};

const RING_CONTROLS = [
  {
    left: 140,
    top: 0,
    outerBorderClass: "border-cyan-400/75 shadow-[0_0_16px_rgba(34,211,238,0.12)]",
    midBorderClass: "border-cyan-400/65",
    innerBorderClass: "border-cyan-400/55",
    btnIdleClass: "bg-slate-900/95 text-cyan-100 border border-cyan-300/70 hover:bg-cyan-400 hover:text-slate-950 hover:border-cyan-200",
    buttons: [
      { id: 1, term: "D'", left: 32, top: 75, tangent: -52 },
      { id: 2, term: "E'", left: 94, top: 49, tangent: -37 },
      { id: 3, term: "U", left: 154, top: 44, tangent: -22 },
      { id: 6, term: "U'", left: 304, top: 44, tangent: -158 },
      { id: 5, term: "E", left: 364, top: 49, tangent: -143 },
      { id: 4, term: "D", left: 426, top: 75, tangent: -128 },
    ],
  },
  {
    left: 0,
    top: 200,
    outerBorderClass: "border-violet-400/75 shadow-[0_0_16px_rgba(167,139,250,0.12)]",
    midBorderClass: "border-violet-400/65",
    innerBorderClass: "border-violet-400/55",
    btnIdleClass: "bg-slate-900/95 text-violet-100 border border-violet-300/70 hover:bg-violet-400 hover:text-slate-950 hover:border-violet-200",
    buttons: [
      { id: 7, term: "B", left: 22, top: 89, tangent: -236 },
      { id: 8, term: "S'", left: 15, top: 159, tangent: -252 },
      { id: 9, term: "F'", left: 29, top: 222, tangent: -268 },
      { id: 11, term: "F", left: 111, top: 391, tangent: 216 },
      { id: 10, term: "S", left: 148, top: 439, tangent: 201 },
      { id: 12, term: "B'", left: 203, top: 478, tangent: 186 },
    ],
  },
  {
    left: 280,
    top: 200,
    outerBorderClass: "border-amber-400/75 shadow-[0_0_16px_rgba(251,191,36,0.12)]",
    midBorderClass: "border-amber-400/65",
    innerBorderClass: "border-amber-400/55",
    btnIdleClass: "bg-slate-900/95 text-amber-100 border border-amber-300/70 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-200",
    buttons: [
      { id: 13, term: "L'", left: 436, top: 89, tangent: 56 },
      { id: 14, term: "M'", left: 443, top: 159, tangent: 72 },
      { id: 15, term: "R", left: 429, top: 222, tangent: 88 },
      { id: 16, term: "R'", left: 347, top: 391, tangent: -36 },
      { id: 17, term: "M", left: 310, top: 439, tangent: -21 },
      { id: 18, term: "L", left: 255, top: 478, tangent: -6 },
    ],
  },
];

function Cubefunc() {
  const [introSetup] = useState(() => {
    const cube = generateScrambledState(DEFAULT_STATE, 6);
    let moves = [];
    try {
      moves = solveCubeState(cube);
    } catch {
      moves = [];
    }
    const turns = moves.reduce((acc, m) => acc + (m.isDouble ? 2 : 1), 0);
    return {
      cube,
      moves,
      introDurationMs: Math.max(2600, turns * 480 + 250),
    };
  });

  const [activeTab, setActiveTab] = useState("cube");
  const [cubeState, setCubeState] = useState(introSetup.cube);
  const [moveStack, setMoveStack] = useState([]);
  const [solutionMoves, setSolutionMoves] = useState(introSetup.moves);
  const [activeTurn, setActiveTurn] = useState(null);
  const [isPlaying, setIsPlaying] = useState(() => introSetup.moves.length > 0 && introSetup.moves[0].button !== "solved");
  const [isIntroDropping, setIsIntroDropping] = useState(() => introSetup.moves.length > 0 && introSetup.moves[0].button !== "solved");
  const [speed, setSpeed] = useState(2);
  const [hoveredFace, setHoveredFace] = useState(null);
  const [hoveredMove, setHoveredMove] = useState(null);
  const cubeStateRef = useRef(cubeState);
  const solutionMovesRef = useRef(solutionMoves);
  const activeTabRef = useRef(activeTab);
  const activeTurnRef = useRef(null);
  const isPlayingRef = useRef(isPlaying);
  const isInitialIntroRef = useRef(introSetup.moves.length > 0 && introSetup.moves[0].button !== "solved");
  const speedRef = useRef(2);
  const moveQueueRef = useRef([]);
  const turnSeqRef = useRef(0);
  const fallbackTimerRef = useRef(null);
  const autoPlayTimerRef = useRef(null);
  const introTimerRef = useRef(null);
  const cubeControlRef = useRef(null);

  useEffect(() => {
    cubeStateRef.current = cubeState;
  }, [cubeState]);

  useEffect(() => {
    solutionMovesRef.current = solutionMoves;
  }, [solutionMoves]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    if (isPlayingRef.current) {
      introTimerRef.current = setTimeout(() => {
        introTimerRef.current = null;
        if (!activeTurnRef.current && isPlayingRef.current) {
          scheduleNextAutoStep(0);
        }
      }, 220);
    }

    return () => {
      if (introTimerRef.current) clearTimeout(introTimerRef.current);
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      if (autoPlayTimerRef.current) clearTimeout(autoPlayTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSolutionMoves = (nextOrUpdater) => {
    const next =
      typeof nextOrUpdater === "function"
        ? nextOrUpdater(solutionMovesRef.current)
        : nextOrUpdater;
    solutionMovesRef.current = next;
    setSolutionMoves(next);
    return next;
  };

  const stopAutoPlay = () => {
    if (introTimerRef.current) {
      clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    if (autoPlayTimerRef.current) {
      clearTimeout(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (isInitialIntroRef.current) {
      isInitialIntroRef.current = false;
      setMoveStack([]);
    }
  };

  const nextStep =
    solutionMoves.length > 0 &&
    solutionMoves[0].button !== "err" &&
    solutionMoves[0].button !== "solved"
      ? solutionMoves[0]
      : null;

  const { top, left, right, bottom, front, back } = cubeState;

  const isCubeSolved =
    !activeTurn &&
    !isPlaying &&
    Object.values(cubeState).every((face) => face.every((c) => c === face[4]));

  const resetCube = () => {
    stopAutoPlay();
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    moveQueueRef.current = [];
    activeTurnRef.current = null;
    setActiveTurn(null);
    cubeStateRef.current = DEFAULT_STATE;
    setCubeState(DEFAULT_STATE);
    setMoveStack([]);
    updateSolutionMoves([]);
    Cookies.remove("rubiksCube");
  };

  const scrambleCube = () => {
    stopAutoPlay();
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    moveQueueRef.current = [];
    activeTurnRef.current = null;
    setActiveTurn(null);
    const scrambled = generateScrambledState(cubeStateRef.current, 20);
    cubeStateRef.current = scrambled;
    setCubeState(scrambled);
    setMoveStack([]);
    updateSolutionMoves([]);
  };

  useEffect(() => {
    Cookies.set("rubiksCube", JSON.stringify(cubeState), { expires: 7 });
  }, [cubeState]);

  const ru = (px) => `calc(${px} * var(--ru))`;

  const ColorDot = ({ color, hidden = false }) => (
    <div
      className={`rounded-md shadow-[inset_1px_1px_2px_rgba(255,255,255,0.45),inset_-1px_-1px_2px_rgba(0,0,0,0.28)] transition-opacity duration-150 ${color === "r" ? "bg-red-500" :
        color === "y" ? "bg-yellow-400" :
          color === "g" ? "bg-green-500" :
            color === "b" ? "bg-blue-500" :
              color === "o" ? "bg-orange-500" : "bg-slate-100"
        }`}
      style={{
        width: ru(22),
        height: ru(22),
        opacity: hidden ? 0 : 1,
      }}
    />
  );

  const syncSolutionAfterMove = (nextCube, moveName) => {
    return updateSolutionMoves(prev => {
      if (prev.length === 0) return prev;
      const first = prev[0];
      if (first.button === "solved" || first.button === "err") return [];
      if (first.button === moveName) {
        if (first.isDouble) {
          return [
            { ...first, notation: first.notation.slice(0, -1), label: first.button, isDouble: false },
            ...prev.slice(1),
          ];
        }
        const rest = prev.slice(1);
        return rest.length > 0
          ? rest
          : [{ id: `solved-${Date.now()}`, notation: "✓", button: "solved", label: "Solved", isDouble: false }];
      }
      try {
        return solveCubeState(nextCube);
      } catch {
        return [];
      }
    });
  };

  const commitMove = (name, recordMove = true, isIntroTurn = false) => {
    const nextCube = applyCubeMove(cubeStateRef.current, name);
    cubeStateRef.current = nextCube;
    setCubeState(nextCube);
    if (recordMove) {
      if (!isIntroTurn || isInitialIntroRef.current) {
        setMoveStack(prev => [...prev, name]);
      }
      syncSolutionAfterMove(nextCube, name);
    } else {
      setMoveStack(prev => prev.slice(0, -1));
      updateSolutionMoves(prev => {
        if (prev.length === 0) return prev;
        try {
          return solveCubeState(nextCube);
        } catch {
          return [];
        }
      });
    }
  };

  const scheduleNextAutoStep = (delayMs) => {
    if (autoPlayTimerRef.current) clearTimeout(autoPlayTimerRef.current);
    autoPlayTimerRef.current = setTimeout(() => {
      autoPlayTimerRef.current = null;
      if (!isPlayingRef.current) return;
      const first = solutionMovesRef.current[0];
      if (!first || first.button === "solved" || first.button === "err") {
        stopAutoPlay();
        return;
      }
      if (!activeTurnRef.current) {
        startTurn(first.button, true);
      }
    }, delayMs);
  };

  const startTurn = (name, recordMove = true) => {
    setHoveredMove(null);
    if (activeTabRef.current === "cube") {
      cubeControlRef.current?.focusMove(name);
    }
    const turn = {
      id: ++turnSeqRef.current,
      moveName: name,
      recordMove,
      isIntroTurn: isInitialIntroRef.current,
      ...buildSliceMeta(name, cubeStateRef.current),
    };
    activeTurnRef.current = turn;
    setActiveTurn(turn);
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    const fallbackMs = Math.round(900 / speedRef.current) + 120;
    fallbackTimerRef.current = setTimeout(() => {
      completeTurn(turn.id);
    }, fallbackMs);
  };

  const completeTurn = (turnId) => {
    const finished = activeTurnRef.current;
    if (!finished || finished.id !== turnId) return;
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    commitMove(finished.moveName, finished.recordMove, finished.isIntroTurn);

    if (moveQueueRef.current.length > 0) {
      const next = moveQueueRef.current.shift();
      startTurn(next.moveName, next.recordMove);
    } else {
      activeTurnRef.current = null;
      setActiveTurn(null);
      if (isPlayingRef.current) {
        const nextStepMove = solutionMovesRef.current[0];
        if (nextStepMove && nextStepMove.button !== "solved" && nextStepMove.button !== "err") {
          scheduleNextAutoStep(20);
        } else {
          stopAutoPlay();
        }
      }
    }
  };

  const runMove = (name, recordMove = true) => {
    if (isPlayingRef.current || introTimerRef.current) {
      stopAutoPlay();
    }
    if (activeTurnRef.current) {
      moveQueueRef.current.push({ moveName: name, recordMove });
      return;
    }
    startTurn(name, recordMove);
  };

  const handleTogglePlay = () => {
    if (introTimerRef.current) {
      clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
      setIsIntroDropping(false);
    }
    if (isPlayingRef.current) {
      stopAutoPlay();
      return;
    }
    let list = solutionMovesRef.current;
    if (list.length === 0 || list[0].button === "solved" || list[0].button === "err") {
      try {
        list = updateSolutionMoves(solveCubeState(cubeStateRef.current));
      } catch {
        return;
      }
    }
    if (!list.length || list[0].button === "solved" || list[0].button === "err") {
      return;
    }
    isPlayingRef.current = true;
    setIsPlaying(true);
    if (!activeTurnRef.current) {
      scheduleNextAutoStep(0);
    }
  };

  const handleChangeSpeed = (nextSpeed) => {
    speedRef.current = nextSpeed;
    setSpeed(nextSpeed);
  };

  const handleSetSolutionMoves = (nextMoves) => {
    stopAutoPlay();
    updateSolutionMoves(nextMoves);
  };

  const a1 = () => runMove("a1");
  const a2 = () => runMove("a2");
  const a3 = () => runMove("a3");
  const a4 = () => runMove("a4");
  const a5 = () => runMove("a5");
  const a6 = () => runMove("a6");
  const a7 = () => runMove("a7");
  const a8 = () => runMove("a8");
  const a9 = () => runMove("a9");
  const a10 = () => runMove("a10");
  const a11 = () => runMove("a11");
  const a12 = () => runMove("a12");
  const a13 = () => runMove("a13");
  const a14 = () => runMove("a14");
  const a15 = () => runMove("a15");
  const a16 = () => runMove("a16");
  const a17 = () => runMove("a17");
  const a18 = () => runMove("a18");

  const moveFunctions = { a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11, a12, a13, a14, a15, a16, a17, a18 };

  const undo = () => {
    if (moveStack.length === 0 || activeTurnRef.current) return;
    const lastMove = moveStack.at(-1);
    const inverseName = INVERSE_MOVES[lastMove];
    if (inverseName) {
      runMove(inverseName, false);
    }
  };

  const faceLabels = [
    { key: "top", text: "T", left: 356, top: 165 },
    { key: "front", text: "F", left: 210, top: 480 },
    { key: "right", text: "R", left: 510, top: 480 },
    { key: "back", text: "Bk", left: 650, top: 160 },
    { key: "left", text: "L", left: 70, top: 160 },
    { key: "bottom", text: "Bt", left: 360, top: 690 },
  ];

  const faceGrids = [
    { key: "top", data: top, left: 352, top: 244, transformClass: "-skew-3 rotate-45" },
    { key: "left", data: left, left: 125, top: 207, transformClass: "rotate-80 skew-11" },
    { key: "back", data: back, left: 575, top: 202, transformClass: "-skew-10 -rotate-81" },
    { key: "front", data: front, left: 272, top: 420, transformClass: "skew-5 rotate-10" },
    { key: "right", data: right, left: 438, top: 420, transformClass: "-skew-6 -rotate-9" },
    { key: "bottom", data: bottom, left: 355, top: 585, transformClass: "-rotate-45 skew-8" },
  ];

  return (
    <div className="h-dvh w-screen cubicle-bg text-white relative overflow-hidden flex flex-col justify-between items-center p-[clamp(0.45rem,1.5vmin,1.25rem)] gap-[clamp(0.4rem,1.2vmin,0.85rem)]">
      {/* Top Bar */}
      <div className="z-50 flex flex-wrap items-center justify-between gap-[clamp(0.4rem,1.2vmin,1rem)] w-full max-w-[96vw] shrink-0">
        <div className="flex items-center gap-[clamp(0.5rem,1.4vmin,1.25rem)] bg-white/[0.07] px-[clamp(0.75rem,1.8vmin,1.35rem)] py-[clamp(0.35rem,0.85vmin,0.65rem)] rounded-full backdrop-blur-xl border border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.45)] max-w-full">
          <div className="flex items-center gap-[clamp(0.3rem,0.7vmin,0.5rem)] pr-[clamp(0.25rem,0.6vmin,0.5rem)]">
            <span className="w-[clamp(0.45rem,1vmin,0.6rem)] h-[clamp(0.45rem,1vmin,0.6rem)] rounded-sm bg-gradient-to-tr from-violet-500 to-cyan-400 shadow-[0_0_10px_rgba(139,92,246,0.8)] rotate-12" />
            <span className="cubeheadline font-bold tracking-widest text-[clamp(0.75rem,1.6vmin,1rem)] text-white">CUBICLE</span>
          </div>
          <div className="h-[clamp(1.2rem,2.4vmin,1.75rem)] w-[1px] bg-white/15" />
          <div className="text-center min-w-[clamp(2.3rem,5.5vmin,4rem)]">
            <p className="text-[clamp(0.48rem,0.95vmin,0.6rem)] text-slate-400 uppercase tracking-widest font-extrabold">Moves</p>
            <p className="text-[clamp(0.85rem,1.7vmin,1.1rem)] font-black text-violet-300 leading-none">{moveStack.length}</p>
          </div>
          <div className="h-[clamp(1.2rem,2.4vmin,1.75rem)] w-[1px] bg-white/15" />
          <div className="text-center min-w-[clamp(2.3rem,5.5vmin,4rem)]">
            <p className="text-[clamp(0.48rem,0.95vmin,0.6rem)] text-slate-400 uppercase tracking-widest font-extrabold">Session</p>
            <p className="text-[clamp(0.85rem,1.7vmin,1.1rem)] font-black text-emerald-400 leading-none">Live</p>
          </div>
        </div>

        {/* Separate Right-Side Symbol View Switcher */}
        <div
          role="tablist"
          aria-label="Cube view mode"
          className="shrink-0 ml-auto flex items-center gap-1 bg-white/[0.07] p-[clamp(0.25rem,0.6vmin,0.4rem)] rounded-full backdrop-blur-xl border border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "cube"}
            aria-label="3D Cube View"
            title="3D Cube View"
            onClick={() => {
              setHoveredFace(null);
              setHoveredMove(null);
              setActiveTab("cube");
            }}
            className={`p-[clamp(0.38rem,0.9vmin,0.6rem)] rounded-full transition-all flex items-center justify-center cursor-pointer ${
              activeTab === "cube"
                ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/40"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            {/* 3D Isometric Cube Symbol */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[clamp(1rem,2.4vmin,1.35rem)] h-[clamp(1rem,2.4vmin,1.35rem)]"
            >
              <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" />
              <path d="M12 22V11.5" />
              <path d="M20 6.5L12 11.5L4 6.5" />
            </svg>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "OpenView"}
            aria-label="Open Net View"
            title="Open Net View"
            onClick={() => {
              setHoveredFace(null);
              setHoveredMove(null);
              setActiveTab("OpenView");
            }}
            className={`p-[clamp(0.38rem,0.9vmin,0.6rem)] rounded-full transition-all flex items-center justify-center cursor-pointer ${
              activeTab === "OpenView"
                ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/40"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            {/* Unfolded Cube Net Symbol */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[clamp(1rem,2.4vmin,1.35rem)] h-[clamp(1rem,2.4vmin,1.35rem)]"
            >
              <rect x="7" y="4.5" width="5" height="5" rx="0.8" />
              <rect x="2" y="9.5" width="5" height="5" rx="0.8" />
              <rect x="7" y="9.5" width="5" height="5" rx="0.8" />
              <rect x="12" y="9.5" width="5" height="5" rx="0.8" />
              <rect x="17" y="9.5" width="5" height="5" rx="0.8" />
              <rect x="7" y="14.5" width="5" height="5" rx="0.8" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Responsive Stage */}
      <div className="flex-1 min-h-0 w-full flex flex-col landscape:flex-row items-center justify-center gap-[clamp(0.5rem,2vmin,2rem)]">
        {/* Left: 2D Ring Controls & Face Grids */}
        <div className="panel-slot flex-1 min-w-0 min-h-0 w-full h-full flex items-center justify-center">
          <div
            className="shrink-0 bg-white/[0.03] border border-white/10 backdrop-blur-md shadow-[0_24px_80px_rgba(0,0,0,0.45)] flex items-center justify-center"
            style={{
              "--ru": "min(calc(100cqw / 820), calc(100cqh / 790))",
              "--slice-ms": `${Math.round(900 / speed)}ms`,
              width: ru(820),
              height: ru(790),
              borderRadius: ru(36),
            }}
          >
            <div
              className="relative shrink-0"
              style={{
                width: ru(780),
                height: ru(750),
              }}
            >
              {faceLabels.map(({ key, text, left: lx, top: ty }) => {
                const isFaceHovered = hoveredFace === key;
                return (
                  <h1
                    key={text}
                    className={`backdrop-blur-sm absolute text-center font-bold flex items-center justify-center border transition-all duration-150 ${
                      isFaceHovered
                        ? "z-30 bg-cyan-400/25 border-cyan-300 text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.8)] scale-110"
                        : "bg-white/[0.06] border-white/10 text-slate-300/60"
                    }`}
                    style={{
                      width: ru(56),
                      height: ru(56),
                      left: ru(lx + 2),
                      top: ru(ty + 2),
                      fontSize: ru(26),
                      borderRadius: ru(14),
                      lineHeight: 1,
                    }}
                  >
                    {text}
                  </h1>
                );
              })}

              {/* Color Dots Grids */}
              {faceGrids.map((grid) => {
                const hiddenIdxs = activeTurn?.mask2D?.[grid.key];
                const isSpinning = activeTurn?.spin2D?.face === grid.key;
                const isFaceHovered = hoveredFace === grid.key;
                return (
                  <div
                    key={grid.key}
                    className={`absolute border transition-all duration-150 ${
                      isFaceHovered
                        ? "z-30 bg-slate-900/95 border-cyan-300 ring-2 ring-cyan-400/80 shadow-[0_0_26px_rgba(34,211,238,0.85)] scale-110"
                        : "z-20 bg-slate-950/75 border-white/10 shadow-lg"
                    } ${grid.transformClass}`}
                    style={{
                      width: ru(76),
                      height: ru(76),
                      padding: ru(3),
                      borderRadius: ru(10),
                      left: ru(grid.left),
                      top: ru(grid.top),
                    }}
                  >
                    <div
                      key={isSpinning ? `spin-${activeTurn.id}` : "idle"}
                      className={`grid grid-cols-3 place-items-center w-full h-full ${isSpinning ? "face-grid-spin" : ""}`}
                      style={{
                        gap: ru(2),
                        ...(isSpinning ? { "--grid-spin-deg": `${activeTurn.spin2D.deg}deg` } : {}),
                      }}
                    >
                      {grid.data.map((c, i) => (
                        <ColorDot
                          key={i}
                          color={c}
                          hidden={hiddenIdxs ? hiddenIdxs.includes(i) : false}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* 2D Ring Riders: 4 strips of 3 squares riding along the active circle */}
              {activeTurn &&
                activeTurn.riders2D.map((rider, idx) => (
                  <div
                    key={`${activeTurn.id}-rider-${idx}`}
                    className="ring-rider-pivot"
                    style={{
                      left: ru(rider.cx),
                      top: ru(rider.cy),
                      "--from-deg": `${rider.fromDeg}deg`,
                      "--to-deg": `${rider.toDeg}deg`,
                    }}
                    onAnimationEnd={
                      idx === 0 && activeTab !== "cube"
                        ? () => completeTurn(activeTurn.id)
                        : undefined
                    }
                  >
                    <div
                      className="flex flex-col items-center bg-slate-950/90 border border-white/25 shadow-[0_0_16px_rgba(255,255,255,0.25)]"
                      style={{
                        transform: `translate(${ru(rider.r)}, 0) translate(-50%, -50%)`,
                        gap: ru(2),
                        padding: ru(3),
                        borderRadius: ru(8),
                      }}
                    >
                      {rider.colors.map((c, ci) => (
                        <ColorDot key={ci} color={c} />
                      ))}
                    </div>
                  </div>
                ))}

              {/* Controls UI */}
              {RING_CONTROLS.map((ring, idx) => (
                <div
                  key={idx}
                  className={`absolute border-dashed rounded-full flex justify-center items-center ${ring.outerBorderClass}`}
                  style={{
                    left: ru(ring.left),
                    top: ru(ring.top),
                    width: ru(500),
                    height: ru(500),
                    borderWidth: `max(1.5px, ${ru(2.5)})`,
                  }}
                >
                  <div
                    className={`border-dashed rounded-full flex justify-center items-center ${ring.midBorderClass}`}
                    style={{
                      width: ru(450),
                      height: ru(450),
                      borderWidth: `max(1.5px, ${ru(2.5)})`,
                    }}
                  >
                    <div
                      className={`border-dashed rounded-full ${ring.innerBorderClass}`}
                      style={{
                        width: ru(400),
                        height: ru(400),
                        borderWidth: `max(1.5px, ${ru(2.5)})`,
                      }}
                    />
                  </div>
                  {ring.buttons.map((btn) => {
                    const moveKey = `a${btn.id}`;
                    const isNext = nextStep?.button === moveKey;
                    const isMoveHovered = hoveredMove === moveKey;
                    return (
                      <button
                        key={btn.id}
                        onClick={() => runMove(moveKey)}
                        title={isNext ? `Next step: ${nextStep.notation}` : `Move ${btn.term}`}
                        className={`absolute rounded-full z-20 flex flex-col items-center justify-center font-bold transition-all cursor-pointer shadow-lg ${
                          isNext
                            ? `bg-emerald-400 hover:bg-emerald-300 text-emerald-950 ring-2 shadow-[0_0_18px_rgba(52,211,153,0.95)] animate-pulse z-30 ${
                                isMoveHovered ? "ring-cyan-300 scale-125 shadow-[0_0_24px_rgba(34,211,238,0.95)]" : "ring-white"
                              }`
                            : isMoveHovered
                              ? "z-30 bg-sky-400 text-slate-950 border border-white ring-2 ring-cyan-200/90 shadow-[0_0_22px_rgba(56,189,248,0.95)] scale-125"
                              : `${ring.btnIdleClass} hover:scale-110`
                        }`}
                        style={{
                          left: ru(btn.left),
                          top: ru(btn.top),
                          width: ru(42),
                          height: ru(42),
                          gap: ru(1),
                          lineHeight: 0.95,
                        }}
                      >
                        {isNext ? (
                          <>
                            <span style={{ fontSize: ru(7), fontWeight: 900 }}>NEXT</span>
                            <span style={{ fontSize: ru(12), fontWeight: 900 }}>{nextStep.notation}</span>
                          </>
                        ) : (
                          <>
                            <span style={{ fontSize: ru(12), fontWeight: 800 }}>{btn.term}</span>
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{
                                width: ru(12),
                                height: ru(12),
                                transform: `rotate(${btn.tangent}deg)`,
                              }}
                            >
                              <path d="M5 12h14" />
                              <path d="M13 6l6 6-6 6" />
                            </svg>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Middle: Solve Controls & Vertical Move Queue */}
        <RubiksSolver
          top={top}
          bottom={bottom}
          left={left}
          right={right}
          front={front}
          back={back}
          moveFunctions={moveFunctions}
          solutionMoves={solutionMoves}
          setSolutionMoves={handleSetSolutionMoves}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          speed={speed}
          onChangeSpeed={handleChangeSpeed}
        />

        {/* Right: 3D Cube or Opened View */}
        <div className="panel-slot flex-1 min-w-0 min-h-0 w-full h-full flex items-center justify-center">
          {activeTab === "cube" ? (
            <div className="relative drop-shadow-[0_0_45px_rgba(56,189,248,0.22)] flex items-center justify-center">
              <Cube
                ref={cubeControlRef}
                top={top}
                bottom={bottom}
                left={left}
                right={right}
                front={front}
                back={back}
                moveFunctions={moveFunctions}
                nextStep={isPlaying ? null : nextStep}
                activeTurn={activeTurn}
                onTurnComplete={completeTurn}
                speed={speed}
                isIntroDropping={isIntroDropping}
                introDurationMs={introSetup.introDurationMs}
                onIntroDropEnd={() => setIsIntroDropping(false)}
                onHoverFace={setHoveredFace}
                onHoverMove={setHoveredMove}
              />
            </div>
          ) : (
            activeTab === "OpenView" && (
              <div className="relative drop-shadow-[0_0_45px_rgba(139,92,246,0.2)] flex items-center justify-center">
                <OpenedCubeView top={top} bottom={bottom} left={left} right={right} front={front} back={back} moveFunctions={moveFunctions} nextStep={nextStep} onHoverFace={setHoveredFace} onHoverMove={setHoveredMove} />
              </div>
            )
          )}
        </div>
      </div>

      {/* Bottom Dock */}
      <div className="shrink-0 flex items-center gap-[clamp(0.5rem,1.4vmin,1rem)] px-[clamp(0.75rem,2vmin,1.25rem)] py-[clamp(0.35rem,0.9vmin,0.65rem)] bg-white/[0.06] backdrop-blur-xl border border-white/15 rounded-2xl shadow-[0_16px_44px_rgba(0,0,0,0.5)] z-50">
        <button
          onClick={undo}
          className="group relative flex items-center gap-[clamp(0.35rem,0.8vmin,0.6rem)] px-[clamp(0.75rem,1.8vmin,1.25rem)] py-[clamp(0.45rem,1vmin,0.7rem)] bg-white/[0.06] hover:bg-violet-500/25 border border-white/12 hover:border-violet-400/50 rounded-xl transition-all duration-200 cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-[clamp(0.95rem,2vmin,1.2rem)] h-[clamp(0.95rem,2vmin,1.2rem)] text-slate-300 group-hover:text-violet-300 group-active:-translate-x-0.5 transition-all"
          >
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
          </svg>
          <span className="text-[clamp(0.65rem,1.3vmin,0.8rem)] uppercase tracking-widest font-bold text-slate-300 group-hover:text-violet-200">Undo</span>
        </button>

        <div className="h-[clamp(1.2rem,2.8vmin,1.75rem)] w-[1px] bg-white/15"></div>

        <button
          onClick={scrambleCube}
          className={`group relative flex items-center gap-[clamp(0.35rem,0.8vmin,0.6rem)] px-[clamp(0.75rem,1.8vmin,1.25rem)] py-[clamp(0.45rem,1vmin,0.7rem)] rounded-xl transition-all duration-200 cursor-pointer ${
            isCubeSolved
              ? "bg-amber-400 hover:bg-amber-300 text-amber-950 border border-white ring-2 ring-amber-200/80 shadow-[0_0_22px_rgba(251,191,36,0.9)] animate-pulse"
              : "bg-white/[0.06] hover:bg-amber-500/25 border border-white/12 hover:border-amber-400/50"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`w-[clamp(0.95rem,2vmin,1.2rem)] h-[clamp(0.95rem,2vmin,1.2rem)] group-active:scale-90 transition-all ${
              isCubeSolved ? "text-amber-950" : "text-slate-300 group-hover:text-amber-300"
            }`}
          >
            <path d="M16 3h5v5" />
            <path d="M4 20L21 3" />
            <path d="M21 16v5h-5" />
            <path d="M15 15l6 6" />
            <path d="M4 4l5 5" />
          </svg>
          <span
            className={`text-[clamp(0.65rem,1.3vmin,0.8rem)] uppercase tracking-widest font-bold ${
              isCubeSolved ? "text-amber-950 font-extrabold" : "text-slate-300 group-hover:text-amber-200"
            }`}
          >
            Scramble
          </span>
        </button>

        <div className="h-[clamp(1.2rem,2.8vmin,1.75rem)] w-[1px] bg-white/15"></div>

        <button
          onClick={resetCube}
          className="group relative flex items-center gap-[clamp(0.35rem,0.8vmin,0.6rem)] px-[clamp(0.75rem,1.8vmin,1.25rem)] py-[clamp(0.45rem,1vmin,0.7rem)] bg-white/[0.06] hover:bg-rose-500/25 border border-white/12 hover:border-rose-400/50 rounded-xl transition-all duration-200 cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-[clamp(0.95rem,2vmin,1.2rem)] h-[clamp(0.95rem,2vmin,1.2rem)] text-slate-300 group-hover:text-rose-300 group-active:-rotate-90 transition-all duration-300"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span className="text-[clamp(0.65rem,1.3vmin,0.8rem)] uppercase tracking-widest font-bold text-slate-300 group-hover:text-rose-200">Reset</span>
        </button>
      </div>
    </div>
  );
}

export default Cubefunc;