// The sample tab shown on first open. split.test.ts checks its amounts.
import type { Tab } from './types';

const everyone = ['me', 'wj', 'ai', 'pr', 'mc'];

export function sampleTab(): Tab {
  return {
    id: 'sample-zichar',
    name: 'Zi char, Friday',
    place: 'Hup Lee',
    date: '2026-12-04',
    drawing: 'bowl',
    mode: 'dish',
    service: true,
    gst: true,
    totalOverrideCents: null,
    people: [
      { id: 'me', name: 'You', isMe: true },
      { id: 'wj', name: 'Wei Jie' },
      { id: 'ai', name: 'Aisyah' },
      { id: 'pr', name: 'Priya' },
      { id: 'mc', name: 'Marcus' },
    ],
    dishes: [
      { id: 'd1', name: 'Cereal prawns', priceCents: 2600, who: everyone },
      { id: 'd2', name: 'Sambal kangkong', priceCents: 1200, who: everyone },
      { id: 'd3', name: 'Beef hor fun', priceCents: 1600, who: everyone },
      { id: 'd4', name: 'Salted egg sotong', priceCents: 2000, who: everyone },
      { id: 'd5', name: 'Rice ×5', priceCents: 500, who: everyone },
      { id: 'd6', name: 'Coconut ×2', priceCents: 900, who: ['wj', 'mc'] },
      { id: 'd7', name: 'Iced lemon tea ×2', priceCents: 640, who: ['ai', 'pr'] },
      { id: 'd8', name: 'Lime juice', priceCents: 360, who: ['me'] },
    ],
    status: { wj: 'ticked', ai: 'bank', pr: 'bank', mc: 'waiting' },
    createdAt: Date.parse('2026-12-04T20:00:00+08:00'),
    sentAt: Date.parse('2026-12-04T20:31:00+08:00'),
  };
}
