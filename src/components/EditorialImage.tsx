import React, { useEffect, useState } from 'react';
import { AnimatedCoffeeIcon } from './AnimatedIcons';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  aspectClassName?: string;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  priority = false,
  aspectClassName = 'aspect-[4/3]',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden bg-[#EBE4D8] ${aspectClassName} ${containerClassName}`}
    >
      {!failed && src ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EBE4D8] text-[#6E6359]">
          <AnimatedCoffeeIcon className="w-7 h-7 text-[#3B2E26] mb-2 opacity-70" />
          <span className="font-serif text-sm text-[#26201B] leading-snug max-w-[180px]">
            {alt}
          </span>
        </div>
      )}
    </div>
  );
}
