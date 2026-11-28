"use client";
import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

/** Mini gráfico SVG leve (sem eixos), com área em gradiente. */
export function Sparkline({
  data: input,
  color = "var(--primary)",
  height = 36,
  className,
  strokeWidth = 1.75,
}: {
  data: number[];
  color?: string;
  height?: number;
  className?: string;
  strokeWidth?: number;
}) {
  const id = React.useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  let raw = input;
  const w = 120;
  const h = height;
  if (raw.length < 2) raw = [raw[0] ?? 0, raw[0] ?? 0];
  const data = raw;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)] as const);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={className} style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={`sg-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.22} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path
        d={area}
        fill={`url(#sg-${id})`}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1, d: area }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1, d: line }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.circle
        cx={last[0]}
        cy={last[1]}
        r={2.5}
        fill={color}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1, cx: last[0], cy: last[1] }}
        transition={{ delay: reduce ? 0 : 0.7, duration: 0.3 }}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
