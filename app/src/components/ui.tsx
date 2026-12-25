import { useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';
import type { Person } from '../lib/split';

// Stroke icons, 24x24.
const ICONS = {
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0',
  check: 'M5 12l5 5 9-10',
  link: 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  plus: 'M12 5v14M5 12h14',
  share: 'M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  chevron: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  copy: 'M9 9h11v11H9zM5 15V4h11',
  download: 'M12 3v13M7 11l5 5 5-5M5 21h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  open: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
};
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22, stroke = 'currentColor', width = 2.1 }: { name: IconName; size?: number; stroke?: string; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const AVATAR_COLOURS = ['#DDE4FF', '#D7F2DF', '#FFF0C2', '#FFE1DC', '#E8DDFF', '#D6F0F5', '#F5E1D0'];

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function Avatar({ person, index, size = 42, ring = false }: { person: Person; index: number; size?: number; ring?: boolean }) {
  const bg = person.isMe ? '#F3B565' : AVATAR_COLOURS[index % AVATAR_COLOURS.length];
  return (
    <div className="avatar" style={{ width: size, height: size, background: bg, fontSize: Math.round(size * 0.34), border: ring ? '3px solid #4B2E1E' : undefined }}>
      {person.isMe ? 'Me' : initials(person.name)}
    </div>
  );
}

export function TopBar({ title, back, step, right }: { title?: string; back?: string; step?: string; right?: React.ReactNode }) {
  return (
    <div className="topbar">
      {back ? (
        <a className="iconbtn" href={back} aria-label="Back">
          <Icon name="back" size={24} />
        </a>
      ) : (
        <span style={{ width: 44 }} />
      )}
      <span className="title">{title}</span>
      {right ?? <span className="step">{step}</span>}
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

export function Progress({ done, total, dark = false }: { done: number; total: number; dark?: boolean }) {
  return (
    <div className="progress" style={{ gridTemplateColumns: `repeat(${Math.max(total, 1)}, minmax(0, 1fr))` }}>
      {Array.from({ length: Math.max(total, 1) }, (_, i) => (
        <span key={i} className={i < done ? 'on' : ''} style={dark ? { background: i < done ? '#4B2E1E' : '#EEE7E1' } : undefined} />
      ))}
    </div>
  );
}

export function qrDataUrl(payload: string, cellSize = 8) {
  const qr = qrcode(0, 'M');
  qr.addData(payload);
  qr.make();
  return qr.createDataURL(cellSize, cellSize * 3);
}

// Small "Copied" message at the bottom.
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2200);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? <div className="toast" role="status">{msg}</div> : null;
  return [node, setMsg] as const;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older Safari over plain http: fall back to a hidden textarea.
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
