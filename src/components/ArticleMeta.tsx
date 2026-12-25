import { formatEditorialDate } from '../utils/seo';

interface ArticleMetaProps {
  category: string;
  publishedAt?: string;
  readTimeMinutes?: number;
  extra?: string;
  tone?: 'light' | 'dark';
  className?: string;
}

export function ArticleMeta({
  category,
  publishedAt,
  readTimeMinutes,
  extra,
  tone = 'light',
  className = '',
}: ArticleMetaProps) {
  const baseText = tone === 'dark' ? 'text-slate-300' : 'text-slate-600';
  const catText = tone === 'dark' ? 'text-gold-400 font-semibold' : 'text-gold-700 font-semibold';

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-snug ${baseText} ${className}`}>
      <span className={catText}>{category}</span>
      {publishedAt && (
        <>
          <span aria-hidden="true" className="opacity-60">
            ·
          </span>
          <time dateTime={publishedAt} className="tabular-nums">
            {formatEditorialDate(publishedAt)}
          </time>
        </>
      )}
      {typeof readTimeMinutes === 'number' && (
        <>
          <span aria-hidden="true" className="opacity-60">
            ·
          </span>
          <span className="tabular-nums">{readTimeMinutes} min read</span>
        </>
      )}
      {extra && (
        <>
          <span aria-hidden="true" className="opacity-60">
            ·
          </span>
          <span>{extra}</span>
        </>
      )}
    </div>
  );
}
