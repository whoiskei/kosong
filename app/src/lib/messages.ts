import type { Settings, Tab } from './types';
import { computeSplit, formatCents } from './split';
import { friendUrl } from './cloud';

// The one message pasted into the group chat.
export function groupMessage(tab: Tab, settings: Settings): string {
  const r = computeSplit(tab);
  const lines = [`${tab.name}: ${formatCents(r.totals.total)} for ${tab.people.length}${tab.service || tab.gst ? ', with service and GST' : ''}.`, ''];
  for (const p of tab.people) {
    if (p.isMe) continue;
    const s = r.shares.find((x) => x.personId === p.id)!;
    if (s.cents <= 0) continue;
    const url = friendUrl(tab, p.id, settings);
    lines.push(`${p.name} ${formatCents(s.cents)}`);
    if (url) lines.push(url);
  }
  lines.push('', `Tap your link to pay ${settings.name} by PayNow. Exact amount please, so it ticks you off.`);
  return lines.join('\n');
}

// One friend's reminder. Light Singlish is fine here only.
export function reminderMessage(tab: Tab, personId: string, settings: Settings): string {
  const p = tab.people.find((x) => x.id === personId);
  const cents = computeSplit(tab).shares.find((s) => s.personId === personId)?.cents ?? 0;
  const url = friendUrl(tab, personId, settings);
  if (!p || !url || cents <= 0) return '';
  return `Eh ${p.name}, ${tab.name}: ${formatCents(cents)} can? Here's your link: ${url}`;
}
