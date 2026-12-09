import React, { useState } from 'react';
import { solveCubeState } from './cubeSolver.js';

const RubiksSolver = ({ top, left, right, bottom, front, back, moveFunctions, solutionMoves: controlledMoves, setSolutionMoves: setControlledMoves }) => {
  const [localMoves, setLocalMoves] = useState([]);
  const [loading, setLoading] = useState(false);

  const solutionMoves = controlledMoves ?? localMoves;
  const setSolutionMoves = setControlledMoves ?? setLocalMoves;

  const generateSolution = () => {
    setLoading(true);
    try {
      setSolutionMoves(solveCubeState({ top, left, right, bottom, front, back }));
    } catch (e) {
      console.error(e);
      setSolutionMoves([{ notation: "Error", button: "err", label: "Invalid State", isDouble: false }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-[clamp(0.4rem,1vmin,0.75rem)] bg-white/[0.07] p-[clamp(0.28rem,0.75vmin,0.5rem)] pl-[clamp(0.45rem,1vmin,0.65rem)] pr-[clamp(0.6rem,1.2vmin,1rem)] rounded-3xl backdrop-blur-xl border border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.45)] transition-all duration-300 max-w-full">
      <button
        onClick={generateSolution}
        disabled={loading}
        className="whitespace-nowrap bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold py-[clamp(0.35rem,0.85vmin,0.55rem)] px-[clamp(0.85rem,1.8vmin,1.4rem)] rounded-full text-[clamp(0.7rem,1.35vmin,0.85rem)] transition-all shadow-lg shadow-violet-600/30 disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Analyzing..." : "Solve"}
      </button>

      <div className="h-[clamp(1.2rem,2.4vmin,1.75rem)] w-[1px] bg-white/15" />

      <div className="flex flex-wrap justify-center gap-[clamp(0.2rem,0.5vmin,0.375rem)] max-w-[min(86vw,36rem)] max-h-[10dvh] overflow-y-auto">
        {solutionMoves.length > 0 ? (
          solutionMoves.map((step, i) => {
            const isNext = i === 0 && step.button !== "err" && step.button !== "solved";
            return (
              <button
                onClick={() => {
                  if (step.button === "err" || step.button === "solved") return;
                  moveFunctions[step.button]?.();
                  if (step.isDouble) moveFunctions[step.button]?.();
                }}
                key={i}
                className={`flex-shrink-0 border px-[clamp(0.45rem,0.85vmin,0.65rem)] py-[clamp(0.15rem,0.4vmin,0.25rem)] rounded-full flex items-center gap-1 transition-all group cursor-pointer ${
                  isNext
                    ? "bg-emerald-400/25 hover:bg-emerald-400/40 border-emerald-300/80 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.45)]"
                    : "bg-white/[0.06] hover:bg-white/20 border-white/12 text-slate-200"
                }`}
              >
                <span className={`text-[clamp(0.5rem,1vmin,0.5625rem)] font-mono ${isNext ? "text-emerald-300" : "text-violet-300 group-hover:text-white"}`}>{i + 1}</span>
                <span className="font-bold text-[clamp(0.6rem,1.1vmin,0.7rem)]">{step.notation}</span>
              </button>
            );
          })
        ) : (
          <div className="text-slate-300/80 text-[clamp(0.58rem,1.1vmin,0.68rem)] px-2 whitespace-nowrap font-medium flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            Ready to solve
          </div>
        )}
      </div>
    </div>
  );
};

export default RubiksSolver;