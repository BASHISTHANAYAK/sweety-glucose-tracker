export function Logo({ light = false, size = 'md' }) {
  const iconSize = size === 'lg' ? 36 : 30;
  const textClass =
    size === 'lg' ? 'text-2xl font-bold tracking-tight' : 'text-xl font-bold tracking-tight';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="10"
          fill={light ? 'rgba(255,255,255,0.18)' : '#0D9488'}
        />
        <path
          d="M18 7.5C18 7.5 10.5 16.2 10.5 21.5C10.5 25.6421 13.8579 29 18 29C22.1421 29 25.5 25.6421 25.5 21.5C25.5 16.2 18 7.5 18 7.5Z"
          fill="white"
        />
        <path
          d="M13.5 21.8H15.8L17.1 19L19.1 24.1L20.5 21.8H22.5"
          stroke={light ? '#0F766E' : '#0D9488'}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`${textClass} ${light ? 'text-white' : 'text-slate-900'}`}>Sweety</span>
    </div>
  );
}
