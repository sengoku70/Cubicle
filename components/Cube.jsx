import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import "./Cube.css";

const getCapTransform = (axis, d) => {
  if (axis === "Y") return `translateY(calc(${d} * var(--cu))) rotateX(90deg)`;
  if (axis === "X") return `translateX(calc(${d} * var(--cu))) rotateY(90deg)`;
  return `translateZ(calc(${d} * var(--cu)))`;
};

const MOVE_FACE_MAP = {
  a1: "down", a4: "down",
  a3: "up",   a6: "up",
  a7: "back", a12: "back",
  a9: "front", a11: "front",
  a13: "left", a18: "left",
  a15: "right", a16: "right",
};

const SLICE_AXIS_MAP = {
  a2: "Y", a5: "Y",
  a8: "Z", a10: "Z",
  a14: "X", a17: "X",
};

const TARGET_Y = {
  front: [-22, 22],
  right: [-68, -112],
  left: [68, 112],
  back: [158, -158],
};

const FACE_PANELS = [
  { faceName: "front", key: "front" },
  { faceName: "back", key: "back" },
  { faceName: "right", key: "right" },
  { faceName: "left", key: "left" },
  { faceName: "up", key: "top" },
  { faceName: "down", key: "bottom" },
];

const degToRad = (d) => (d * Math.PI) / 180;
const nearestAngle = (cur, target) => cur + (((target - cur) % 360 + 540) % 360 - 180);

const getFaceCameraZ = (face, rx, ry) => {
  const cx = Math.cos(degToRad(rx));
  const sx = Math.sin(degToRad(rx));
  const cy = Math.cos(degToRad(ry));
  const sy = Math.sin(degToRad(ry));
  if (face === "front") return cx * cy;
  if (face === "back") return -cx * cy;
  if (face === "right") return -cx * sy;
  if (face === "left") return cx * sy;
  if (face === "up") return -sx;
  if (face === "down") return sx;
  return 1;
};

const getTargetRotationForFace = (face, cur) => {
  if (face === "up") return { x: nearestAngle(cur.x, -65), y: cur.y };
  if (face === "down") return { x: nearestAngle(cur.x, 65), y: cur.y };
  const candidates = TARGET_Y[face];
  let bestY = nearestAngle(cur.y, candidates[0]);
  for (const c of candidates) {
    const ny = nearestAngle(cur.y, c);
    if (Math.abs(ny - cur.y) < Math.abs(bestY - cur.y)) bestY = ny;
  }
  return { x: nearestAngle(cur.x, -22), y: bestY };
};

