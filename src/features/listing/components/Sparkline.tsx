interface SparklineProps {
  values: number[];
  label: string;
}

const WIDTH = 120;
const HEIGHT = 32;

/** Pure: maps values onto SVG coordinates within the viewBox. */
export function buildSparklinePoints(values: number[]): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = WIDTH / Math.max(values.length - 1, 1);
  return values
    .map((value, index) => {
      const x = index * step;
      const y = HEIGHT - ((value - min) / range) * HEIGHT;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function Sparkline({ values, label }: SparklineProps) {
  const rising = values[values.length - 1] >= values[0];
  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
    >
      <polyline
        points={buildSparklinePoints(values)}
        fill="none"
        strokeWidth={1.5}
        strokeLinejoin="round"
        className={rising ? "stroke-emerald-600" : "stroke-red-600"}
      />
    </svg>
  );
}
