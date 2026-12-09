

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

const toCubeFaceKey = (k) => (k === "top" ? "up" : k === "bottom" ? "down" : k);

const buildSliceMeta = (moveName) => {
  const def = MOVE_DEFS[moveName];
  const rot = SLICE_ROTATIONS[moveName];
  const mask = {};
  for (let i = 0; i < def.faces.length; i += 2) {
    mask[toCubeFaceKey(def.faces[i])] = def.faces[i + 1];
  }
  if (def.spin) {
    mask[toCubeFaceKey(def.spin[0])] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  }
  return { ...rot, mask };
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
  const [activeTab, setActiveTab] = useState("cube");
  const [cubeState, setCubeState] = useState(() => {
    const saved = Cookies.get("rubiksCube");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_STATE;
      }
    }
    return DEFAULT_STATE;
  });
  const [moveStack, setMoveStack] = useState([]);
  const [solutionMoves, setSolutionMoves] = useState([]);
  const [activeTurn, setActiveTurn] = useState(null);
  const cubeStateRef = useRef(cubeState);
  const activeTabRef = useRef(activeTab);
  const activeTurnRef = useRef(null);
  const moveQueueRef = useRef([]);
  const turnSeqRef = useRef(0);
  const fallbackTimerRef = useRef(null);

  useEffect(() => {
    cubeStateRef.current = cubeState;
  }, [cubeState]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  const nextStep =
    solutionMoves.length > 0 &&
    solutionMoves[0].button !== "err" &&
    solutionMoves[0].button !== "solved"
      ? solutionMoves[0]
      : null;

  const { top, left, right, bottom, front, back } = cubeState;

  const resetCube = () => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    moveQueueRef.current = [];
    activeTurnRef.current = null;
    setActiveTurn(null);
    cubeStateRef.current = DEFAULT_STATE;
    setCubeState(DEFAULT_STATE);
    setMoveStack([]);
    setSolutionMoves([]);
    Cookies.remove("rubiksCube");
  };

  useEffect(() => {
    Cookies.set("rubiksCube", JSON.stringify(cubeState), { expires: 7 });
  }, [cubeState]);

  const ru = (px) => `calc(${px} * var(--ru))`;

  const ColorDot = ({ color }) => (
    <div
      className={`rounded-md shadow-[inset_1px_1px_2px_rgba(255,255,255,0.45),inset_-1px_-1px_2px_rgba(0,0,0,0.28)] ${color === "r" ? "bg-red-500" :
        color === "y" ? "bg-yellow-400" :
          color === "g" ? "bg-green-500" :
            color === "b" ? "bg-blue-500" :
              color === "o" ? "bg-orange-500" : "bg-slate-100"
        }`}
      style={{
        width: ru(22),
        height: ru(22),
      }}
    />
  );

  const syncSolutionAfterMove = (nextCube, moveName) => {
    setSolutionMoves(prev => {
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
          : [{ notation: "✓", button: "solved", label: "Solved", isDouble: false }];
      }
      try {
        return solveCubeState(nextCube);
      } catch {
        return [];
      }
    });
  };

  const commitMove = (name, recordMove = true) => {
    const nextCube = applyCubeMove(cubeStateRef.current, name);
    cubeStateRef.current = nextCube;
    setCubeState(nextCube);
    if (recordMove) {
      setMoveStack(prev => [...prev, name]);
      syncSolutionAfterMove(nextCube, name);
    } else {
      setMoveStack(prev => prev.slice(0, -1));
      setSolutionMoves(prev => {
        if (prev.length === 0) return prev;
        try {
          return solveCubeState(nextCube);
        } catch {
          return [];
        }
      });
    }
  };

  const startTurn = (name, recordMove = true) => {
    const turn = {
      id: ++turnSeqRef.current,
      moveName: name,
      recordMove,
      ...buildSliceMeta(name),
    };
    activeTurnRef.current = turn;
    setActiveTurn(turn);
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = setTimeout(() => {
      completeTurn(turn.id);
    }, 520);
  };

  const completeTurn = (turnId) => {
    const finished = activeTurnRef.current;
    if (!finished || finished.id !== turnId) return;
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    commitMove(finished.moveName, finished.recordMove);

    if (moveQueueRef.current.length > 0) {
      const next = moveQueueRef.current.shift();
      startTurn(next.moveName, next.recordMove);
    } else {
      activeTurnRef.current = null;
      setActiveTurn(null);
    }
  };

  const runMove = (name, recordMove = true) => {
    if (activeTabRef.current !== "cube") {
      commitMove(name, recordMove);
      return;
    }
    if (activeTurnRef.current) {
      moveQueueRef.current.push({ moveName: name, recordMove });
      return;
    }
    startTurn(name, recordMove);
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
    { text: "T", left: 356, top: 165 },
    { text: "F", left: 210, top: 480 },
    { text: "R", left: 510, top: 480 },
    { text: "Bk", left: 650, top: 160 },
    { text: "L", left: 70, top: 160 },
    { text: "Bt", left: 360, top: 690 },
  ];

  const faceGrids = [
    { data: top, left: 352, top: 244, transformClass: "-skew-3 rotate-45" },
    { data: left, left: 125, top: 207, transformClass: "rotate-80 skew-11" },
    { data: back, left: 575, top: 202, transformClass: "-skew-10 -rotate-81" },
    { data: front, left: 272, top: 420, transformClass: "skew-5 rotate-10" },
    { data: right, left: 438, top: 420, transformClass: "-skew-6 -rotate-9" },
    { data: bottom, left: 355, top: 585, transformClass: "-rotate-45 skew-8" },
  ];

  return (
    <div className="h-dvh w-screen cubicle-bg text-white relative overflow-hidden flex flex-col justify-between items-center p-[clamp(0.45rem,1.5vmin,1.25rem)] gap-[clamp(0.4rem,1.2vmin,0.85rem)]">
      {/* Top Bar */}
      <div className="z-50 flex flex-wrap items-center justify-between gap-[clamp(0.4rem,1.2vmin,1rem)] w-full max-w-[96vw] shrink-0">
        <div className="flex-1 min-w-[min(100%,18rem)] max-w-full flex flex-wrap items-center justify-center sm:justify-start gap-[clamp(0.45rem,1.2vmin,1rem)]">
          {/* Brand + Session Telemetry Pill */}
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

          <RubiksSolver
            top={top}
            bottom={bottom}
            left={left}
            right={right}
            front={front}
            back={back}
            moveFunctions={moveFunctions}
            solutionMoves={solutionMoves}
            setSolutionMoves={setSolutionMoves}
          />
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
            onClick={() => setActiveTab("cube")}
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
            onClick={() => setActiveTab("OpenView")}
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
              {faceLabels.map(({ text, left: lx, top: ty }) => (
                <h1
                  key={text}
                  className="bg-white/[0.06] border border-white/10 text-slate-300/60 backdrop-blur-sm absolute text-center font-bold flex items-center justify-center"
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
              ))}

              {/* Color Dots Grids */}
              {faceGrids.map((grid, idx) => (
                <div
                  key={idx}
                  className={`absolute z-20 grid grid-cols-3 place-items-center bg-slate-950/75 border border-white/10 shadow-lg ${grid.transformClass}`}
                  style={{
                    width: ru(76),
                    height: ru(76),
                    padding: ru(3),
                    gap: ru(2),
                    borderRadius: ru(10),
                    left: ru(grid.left),
                    top: ru(grid.top),
                  }}
                >
                  {grid.data.map((c, i) => (
                    <ColorDot key={i} color={c} />
                  ))}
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
                    const isNext = nextStep?.button === `a${btn.id}`;
                    return (
                      <button
                        key={btn.id}
                        onClick={() => runMove(`a${btn.id}`)}
                        title={isNext ? `Next step: ${nextStep.notation}` : `Move ${btn.term}`}
                        className={`absolute rounded-full z-20 flex flex-col items-center justify-center font-bold transition-all cursor-pointer shadow-lg ${
                          isNext
                            ? "bg-emerald-400 hover:bg-emerald-300 text-emerald-950 ring-2 ring-white shadow-[0_0_18px_rgba(52,211,153,0.95)] animate-pulse z-30"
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

        {/* Right: 3D Cube or Opened View */}
        <div className="panel-slot flex-1 min-w-0 min-h-0 w-full h-full flex items-center justify-center">
          {activeTab === "cube" ? (
            <div className="relative drop-shadow-[0_0_45px_rgba(56,189,248,0.22)] flex items-center justify-center">
              <Cube
                top={top}
                bottom={bottom}
                left={left}
                right={right}
                front={front}
                back={back}
                moveFunctions={moveFunctions}
                nextStep={nextStep}
                activeTurn={activeTurn}
                onTurnComplete={completeTurn}
              />
            </div>
          ) : (
            activeTab === "OpenView" && (
              <div className="relative drop-shadow-[0_0_45px_rgba(139,92,246,0.2)] flex items-center justify-center">
                <OpenedCubeView top={top} bottom={bottom} left={left} right={right} front={front} back={back} moveFunctions={moveFunctions} nextStep={nextStep} />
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