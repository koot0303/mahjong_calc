import { getTileImageUrl, getTileMeta, TileCode } from '../engine';

interface TileImageProps {
  code: TileCode;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  highlighted?: boolean;
  dimmed?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<TileImageProps['size']>, string> = {
  xs: 'w-6 h-8 rounded-[3px]',
  sm: 'w-8 h-11 rounded-[4px]',
  md: 'w-10 h-14 sm:w-11 sm:h-[60px] rounded-[5px]',
  lg: 'w-11 h-[60px] sm:w-12 sm:h-16 rounded-[6px]',
};

export function TileImage({
  code,
  size = 'md',
  className = '',
  highlighted = false,
  dimmed = false,
}: TileImageProps) {
  const meta = getTileMeta(code);
  return (
    <span
      className={[
        'inline-flex items-center justify-center overflow-hidden bg-stone-50 select-none shrink-0 transition-transform',
        SIZE_CLASSES[size],
        highlighted
          ? 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
          : 'ring-1 ring-stone-400/50',
        dimmed ? 'opacity-35 grayscale' : '',
        className,
      ].join(' ')}
      title={meta.label}
    >
      <img
        src={getTileImageUrl(code)}
        alt={meta.label}
        draggable={false}
        className="w-full h-full object-contain pointer-events-none"
      />
    </span>
  );
}
