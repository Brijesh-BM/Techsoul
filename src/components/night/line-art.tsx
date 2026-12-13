import type { CSSProperties, ReactNode } from "react";

/**
 * Thin-stroke diagrams for each technical domain (night style). Strokes draw themselves when an
 * ancestor <InView> becomes visible (see .line-art in globals.css); node dots fade in after.
 * Every shape uses pathLength=1 so one CSS dash rule animates any geometry.
 */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1, vectorEffect: "non-scaling-stroke", pathLength: 1 } as const;

function Dot({ cx, cy, d = 900 }: { cx: number; cy: number; d?: number }) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3}
      fill="currentColor"
      className="opacity-0 transition-opacity duration-500 [[data-visible=true]_&]:opacity-100"
      style={{ transitionDelay: `${d}ms` }}
    />
  );
}

const ART: Record<string, ReactNode> = {
  // Code: a call graph branching from one function.
  "software-engineering": (
    <>
      <path {...S} d="M40 60 L70 60 M40 60 L40 140 L70 140" />
      <path {...S} d="M160 60 L130 60 M160 60 L160 140 L130 140" />
      <path {...S} d="M100 70 L100 100 L70 125 M100 100 L130 125 M100 100 L100 135" />
      <Dot cx={100} cy={70} />
      <Dot cx={70} cy={125} d={1050} />
      <Dot cx={130} cy={125} d={1100} />
      <Dot cx={100} cy={135} d={1150} />
    </>
  ),
  // AI: three layers of a network, fully connected.
  "ai-ml": (
    <>
      {[50, 100, 150].map((x1, li) =>
        li < 2
          ? [60, 100, 140].flatMap((y1) => [60, 100, 140].map((y2) => <path key={`${x1}-${y1}-${y2}`} {...S} d={`M${x1} ${y1} L${x1 + 50} ${y2}`} />))
          : null,
      )}
      {[50, 100, 150].flatMap((x, i) => [60, 100, 140].map((y, j) => <Dot key={`${x}${y}`} cx={x} cy={y} d={900 + (i * 3 + j) * 40} />))}
    </>
  ),
  // Data: stacked ellipses of a database feeding a pipeline.
  "data-engineering": (
    <>
      <ellipse {...S} cx={80} cy={60} rx={40} ry={12} />
      <path {...S} d="M40 60 L40 140 M120 60 L120 140" />
      <ellipse {...S} cx={80} cy={100} rx={40} ry={12} />
      <ellipse {...S} cx={80} cy={140} rx={40} ry={12} />
      <path {...S} d="M120 100 L150 100 L150 60 M150 100 L150 140 L175 140" />
      <Dot cx={150} cy={60} />
      <Dot cx={175} cy={140} d={1050} />
    </>
  ),
  // Cloud: concentric arcs over a row of nodes.
  "cloud-devops": (
    <>
      <path {...S} d="M40 120 A60 60 0 0 1 160 120" />
      <path {...S} d="M60 120 A40 40 0 0 1 140 120" />
      <path {...S} d="M80 120 A20 20 0 0 1 120 120" />
      <path {...S} d="M30 150 L170 150 M60 150 L60 120 M100 150 L100 120 M140 150 L140 120" />
      <Dot cx={60} cy={150} />
      <Dot cx={100} cy={150} d={1000} />
      <Dot cx={140} cy={150} d={1100} />
    </>
  ),
  // Security: nested rings around a locked core.
  "security-networking": (
    <>
      <circle {...S} cx={100} cy={100} r={64} />
      <circle {...S} cx={100} cy={100} r={44} />
      <circle {...S} cx={100} cy={100} r={24} />
      <path {...S} d="M100 36 L100 76 M36 100 L76 100 M164 100 L124 100 M100 164 L100 124" />
      <Dot cx={100} cy={100} />
      <Dot cx={100} cy={36} d={1050} />
      <Dot cx={164} cy={100} d={1100} />
    </>
  ),
  // IoT: a chip with pins and a signal arc.
  "iot-hardware": (
    <>
      <rect {...S} x={70} y={70} width={60} height={60} />
      <path {...S} d="M80 70 L80 50 M100 70 L100 50 M120 70 L120 50 M80 130 L80 150 M100 130 L100 150 M120 130 L120 150 M70 85 L50 85 M70 115 L50 115 M130 85 L150 85 M130 115 L150 115" />
      <path {...S} d="M150 40 A20 20 0 0 1 170 60 M150 30 A30 30 0 0 1 180 60" />
      <Dot cx={150} cy={60} />
    </>
  ),
  // UI/UX: nested frames of a layout.
  "ui-ux": (
    <>
      <rect {...S} x={40} y={50} width={120} height={100} />
      <path {...S} d="M40 70 L160 70 M80 70 L80 150" />
      <rect {...S} x={92} y={82} width={56} height={26} />
      <path {...S} d="M92 122 L148 122 M92 134 L130 134" />
      <Dot cx={50} cy={60} />
      <Dot cx={60} cy={60} d={980} />
    </>
  ),
  // Research: an orbit with a probe on an elliptical path.
  "technical-research": (
    <>
      <ellipse {...S} cx={100} cy={100} rx={70} ry={30} transform="rotate(-20 100 100)" />
      <ellipse {...S} cx={100} cy={100} rx={70} ry={30} transform="rotate(40 100 100)" />
      <circle {...S} cx={100} cy={100} r={14} />
      <Dot cx={160} cy={76} />
      <Dot cx={68} cy={150} d={1100} />
    </>
  ),
};

export function LineArt({ slug, className, style }: { slug: string; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={`line-art ${className ?? ""}`} style={style}>
      {ART[slug] ?? ART["technical-research"]}
    </svg>
  );
}
