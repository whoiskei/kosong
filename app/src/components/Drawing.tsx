// Line-art drawings from the Kopi design: 64x64 viewBox, stroke 2.4, round caps, one flat fill.
// On brown: white strokes, kaya fill. On white: black strokes, the drawing's own fill.
import type { DrawingName } from '../lib/types';

export const DRAWINGS: { name: DrawingName; label: string; tile: string }[] = [
  { name: 'bowl', label: 'Bowl of rice', tile: '#F6EEE7' },
  { name: 'kopi', label: 'Cup of kopi', tile: '#F3E3D3' },
  { name: 'shuttlecock', label: 'Shuttlecock', tile: '#FFF0C2' },
  { name: 'car', label: 'Car', tile: '#E1F3E7' },
  { name: 'groceries', label: 'Grocery bag', tile: '#FFE3DD' },
  { name: 'suitcase', label: 'Suitcase', tile: '#E3E8FF' },
];

const ownFill: Record<DrawingName, string> = {
  bowl: '#F3B565', kopi: '#F3B565', shuttlecock: '#F2B950', car: '#6CC495', groceries: '#F7A47F', suitcase: '#8FA7FF',
};

export function Drawing({ name, size, onBrown = false, style }: { name: DrawingName; size: number; onBrown?: boolean; style?: React.CSSProperties }) {
  const stroke = onBrown ? '#FFFFFF' : '#000000';
  const main = onBrown ? '#F3B565' : ownFill[name];
  const second = onBrown ? 'rgba(255,255,255,.28)' : '#FFFFFF';
  const label = DRAWINGS.find((d) => d.name === name)?.label ?? name;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={stroke} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={label} style={style}>
      {name === 'bowl' && (
        <>
          <path d="M24 17c-2-2.5 2-4.5 0-7M32 15c-2-2.5 2-4.5 0-7M40 17c-2-2.5 2-4.5 0-7" opacity=".7" />
          <path d="M12 33c1-7 9-11 20-11s19 4 20 11z" fill={second} />
          <path d="M34 31L57 12M37 32L60 16" />
          <path d="M8 33h48c0 12-10.7 21-24 21S8 45 8 33z" fill={main} />
          <path d="M25 54l-1.5 4h17L39 54" fill={main} />
        </>
      )}
      {name === 'kopi' && (
        <>
          <path d="M22 16c-2-2.5 2-4.5 0-7M30 14c-2-2.5 2-4.5 0-7M38 16c-2-2.5 2-4.5 0-7" opacity=".7" />
          <path d="M44 29h4a6 6 0 0 1 0 12h-5" />
          <path d="M14 24h30v14a15 15 0 0 1-30 0z" fill={main} />
          <path d="M8 53c8 3 34 3 42 0" />
        </>
      )}
      {name === 'shuttlecock' && (
        <>
          <path d="M23 45L13 14c12-5 26-5 38 0L41 45z" fill={second} />
          <path d="M32 45V10M17 27c10-3 20-3 30 0" />
          <path d="M23 45h18v3a9 9 0 0 1-18 0z" fill={main} />
        </>
      )}
      {name === 'car' && (
        <>
          <path d="M8 43v-8c0-2 1.5-3.5 3.5-3.5L18 22c1-1.5 2.5-2.5 4.5-2.5h19c2 0 3.5 1 4.5 2.5l6.5 9.5c2 0 3.5 1.5 3.5 3.5v8z" fill={main} />
          <path d="M21 31.5l4.5-6.5h13l4.5 6.5z" fill={second} />
          <circle cx="20" cy="44" r="5.5" fill={second} />
          <circle cx="44" cy="44" r="5.5" fill={second} />
        </>
      )}
      {name === 'groceries' && (
        <>
          <path d="M37 27l10-18" strokeWidth={3.4} />
          <path d="M47 9c4 0 6 3 4.5 6.5L44 14z" fill={onBrown ? second : '#6CC495'} />
          <path d="M25 27v-4a7 7 0 0 1 14 0v4" />
          <path d="M15 27h34l-3.5 27h-27z" fill={main} />
        </>
      )}
      {name === 'suitcase' && (
        <>
          <path d="M26 21v-6h12v6" />
          <rect x="14" y="21" width="36" height="31" rx="6" fill={main} />
          <path d="M24 21v31M40 21v31M20 52v4M44 52v4" />
        </>
      )}
    </svg>
  );
}

export function DrawingTile({ name, size = 50 }: { name: DrawingName; size?: number }) {
  const tile = DRAWINGS.find((d) => d.name === name)?.tile ?? '#F6EEE7';
  return (
    <div className="tile" style={{ width: size, height: size, borderRadius: size * 0.32, background: tile }}>
      <Drawing name={name} size={size * 0.72} />
    </div>
  );
}