const Cube = forwardRef(function Cube({
  top,
  bottom,
  left,
  right,
  front,
  back,
  moveFunctions,
  nextStep,
  activeTurn,
  onTurnComplete,
  speed = 2,
  isIntroDropping = false,
  introDurationMs = 4800,
  onIntroDropEnd,
  onHoverFace,
  onHoverMove,
}, ref) {
  const containerRef = useRef(null);
  const dragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const [rotation, setRotation] = useState({ x: -30, y: -30 });
  const [smoothRotate, setSmoothRotate] = useState(false);
  const rotationRef = useRef(rotation);

  const applyRotation = (next, smooth) => {
    rotationRef.current = next;
    setSmoothRotate(smooth);
    setRotation(next);
  };

  useImperativeHandle(ref, () => ({
    focusMove(moveName) {
      const cur = rotationRef.current;
      const face = MOVE_FACE_MAP[moveName];
      if (face) {
        if (getFaceCameraZ(face, cur.x, cur.y) < 0.35) {
          applyRotation(getTargetRotationForFace(face, cur), true);
        }
        return;
      }
      // Middle slice: tilt only if edge-on to camera (e.g. looking straight at top/bottom for E)
      const sliceAxis = SLICE_AXIS_MAP[moveName];
      if (sliceAxis === "Y" && Math.abs(Math.cos(degToRad(cur.x))) < 0.45) {
        applyRotation({ x: nearestAngle(cur.x, -25), y: cur.y }, true);
      } else if (sliceAxis === "X" && Math.abs(getFaceCameraZ("right", cur.x, cur.y)) > 0.9) {
        applyRotation({ x: nearestAngle(cur.x, -22), y: nearestAngle(cur.y, cur.y >= 0 ? 45 : -45) }, true);
      } else if (sliceAxis === "Z" && Math.abs(getFaceCameraZ("front", cur.x, cur.y)) > 0.9) {
        applyRotation({ x: nearestAngle(cur.x, -22), y: nearestAngle(cur.y, cur.y >= 0 ? 45 : -45) }, true);
      }
    },
  }));

  // letter → color
  const colorMap = {
    y: "#FFEB3B",
    w: "#FFFFFF",
    r: "#F44336",
    o: "#FF7A1A",
    g: "#4CAF50",
    b: "#2196F3",
  };

  const faces = {
    up: top,
    down: bottom,
    left,
    right,
    front,
    back,
  };

  const onPointerDown = (e) => {
    dragging.current = true;
    setSmoothRotate(false);
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e) => {
    if (!dragging.current) return;

    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };

    const next = {
      x: rotationRef.current.x - dy * 0.3,
      y: rotationRef.current.y + dx * 0.3,
    };
    rotationRef.current = next;
    setRotation(next);
  };

  const onPointerUp = () => {
    dragging.current = false;
  };

  const getButtonConfig = (faceName, i) => {
    if (i === 4) return [];

    const makeFaceMap = (actions) => ({
      0: [
        { a: actions.TRL, l: '←', pos: 'left' },
        { a: actions.LCU, l: '↑', pos: 'top' }
      ],
      1: [
        { a: actions.MCU, l: '↑', pos: 'top' }
      ],
      2: [
        { a: actions.TRR, l: '→', pos: 'right' },
        { a: actions.RCU, l: '↑', pos: 'top' }
      ],
      3: [
        { a: actions.MRL, l: '←', pos: 'left' }
      ],
      5: [
        { a: actions.MRR, l: '→', pos: 'right' }
      ],
      6: [
        { a: actions.BRL, l: '←', pos: 'left' },
        { a: actions.LCD, l: '↓', pos: 'bottom' }
      ],
      7: [
        { a: actions.MCD, l: '↓', pos: 'bottom' }
      ],
      8: [
        { a: actions.BRR, l: '→', pos: 'right' },
        { a: actions.RCD, l: '↓', pos: 'bottom' }
      ]
    });

    const maps = {
      front: makeFaceMap({ TRL: 'a3', TRR: 'a6', BRL: 'a1', BRR: 'a4', LCU: 'a13', LCD: 'a18', RCU: 'a15', RCD: 'a16', MCU: 'a14', MCD: 'a17', MRL: 'a2', MRR: 'a5' }),
      back: makeFaceMap({ TRL: 'a3', TRR: 'a6', BRL: 'a1', BRR: 'a4', LCU: 'a16', LCD: 'a15', RCU: 'a18', RCD: 'a13', MCU: 'a17', MCD: 'a14', MRL: 'a2', MRR: 'a5' }),
      right: makeFaceMap({ TRL: 'a3', TRR: 'a6', BRL: 'a1', BRR: 'a4', LCU: 'a9', LCD: 'a11', RCU: 'a7', RCD: 'a12', MCU: 'a8', MCD: 'a10', MRL: 'a2', MRR: 'a5' }),
      left: makeFaceMap({ TRL: 'a3', TRR: 'a6', BRL: 'a1', BRR: 'a4', LCU: 'a12', LCD: 'a7', RCU: 'a11', RCD: 'a9', MCU: 'a10', MCD: 'a8', MRL: 'a2', MRR: 'a5' }),
      up: makeFaceMap({ TRL: 'a7', TRR: 'a12', BRL: 'a9', BRR: 'a11', LCU: 'a13', LCD: 'a18', RCU: 'a15', RCD: 'a16', MCU: 'a14', MCD: 'a17', MRL: 'a8', MRR: 'a10' }),
      down: makeFaceMap({ TRL: 'a11', TRR: 'a9', BRL: 'a12', BRR: 'a7', LCU: 'a13', LCD: 'a18', RCU: 'a15', RCD: 'a16', MCU: 'a14', MCD: 'a17', MRL: 'a10', MRR: 'a8' })
    };
    return maps[faceName][i] || [];
  };

  const getCornerMiterClass = (i, pos) => {
    if (i === 0) return `cubie-btn--corner-tl-${pos}`;
    if (i === 2) return `cubie-btn--corner-tr-${pos}`;
    if (i === 6) return `cubie-btn--corner-bl-${pos}`;
    if (i === 8) return `cubie-btn--corner-br-${pos}`;
    return "";
  };

  const renderFace = (faceName) => {
    const hiddenSet = activeTurn?.mask?.[faceName];
    return faces[faceName].map((cell, i) => {
      const isHidden = hiddenSet ? hiddenSet.includes(i) : false;
      const btns = moveFunctions ? getButtonConfig(faceName, i) : [];
      return (
        <div
          key={i}
          className={`cubie ${isHidden ? "cubie--hidden" : ""}`}
          style={{ background: isHidden ? "transparent" : colorMap[cell], position: 'relative' }}
        >
          {btns.map((btn, idx) => {
            const isNext = nextStep?.button === btn.a;
            const miterClass = getCornerMiterClass(i, btn.pos);
            return (
              <button
                key={idx}
                className={`cubie-btn cubie-btn--${btn.pos} ${miterClass} ${isNext ? "cubie-btn--next" : ""}`}
                title={isNext ? `Next step: ${nextStep.notation}` : undefined}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseEnter={() => onHoverMove?.(btn.a)}
                onMouseLeave={() => onHoverMove?.((prev) => (prev === btn.a ? null : prev))}
                onClick={(e) => {
                  e.stopPropagation();
                  if (moveFunctions[btn.a]) moveFunctions[btn.a]();
                }}
              >
                {isNext ? (
                  <>
                    <span style={{ fontSize: "calc(7 * var(--cu))", fontWeight: 900, letterSpacing: "0.02em" }}>NEXT</span>
                    <span style={{ fontSize: "calc(11 * var(--cu))", fontWeight: 900 }}>{nextStep.notation}</span>
                  </>
                ) : (
                  btn.l
                )}
              </button>
            );
          })}
        </div>
      );
    });
  };

  const renderSliceFace = (faceName) => {
    const activeIndices = activeTurn?.mask?.[faceName];
    if (!activeIndices) return null;
    return (
      <div key={faceName} className={`face ${faceName} face--slice`}>
        {faces[faceName].map((cell, i) => {
          const isInSlice = activeIndices.includes(i);
          return (
            <div
              key={i}
              className={`cubie ${isInSlice ? "" : "cubie--hidden"}`}
              style={isInSlice ? { background: colorMap[cell] } : undefined}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="cube-page"
      style={{
        "--slice-ms": `${Math.round(900 / speed)}ms`,
        "--rotate-ms": `${Math.round(960 / speed)}ms`,
        "--intro-ms": `${introDurationMs}ms`,
      }}
    >
      <div
        ref={containerRef}
        className={`cube-viewport ${isIntroDropping ? "cube-viewport--intro" : ""}`}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && isIntroDropping) {
            onIntroDropEnd?.();
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          onPointerUp();
          onHoverFace?.(null);
          onHoverMove?.(null);
        }}
      >
        <div
          className={`cube-scene ${smoothRotate ? "cube-scene--smooth" : ""}`}
          style={{
            transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`
          }}
          onMouseLeave={() => {
            onHoverFace?.(null);
            onHoverMove?.(null);
          }}
        >
          {/* Static cube faces (moving slice cells hide during activeTurn) */}
          {FACE_PANELS.map(({ faceName, key }) => (
            <div
              key={faceName}
              className={`face ${faceName}`}
              onMouseEnter={() => onHoverFace?.(key)}
              onMouseLeave={() => onHoverFace?.((prev) => (prev === key ? null : prev))}
            >
              {renderFace(faceName)}
            </div>
          ))}

          {/* Inner cut cap(s) on the remaining static cube body */}
          {activeTurn &&
            activeTurn.caps.map((d, idx) => (
              <div
                key={`body-cap-${idx}`}
                className="slice-cap"
                style={{ transform: getCapTransform(activeTurn.axis, d) }}
              />
            ))}

          {/* Transient 3D slice that appears only during rotation, then unmounts */}
          {activeTurn && (
            <div
              key={activeTurn.id}
              className="slice-pivot"
              style={{
                "--ax": activeTurn.axis === "X" ? 1 : 0,
                "--ay": activeTurn.axis === "Y" ? 1 : 0,
                "--az": activeTurn.axis === "Z" ? 1 : 0,
                "--turn-deg": `${activeTurn.deg}deg`,
              }}
              onAnimationEnd={() => onTurnComplete?.(activeTurn.id)}
            >
              {activeTurn.caps.map((d, idx) => (
                <div
                  key={`slice-cap-${idx}`}
                  className="slice-cap"
                  style={{ transform: getCapTransform(activeTurn.axis, d) }}
                />
              ))}
              {["front", "back", "right", "left", "up", "down"].map(renderSliceFace)}
            </div>
          )}
        </div>
      </div>

      <div
        className="navigation-panel"
        style={{ opacity: isIntroDropping ? 0.3 : 1, transition: "opacity 500ms ease" }}
      >
        <button className="nav-btn" onClick={() => applyRotation({ x: 0, y: nearestAngle(rotationRef.current.y, 0) }, true)}>Front</button>
        <button className="nav-btn" onClick={() => applyRotation({ x: 0, y: nearestAngle(rotationRef.current.y, 180) }, true)}>Back</button>
        <button className="nav-btn" onClick={() => applyRotation({ x: 0, y: nearestAngle(rotationRef.current.y, -90) }, true)}>Right</button>
        <button className="nav-btn" onClick={() => applyRotation({ x: 0, y: nearestAngle(rotationRef.current.y, 90) }, true)}>Left</button>
        <button className="nav-btn" onClick={() => applyRotation({ x: nearestAngle(rotationRef.current.x, -90), y: nearestAngle(rotationRef.current.y, 0) }, true)}>Top</button>
        <button className="nav-btn" onClick={() => applyRotation({ x: nearestAngle(rotationRef.current.x, 90), y: nearestAngle(rotationRef.current.y, 0) }, true)}>Bottom</button>
      </div>
    </div>
  );
});

export default Cube;
