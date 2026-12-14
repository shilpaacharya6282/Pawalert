import { useState } from 'react';
import { PawPrint } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SmartImage({ src, alt, className = 'w-full h-full object-cover' }: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEAE1] dark:bg-[#222D31] text-[#0F766E] dark:text-[#2DD4BF] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <PawPrint className="w-7 h-7 mb-2 opacity-60" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#5A6569] dark:text-[#A3B1B5] line-clamp-2">
          {alt}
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
