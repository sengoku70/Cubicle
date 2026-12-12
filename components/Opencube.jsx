import React from 'react';

// Reusable ColorDot component from the main app for consistency
const ColorDot = ({ color }) => (
  <div
    className={`w-full h-full shadow-[inset_1px_1px_2px_rgba(255,255,255,0.45),inset_-1px_-1px_2px_rgba(0,0,0,0.25)] ${color === "r" ? "bg-red-500" :
      color === "y" ? "bg-yellow-400" :
        color === "g" ? "bg-green-500" :
          color === "b" ? "bg-blue-500" :
            color === "o" ? "bg-orange-500" : "bg-slate-100"
      }`}
    style={{
      borderRadius: "calc(5 * var(--ou))",
    }}
  />
);

// New component for the opened cube view
function OpenedCubeView({ top, left, right, bottom, front, back, moveFunctions, nextStep, onHoverFace, onHoverMove }) {
  const faces = [
    {
      name: "Top", data: top, gridClass: "col-start-2 row-start-1", title: "Top",
      buttons: [{ action: "a6", label: "↺ U'" }, { action: "a3", label: "↻ U" }],
    },
    {
      name: "Left", data: left, gridClass: "col-start-1 row-start-2", title: "Left",
      buttons: [{ action: "a13", label: "↺ L'" }, { action: "a18", label: "↻ L" }],
    },
    {
      name: "Front", data: front, gridClass: "col-start-2 row-start-2", title: "Front",
      buttons: [{ action: "a9", label: "↺ F'" }, { action: "a11", label: "↻ F" }],
    },
    {
      name: "Back", data: back, gridClass: "col-start-4 row-start-2", title: "Back",
      buttons: [{ action: "a12", label: "↺ B'" }, { action: "a7", label: "↻ B" }],
    },
    {
      name: "Right", data: right, gridClass: "col-start-3 row-start-2", title: "Right",
      buttons: [{ action: "a16", label: "↺ R'" }, { action: "a15", label: "↻ R" }],
    },
    {
      name: "Bottom", data: bottom, gridClass: "col-start-2 row-start-3", title: "Bottom",
      buttons: [{ action: "a1", label: "↺ D'" }, { action: "a4", label: "↻ D" }],
    },
  ];

  return (
    <div
      className="flex flex-col items-center justify-center"
      style={{ "--ou": "min(calc(100cqw / 720), calc(100cqh / 670))" }}
    >
      <div
        className="grid grid-cols-4 grid-rows-3 relative border border-white/12 bg-white/[0.035] backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.5)]"
        onMouseLeave={() => {
          onHoverFace?.(null);
          onHoverMove?.(null);
        }}
        style={{
          width: "calc(700 * var(--ou))",
          height: "calc(650 * var(--ou))",
          gap: "calc(16 * var(--ou))",
          padding: "calc(28 * var(--ou))",
          borderRadius: "calc(32 * var(--ou))",
        }}
      >

        {faces.map((face) => {
          const faceKey = face.name.toLowerCase();
          return (
          <div
            key={face.name}
            className={`${face.gridClass} flex flex-col items-center justify-center relative group`}
            onMouseEnter={() => onHoverFace?.(faceKey)}
            onMouseLeave={() => onHoverFace?.((prev) => (prev === faceKey ? null : prev))}
          >
            {/* Control Panel (Title + Buttons) */}
            <div
              className="flex flex-col items-center"
              style={{ gap: "calc(4 * var(--ou))", marginBottom: "calc(6 * var(--ou))" }}
            >
              <span
                className="uppercase tracking-[0.22em] font-black text-slate-400 group-hover:text-violet-300 transition-colors"
                style={{ fontSize: "calc(10 * var(--ou))", lineHeight: 1 }}
              >
                {face.title}
              </span>
              <div
                className="flex items-center bg-white/[0.06] rounded-full border border-white/12 backdrop-blur-sm"
                style={{ gap: "calc(4 * var(--ou))", padding: "calc(3 * var(--ou))" }}
              >
                {face.buttons.map((btn) => {
                  const isNext = nextStep?.button === btn.action;
                  return (
                    <button
                      key={btn.action}
                      onMouseEnter={() => onHoverMove?.(btn.action)}
                      onMouseLeave={() => onHoverMove?.((prev) => (prev === btn.action ? null : prev))}
                      onClick={() => moveFunctions?.[btn.action]?.()}
                      title={isNext ? `Next step: ${nextStep.notation}` : btn.label}
                      className={`rounded-full font-bold flex items-center justify-center transition-all cursor-pointer whitespace-nowrap ${
                        isNext
                          ? "bg-emerald-400 text-emerald-950 ring-2 ring-white shadow-[0_0_14px_rgba(52,211,153,0.9)] animate-pulse"
                          : "bg-white/10 hover:bg-sky-500/80 hover:text-slate-950 text-white border border-white/15"
                      }`}
                      style={{
                        padding: "calc(3 * var(--ou)) calc(8 * var(--ou))",
                        fontSize: "calc(10 * var(--ou))",
                        lineHeight: 1.1,
                      }}
                    >
                      {isNext ? `NEXT ${nextStep.notation}` : btn.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Face Grid */}
            <div
              className="grid grid-cols-3 grid-rows-3 border border-white/15 bg-slate-950/90 shadow-[0_10px_28px_rgba(0,0,0,0.55)] group-hover:border-violet-400/50 transition-all duration-300"
              style={{
                width: "calc(134 * var(--ou))",
                height: "calc(134 * var(--ou))",
                padding: "calc(4 * var(--ou))",
                gap: "calc(3 * var(--ou))",
                borderRadius: "calc(12 * var(--ou))",
              }}
            >
              {face.data.map((color, index) => (
                <ColorDot key={index} color={color} />
              ))}
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}

export default OpenedCubeView;