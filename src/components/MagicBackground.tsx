// Fixed decorative layer: dark grain, purple mist, constellations and astrolabe rings.
const CONSTELLATIONS: [number, number][][] = [
  [[60, 120], [140, 180], [210, 150], [300, 230], [260, 320]],
  [[1720, 160], [1650, 250], [1700, 340], [1600, 420], [1690, 500]],
  [[90, 620], [180, 700], [130, 800], [240, 860]],
  [[1550, 700], [1640, 780], [1760, 760], [1820, 860]],
  [[400, 950], [480, 1010], [560, 980]],
];

export function MagicBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_45%,var(--plum-deep)_0%,transparent_70%)] opacity-70" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_10%_90%,var(--plum)_0%,transparent_70%)] opacity-25" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_90%_10%,var(--plum)_0%,transparent_70%)] opacity-20" />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1880 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 0.8  0 0 0 0 0.65  0 0 0 0 0.3  0 0 0 0.06 0" /></filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#grain)" />
        <g fill="none" stroke="var(--gold)" strokeOpacity="0.09">
          <circle cx="0" cy="0" r="260" /><circle cx="0" cy="0" r="330" strokeDasharray="2 8" /><circle cx="0" cy="0" r="420" />
          <circle cx="1880" cy="0" r="300" /><circle cx="1880" cy="0" r="380" strokeDasharray="2 8" /><circle cx="1880" cy="0" r="470" />
          <circle cx="1840" cy="470" r="70" /><circle cx="1840" cy="470" r="40" strokeDasharray="3 5" />
          <path d="M1770 470h140M1840 400v140M1790 420l100 100M1890 420l-100 100" />
          <circle cx="0" cy="1000" r="300" /><circle cx="0" cy="1000" r="380" strokeDasharray="2 8" />
          <circle cx="1880" cy="1000" r="260" />
        </g>
        <g stroke="var(--gold)" strokeOpacity="0.16" fill="var(--gold)">
          {CONSTELLATIONS.map((c, i) => (
            <g key={i}>
              <polyline points={c.map((p) => p.join(",")).join(" ")} fill="none" />
              {c.map(([x, y], j) => <circle key={j} cx={x} cy={y} r={j % 2 ? 2 : 3} fillOpacity="0.5" stroke="none" />)}
            </g>
          ))}
        </g>
        <g fill="var(--gold)">
          {Array.from({ length: 70 }, (_, i) => (
            <circle key={i} cx={(i * 397) % 1880} cy={(i * 211) % 1000} r={(i % 3) * 0.5 + 0.6} fillOpacity={0.12 + (i % 5) * 0.06} />
          ))}
        </g>
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,var(--background)_100%)]" />
    </div>
  );
}