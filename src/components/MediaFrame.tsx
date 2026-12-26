import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface MediaFrameProps {
  src?: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  caption?: string;
  priority?: boolean;
  fallbackTitle?: string;
}

export function MediaFrame({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  caption,
  priority = false,
  fallbackTitle,
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`m-0 flex flex-col ${className}`}>
      <div className={`relative w-full overflow-hidden bg-navy-50 ${aspectClass}`}>
        {src && !failed ? (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 p-6 text-center text-white">
            <BookOpen className="mb-3 h-7 w-7 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
            <p className="max-w-xs font-serif text-base font-medium leading-snug text-white/95">
              {fallbackTitle || 'Edutech Consult'}
            </p>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 font-serif text-xs italic text-slate-600">{caption}</figcaption>
      )}
    </figure>
  );
}
