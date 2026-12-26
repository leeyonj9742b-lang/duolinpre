interface ScoreGaugeProps {
  score: number;
  rangeLabel: string;
  cefr: string;
  targetScore?: number;
}

export function ScoreGauge({ score, rangeLabel, cefr, targetScore }: ScoreGaugeProps) {
  const clamped = Math.min(160, Math.max(10, score));
  const pct = clamped / 160;

  const size = 188;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  // DET-inspired color ramp: orange for foundation/building, green for strong/high
  const strokeColor = clamped >= 115 ? '#58CC02' : clamped >= 85 ? '#FF9600' : '#EA580C';
  const badgeClasses =
    clamped >= 115
      ? 'bg-[#EEFBE4] text-[#2B6F00] border-[#BCE89A]'
      : 'bg-[#FFF5E5] text-[#A85200] border-[#FAD296]';

  const targetAngleDeg = targetScore ? (Math.min(160, Math.max(10, targetScore)) / 160) * 360 - 90 : null;
  const targetRad = targetAngleDeg !== null ? (targetAngleDeg * Math.PI) / 180 : 0;
  const cx = size / 2;
  const cy = size / 2;
  const tx = cx + radius * Math.cos(targetRad);
  const ty = cy + radius * Math.sin(targetRad);

  return (
    <div className="relative inline-flex flex-col items-center justify-center shrink-0">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="block"
          role="img"
          aria-label={`Estimated Duolingo English Test score ${score} out of 160, CEFR level ${cefr}`}
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${cx} ${cy})`}
            className="transition-all duration-700 ease-out"
          />
          {targetAngleDeg !== null && (
            <circle
              cx={tx}
              cy={ty}
              r={5.5}
              fill="#FFFFFF"
              stroke="#1466A6"
              strokeWidth={3}
            >
              <title>Target score: {targetScore}</title>
            </circle>
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Estimated DET
          </span>
          <span
            className="text-4xl font-bold text-slate-900 leading-none my-1 tabular-nums"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {score}
          </span>
          <span
            className="text-xs font-medium text-slate-500 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {rangeLabel} / 160
          </span>
          <span
            className={`mt-2 px-2.5 py-0.5 text-xs font-bold rounded-full border ${badgeClasses}`}
          >
            CEFR {cefr}
          </span>
        </div>
      </div>

      {targetScore !== undefined && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-[#1466A6] bg-white inline-block" aria-hidden="true" />
          <span className="tabular-nums">Target marker: {targetScore}</span>
        </div>
      )}
    </div>
  );
}
