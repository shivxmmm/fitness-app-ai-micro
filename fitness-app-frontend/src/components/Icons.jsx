export function BrandLogo({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pt-grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0d9488" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#pt-grad)" />
      <path
        d="M7 19H12L15 11L19.5 25L23 16L25 19H29"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ActivityIcon({ type, color = "currentColor", size = 20 }) {
  switch (type) {
    case "RUNNING":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="15" cy="5" r="2" />
          <path d="M10 21l2-5-3-3 3-4 4 3 3-1" />
          <path d="M6 13l3-2" />
          <path d="M14 14l2 7" />
        </svg>
      );
    case "CYCLING":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="6.5" cy="17.5" r="3.5" />
          <circle cx="17.5" cy="17.5" r="3.5" />
          <path d="M6.5 17.5L10 10h5l2.5 7.5" />
          <path d="M10 10l2.5 7.5H6.5" />
          <circle cx="14.5" cy="5.5" r="1.5" />
        </svg>
      );
    case "WALKING":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <path d="M10 22l2-7 3 3v4" />
          <path d="M8 14l3-4 3 1 3 3" />
        </svg>
      );
    case "SWIMMING":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 18c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2" />
          <path d="M4 13l5-3 5 2" />
          <circle cx="17" cy="9" r="2" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 12h4l3-7 4 14 3-7h4" />
        </svg>
      );
  }
}
