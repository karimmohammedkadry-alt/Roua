interface RoyaLogoProps {
  variant?: 'default' | 'light' | 'hero';
  size?: 'sm' | 'md' | 'lg';
}

export function RoyaLogo({ variant = 'default', size = 'md' }: RoyaLogoProps) {
  const iconDim = size === 'lg' ? 48 : size === 'sm' ? 24 : 30;
  const textSize =
    size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-xl' : 'text-2xl';

  const textColor =
    variant === 'light'
      ? 'text-white'
      : 'text-[#111111] dark:text-white';

  const strokeFrameColor =
    variant === 'light' ? '#FFFFFF' : '#C8102E';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${textColor}`}>
      {/* Architectural Eye / Vision Crest Logo for Ro'ya */}
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="3"
          y="3"
          width="34"
          height="34"
          rx="6"
          stroke={strokeFrameColor}
          strokeWidth="2.4"
        />
        <path
          d="M8.5 20C11.5 14.2 15.5 11.5 20 11.5C24.5 11.5 28.5 14.2 31.5 20C28.5 25.8 24.5 28.5 20 28.5C15.5 28.5 11.5 25.8 8.5 20Z"
          stroke="#C8102E"
          strokeWidth="2.2"
          fill={variant === 'light' ? '#18181B' : 'none'}
        />
        <path d="M20 15L24.5 20L20 25L15.5 20L20 15Z" fill="#C8102E" />
        <circle cx="20" cy="20" r="1.7" fill="#FFFFFF" />
      </svg>

      <span className={`font-display font-bold tracking-tight leading-none ${textSize}`}>
        رؤية
      </span>
    </div>
  );
}
