import React, { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0e1612] via-[#080c0a] to-[#050806] text-[#00E676]/70 ${className}`}
      >
        <svg viewBox="0 0 64 64" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M18 14L32 42L46 14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M22 22H42" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          <circle cx="32" cy="48" r="5" stroke="currentColor" strokeWidth="2.5" />
        </svg>
        {fallbackLabel && (
          <span className="mt-2 text-xs font-medium text-zinc-400">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
