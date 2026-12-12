import React, { useState } from 'react';
import { solveCubeState } from './cubeSolver.js';

const SPEEDS = [1, 1.5, 2];

const RubiksSolver = ({
  top,
  left,
  right,
  bottom,
  front,
  back,
  moveFunctions,
  solutionMoves: controlledMoves,
  setSolutionMoves: setControlledMoves,
  isPlaying = false,
  onTogglePlay,
  speed = 2,
  onChangeSpeed,
}) => {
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

  const hasActiveMoves =
    solutionMoves.length > 0 &&
    solutionMoves[0].button !== "solved" &&
    solutionMoves[0].button !== "err";

  const isSolved = solutionMoves.length > 0 && solutionMoves[0].button === "solved";

  return (
    <div
      className={`shrink-0 flex flex-row flex-nowrap landscape:flex-col items-center justify-start gap-[clamp(0.45rem,1vmin,0.7rem)] bg-white/[0.06] p-[clamp(0.45rem,1.1vmin,0.75rem)] rounded-2xl landscape:rounded-3xl backdrop-blur-xl border border-white/15 shadow-[0_16px_48px_rgba(0,0,0,0.45)] transition-all duration-300 max-w-[96vw] min-h-0 landscape:w-[clamp(7.5rem,12.5vw,10rem)] z-40 ${
        hasActiveMoves ? "landscape:self-stretch landscape:my-[clamp(0.4rem,1.2vh,0.9rem)]" : ""
      }`}
    >
      {/* Solve + Play/Pause Controls */}
      <div className="shrink-0 flex flex-col gap-[clamp(0.3rem,0.7vmin,0.45rem)] landscape:w-full">
        <div className="flex items-center gap-[clamp(0.3rem,0.7vmin,0.45rem)] landscape:w-full">
          <button
            onClick={generateSolution}
            disabled={loading}
            className="flex-1 whitespace-nowrap bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold py-[clamp(0.4rem,0.9vmin,0.6rem)] px-[clamp(0.7rem,1.4vmin,1rem)] rounded-full text-[clamp(0.7rem,1.35vmin,0.85rem)] transition-all shadow-lg shadow-violet-600/30 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Analyzing..." : "Solve"}
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={loading || isSolved}
            title={isPlaying ? "Pause auto-solve" : "Auto-solve cube"}
            aria-label={isPlaying ? "Pause auto-solve" : "Auto-solve cube"}
            className={`shrink-0 w-[clamp(1.9rem,4.2vmin,2.35rem)] h-[clamp(1.9rem,4.2vmin,2.35rem)] rounded-full flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isPlaying
                ? "bg-emerald-400 text-emerald-950 ring-2 ring-white shadow-[0_0_16px_rgba(52,211,153,0.9)] animate-pulse"
                : "bg-emerald-500/20 hover:bg-emerald-400 hover:text-emerald-950 text-emerald-300 border border-emerald-400/50 shadow-md"
            }`}
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[clamp(0.8rem,1.8vmin,1rem)] h-[clamp(0.8rem,1.8vmin,1rem)]">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-[clamp(0.8rem,1.8vmin,1rem)] h-[clamp(0.8rem,1.8vmin,1rem)] translate-x-[0.5px]">
                <path d="M8 5.5v13l11-6.5-11-6.5z" />
              </svg>
            )}
          </button>
        </div>

        {/* 3 Speed Selector: 1x, 1.5x, 2x */}
        <div
          role="group"
          aria-label="Playback speed"
          className="flex items-center justify-between gap-1 bg-white/[0.05] p-[clamp(0.15rem,0.35vmin,0.22rem)] rounded-full border border-white/10 landscape:w-full"
        >
          {SPEEDS.map((s) => {
            const active = speed === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => onChangeSpeed?.(s)}
                className={`flex-1 py-[clamp(0.18rem,0.45vmin,0.3rem)] px-[clamp(0.35rem,0.7vmin,0.5rem)] rounded-full text-[clamp(0.58rem,1.05vmin,0.7rem)] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-violet-500 text-white shadow-sm shadow-violet-500/40"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                }`}
              >
                {s}x
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-[clamp(1.2rem,2.4vmin,1.75rem)] w-[1px] landscape:w-full landscape:h-[1px] bg-white/15 shrink-0" />

      <div
        className={`solver-scroll flex flex-row flex-nowrap landscape:flex-col items-center landscape:items-stretch justify-start gap-[clamp(0.25rem,0.65vmin,0.45rem)] landscape:w-full pr-0.5 ${
          hasActiveMoves
            ? "flex-1 min-w-0 min-h-0 overflow-x-auto landscape:overflow-x-hidden landscape:overflow-y-auto"
            : "shrink-0"
        }`}
      >
        {solutionMoves.length > 0 ? (
          solutionMoves.map((step, i) => {
            const isNext = i === 0 && step.button !== "err" && step.button !== "solved";
            const isSolvedBadge = step.button === "solved";
            return (
              <button
                onClick={() => {
                  if (step.button === "err" || step.button === "solved") return;
                  moveFunctions[step.button]?.();
                  if (step.isDouble) moveFunctions[step.button]?.();
                }}
                key={step.id ?? `${i}-${step.notation}`}
                className={`solver-step flex-shrink-0 whitespace-nowrap border px-[clamp(0.55rem,1vmin,0.75rem)] py-[clamp(0.25rem,0.6vmin,0.45rem)] rounded-xl flex items-center justify-between gap-2 transition-all duration-200 group cursor-pointer ${
                  isNext
                    ? "bg-emerald-400/25 hover:bg-emerald-400/40 border-emerald-300/85 text-emerald-100 shadow-[0_0_14px_rgba(52,211,153,0.45)]"
                    : isSolvedBadge
                      ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200 justify-center"
                      : "bg-white/[0.06] hover:bg-white/15 border-white/12 text-slate-200"
                }`}
              >
                <span className={`text-[clamp(0.52rem,0.95vmin,0.62rem)] font-mono uppercase ${isNext ? "text-emerald-300 font-bold" : "text-slate-400 group-hover:text-white"}`}>
                  {isNext ? "Next" : isSolvedBadge ? "Done" : `#${i + 1}`}
                </span>
                <span className="font-extrabold text-[clamp(0.7rem,1.3vmin,0.85rem)]">{step.notation}</span>
              </button>
            );
          })
        ) : (
          <div className="text-slate-300/80 text-[clamp(0.58rem,1.1vmin,0.68rem)] py-1 px-1 whitespace-nowrap font-medium flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
            Ready
          </div>
        )}
      </div>
    </div>
  );
};

export default RubiksSolver;