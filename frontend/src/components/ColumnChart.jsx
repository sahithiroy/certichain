import { useMemo, useRef, useState } from "react";

// Single-series column chart: thin columns with a 4px rounded cap, square at the baseline,
// hairline grid, sparse axis labels and a hover tooltip. The table view lives with the caller.
const H = 180, PAD = { top: 12, right: 8, bottom: 26, left: 36 };

function niceTicks(max) {
  if (max <= 0) return [0, 1];
  const rough = max / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= rough && s >= 1) || 1;
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let t = 0; t <= top + 1e-9; t += step) ticks.push(t);
  return ticks;
}

function columnPath(x, y, w, h) {
  const r = Math.min(4, w / 2, h);
  if (h <= 0) return "";
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/**
 * @param data   [{ label, value, tip }]  label: short x label; tip: tooltip heading
 * @param title  accessible name
 */
export default function ColumnChart({ data, title, unit = "" }) {
  const wrap = useRef(null);
  const [hover, setHover] = useState(null);
  const W = 560;
  const innerW = W - PAD.left - PAD.right, innerH = H - PAD.top - PAD.bottom;
  const max = Math.max(0, ...data.map((d) => d.value));
  const ticks = useMemo(() => niceTicks(max), [max]);
  const top = ticks.at(-1);
  const band = innerW / Math.max(1, data.length);
  const colW = Math.max(2, Math.min(24, band - 2)); // 2px surface gap between neighbours
  const y = (v) => PAD.top + innerH - (v / top) * innerH;
  const labelEvery = Math.ceil(data.length / 6);

  const move = (i, e) => {
    const box = wrap.current.getBoundingClientRect();
    setHover({ i, x: e.clientX - box.left, y: e.clientY - box.top });
  };

  return (
    <div className="column-chart" ref={wrap} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.left - 6} y={y(t) + 4} className="axis" textAnchor="end">{t.toLocaleString()}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = PAD.left + band * i + (band - colW) / 2;
          const h = y(0) - y(d.value);
          return (
            <g key={d.label + i}>
              <path d={columnPath(cx, y(d.value), colW, h)} className={`col ${hover?.i === i ? "on" : ""}`} />
              {/* hit target: the whole band, taller than the column */}
              <rect x={PAD.left + band * i} y={PAD.top} width={band} height={innerH} fill="transparent"
                onMouseMove={(e) => move(i, e)} onMouseEnter={(e) => move(i, e)} />
              {i % labelEvery === 0 && (
                <text x={PAD.left + band * i + band / 2} y={H - 8} className="axis" textAnchor="middle">{d.label}</text>
              )}
            </g>
          );
        })}
      </svg>
      {hover && data[hover.i] && (
        <div className="chart-tip" style={{ left: Math.min(hover.x + 12, (wrap.current?.clientWidth || 0) - 150), top: hover.y - 44 }}>
          <div className="muted small">{data[hover.i].tip}</div>
          <strong>{data[hover.i].value.toLocaleString()}</strong>{unit && <span className="small"> {unit}</span>}
        </div>
      )}
    </div>
  );
}
