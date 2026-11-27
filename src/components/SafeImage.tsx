import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-zinc-100 text-zinc-500 p-6 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-3 text-[#C8102E]"
        >
          <rect x="3" y="3" width="30" height="30" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 24L16 17L21 22L25 18L28 24" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="13" cy="12" r="2" fill="currentColor" />
        </svg>
        <span className="text-xs font-medium text-zinc-700">{fallbackTitle || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
