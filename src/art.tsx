import type { Area, Icon } from "./types";

const S = {
  stroke: "#2c4a9e",
  strokeWidth: 2.4,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

const shapes: Record<Icon, React.ReactNode> = {
  rocket: (
    <>
      <path
        d="M11 29l-6 7 1-10 6-5zM29 29l6 7-1-10-6-5z"
        fill="#8fc9fd"
        {...S}
      />
      <path d="M16 33l4 6 4-6z" fill="#ffd84d" {...S} />
      <path d="M20 2c8 6 11 17 7 31H13C9 19 12 8 20 2z" fill="#fff" {...S} />
      <path
        d="M20 2c4 3 6.500 6.500 8 11H12c1.500-4.500 4-8 8-11z"
        fill="#ffabc6"
        {...S}
      />
      <circle cx="20" cy="21" r="4.500" fill="#8fc9fd" {...S} />
    </>
  ),
  planet: (
    <>
      <circle cx="20" cy="20" r="12" fill="#ffe476" {...S} />
      <path
        d="M9 18c7 3 15 3 22 0"
        fill="none"
        stroke="#f3bd3f"
        strokeWidth="2"
      />
      <path
        d="M9.500 24C2 29 1 33 5 34c6 1 24-8 31-17 3-5-1-6-6-4"
        fill="none"
        stroke="#2c4a9e"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M9.500 24C2 29 1 33 5 34c6 1 24-8 31-17 3-5-1-6-6-4"
        fill="none"
        stroke="#ffabc6"
        strokeWidth="2.400"
        strokeLinecap="round"
      />
    </>
  ),
  flask: (
    <>
      <path
        d="M15 5h10v10l9 17c1 3-1 5-4 5H10c-3 0-5-2-4-5l9-17z"
        fill="#fff"
        {...S}
      />
      <path
        d="M11 24h18l5 8c1 3-1 5-4 5H10c-3 0-5-2-4-5z"
        fill="#8fc9fd"
        {...S}
      />
      <path d="M13 5h14" {...S} />
      <circle cx="17" cy="30" r="1.700" fill="#fff" />
      <circle cx="24" cy="28" r="1.200" fill="#fff" />
    </>
  ),
  palette: (
    <>
      <path
        d="M20 6C9 6 3 13 3 21s7 14 16 13c5-1 2-6 6-7s12 1 12-8S30 6 20 6z"
        fill="#fff3bd"
        {...S}
      />
      <circle cx="11" cy="18" r="2.800" fill="#ff9fbd" />
      <circle cx="19" cy="13" r="2.800" fill="#6fb6f5" />
      <circle cx="28" cy="15" r="2.800" fill="#ffd33d" />
      <circle cx="13" cy="27" r="2.800" fill="#9ada73" />
    </>
  ),
  note: (
    <>
      <path
        d="M14 30V9l20-4v21"
        fill="none"
        stroke="#2c4a9e"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M14 30V9l20-4v21"
        fill="none"
        stroke="#ffabc6"
        strokeWidth="2.200"
      />
      <ellipse cx="10" cy="31" rx="6" ry="4.500" fill="#ffabc6" {...S} />
      <ellipse cx="30" cy="27" rx="6" ry="4.500" fill="#ffabc6" {...S} />
    </>
  ),
  plane: (
    <>
      <path d="M37 5L3 18l11 5 4 12 6-7 7 4z" fill="#fff" {...S} />
      <path d="M14 23L37 5 18 35" fill="none" {...S} />
    </>
  ),
};

export const IconArt = ({ name, size = 40 }: { name: Icon; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    aria-hidden="true"
    className="shrink-0"
  >
    {shapes[name]}
  </svg>
);

const emblem: Record<Area, React.ReactNode> = {
  interest: (
    <path
      d="M32 40c-12-7-11-16-5-16 3 0 5 3 5 3s2-3 5-3c6 0 7 9-5 16z"
      fill="#ff9fbd"
      {...S}
    />
  ),
  strength: (
    <path
      d="M32 22l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"
      fill="#ffd33d"
      {...S}
    />
  ),
  value: <path d="M27 24h10l5 6-10 11-10-11z" fill="#8fc9fd" {...S} />,
  env: <path d="M22 31l10-9 10 9h-3v10H25V31z" fill="#bfe89a" {...S} />,
  explore: (
    <>
      <circle cx="32" cy="32" r="9" fill="#fff" {...S} />
      <path d="M36 28l-2 6-6 2 2-6z" fill="#ff9fbd" />
    </>
  ),
};

export const Folder = ({ area, size = 56 }: { area: Area; size?: number }) => (
  <svg
    width={size}
    height={size * 0.82}
    viewBox="0 0 64 52"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M3 9c0-3 2-5 5-5h16l7 8h25c3 0 5 2 5 5v28c0 3-2 5-5 5H8c-3 0-5-2-5-5z"
      fill="#ffe476"
      {...S}
    />
    <path d="M3 17h58v28c0 3-2 5-5 5H8c-3 0-5-2-5-5z" fill="#fff3bd" {...S} />
    <g transform="translate(0 1)">{emblem[area]}</g>
  </svg>
);

export const Cloud = ({ className = "" }) => (
  <svg viewBox="0 0 90 46" className={className} aria-hidden="true">
    <path
      d="M14 44C-2 44-1 22 16 23c1-12 17-16 24-8C46-3 74 3 71 21c22-4 24 23 6 23z"
      fill="#fff"
    />
  </svg>
);

const art = {
  cloud: [370, 334],
  flower: [248, 316],
  ghost: [198, 318],
  friends: [603, 373],
} as const;
export const Friend = ({
  name,
  height,
  className = "",
}: {
  name: keyof typeof art;
  height: number;
  className?: string;
}) => (
  <img
    src={`/art/${name}.webp`}
    alt=""
    width={Math.round((art[name][0] / art[name][1]) * height)}
    height={height}
    className={`shrink-0 ${className}`}
  />
);
