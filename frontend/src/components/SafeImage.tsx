import { useState } from 'react';
import { Scissors } from 'lucide-react';

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1E36] to-[#1D406B] text-white p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Scissors className="w-8 h-8 text-amber-400 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-200 line-clamp-2 max-w-[180px]">
          {fallbackTitle || alt}
        </span>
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
}
