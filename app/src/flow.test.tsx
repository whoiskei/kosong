// @vitest-environment happy-dom
// Click-through of the real screens: set up, sample tab, a new tab end to end, friend page.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

async function freshApp() {
  vi.resetModules(); // the store reads localStorage once, when first imported
  const { App } = await import('./App');
  return render(<App />);
}

const go = async (hash: string) => {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
};

// The real backend code (worker/api.ts) on an in-memory SQLite database stands in for the server.
let serverUp = true;
beforeEach(async () => {
  localStorage.clear();
  window.history.replaceState(null, '', '/#/');
  serverUp = true;
  const { handleApi } = await import('../worker/api');
  const { sqliteDb } = await import('../worker/sqlite-db');
  const env = { DB: sqliteDb() };
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    if (!serverUp) throw new TypeError('Failed to fetch');
    return handleApi(new Request(new URL(input, window.location.origin).href, init), env);
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Open a short link (/p/abc) the way a friend's phone would: a fresh page load.
async function openPath(url: string) {
  cleanup();
  const u = new URL(url, window.location.origin);
  window.history.replaceState(null, '', u.pathname + u.hash);
  await freshApp();
}

describe('organiser flow', () => {
  test('set up, then the sample tab shows the design numbers', async () => {
    await freshApp();
    expect(screen.getByText('Set up')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('Alex'), { target: { value: 'Alex' } });
    fireEvent.change(screen.getByPlaceholderText('8123 4567'), { target: { value: '8123 4567' } });
    fireEvent.click(screen.getByText('Start my first tab'));
    await go('#/');

    await waitFor(() => expect(screen.getByText('left to collect from Marcus')).toBeTruthy());
    expect(screen.getAllByText('$24.34').length).toBeGreaterThan(0);

    await go('#/tab/sample-zichar');
    await waitFor(() => expect(screen.getByText('Paid back')).toBeTruthy());
    expect(document.body.textContent).toContain('$69.88');
    expect(document.body.textContent).toContain('of $94.22');
    for (const s of ['+$24.33', '+$22.77', '+$22.78', '$23.28']) expect(document.body.textContent).toContain(s);

    // Mark Marcus paid: tab becomes settled
    fireEvent.click(screen.getByText('Marcus'));
    fireEvent.click(screen.getByText('Mark paid'));
    await waitFor(() => expect(document.body.textContent).toContain('$94.22 of $94.22'));
  });

  test('new tab: dishes, people, send, friend page', async () => {
    localStorage.setItem('kosong.settings.v1', JSON.stringify({ name: 'Alex', paynow: '81234567' }));
    await freshApp();
    fireEvent.click(screen.getByText('New tab'));
    await waitFor(() => expect(screen.getByText('Check the receipt')).toBeTruthy());

    fireEvent.change(screen.getByLabelText('Tab name'), { target: { value: 'Kopi run' } });
    for (const [name, price] of [['Kopi C', '1.80'], ['Teh peng', '2.20'], ['Kaya toast', '3.00']]) {
      fireEvent.click(screen.getByText('Add dish'));
      const names = screen.getAllByLabelText('Dish');
      fireEvent.change(names[names.length - 1], { target: { value: name } });
      const prices = screen.getAllByLabelText(/^Price of/);
      fireEvent.change(prices[prices.length - 1], { target: { value: price } });
      fireEvent.blur(prices[prices.length - 1]);
    }
    // Typed "1.80" is tidied into currency when the field is left
    expect((screen.getByLabelText('Price of Kopi C') as HTMLInputElement).value).toBe('$1.80');
    // Kopi run: no service charge, no GST
    fireEvent.click(screen.getByLabelText('Service charge 10%'));
    fireEvent.click(screen.getByLabelText('GST 9%'));
    expect(document.body.textContent).toContain('$7.00');

    fireEvent.click(screen.getByText('Next: who had what'));
    await waitFor(() => expect(screen.getByText('Who had what')).toBeTruthy());
    for (const n of ['Ali', 'Bo']) {
      fireEvent.change(screen.getByLabelText("Friend's name"), { target: { value: n } });
      fireEvent.submit(screen.getByLabelText("Friend's name").closest('form')!);
    }
    // Every dish starts shared by everyone
    expect(screen.getAllByText('Everyone, $0.73 each').length).toBe(1);
    // Kaya toast: only You and Ali
    fireEvent.click(screen.getByText('Kaya toast'));
    fireEvent.click(screen.getByRole('button', { name: 'Bo', pressed: true }));
    await waitFor(() => expect(screen.getByText('You and Ali, $1.50 each')).toBeTruthy());
    // $7.00 split: friends' amounts differ and add up
    const { store } = await import('./lib/store');
    const { computeSplit } = await import('./lib/split');
    const tab = store.get().tabs.find((t) => t.name === 'Kopi run')!;
    const r = computeSplit(tab);
    expect(r.shares.reduce((s, x) => s + x.cents, 0)).toBe(700);
    const [, a, b] = r.shares.map((s) => s.cents);
    expect(a).not.toBe(b);

    fireEvent.click(screen.getByText('Next: send to the group'));
    await waitFor(() => expect(screen.getByText("Each person's link")).toBeTruthy());
    // Short link, once the friends' pages are saved online
    await waitFor(() => expect(screen.getByLabelText("Open Ali's link").getAttribute('href')).toMatch(/\/p\/[A-Za-z0-9]{8}$/));
    const aliLink = screen.getByLabelText("Open Ali's link").getAttribute('href')!;
    expect(screen.getByText('Share to group chat')).toBeTruthy();

    // Friend page from that link, with what they had
    await openPath(aliLink);
    await waitFor(() => expect(screen.getByText('Ali, your share is')).toBeTruthy());
    const img = screen.getByAltText(/PayNow QR code to pay Alex/) as HTMLImageElement;
    expect(img.src.startsWith('data:image/gif;base64,')).toBe(true);
    fireEvent.click(screen.getByText('What you had'));
    expect(screen.getByText('Kaya toast')).toBeTruthy();
    expect(screen.getByText('Kopi C')).toBeTruthy();
    fireEvent.click(screen.getByText("I've paid"));
    await waitFor(() => expect(screen.getByText('Thanks, Ali')).toBeTruthy());

    // Back on the organiser's phone: Ali shows as "Says paid", not yet counted
    await openPath(`/#/tab/${tab.id}`);
    await waitFor(() => expect(screen.getByText('Says paid')).toBeTruthy());
    expect(screen.getByText(/Tapped "I've paid"/)).toBeTruthy();
  });

  test("if the server can't be reached, links fall back to long ones that still work", async () => {
    serverUp = false;
    await freshApp();
    fireEvent.change(screen.getByPlaceholderText('Alex'), { target: { value: 'Alex' } });
    fireEvent.change(screen.getByPlaceholderText('8123 4567'), { target: { value: '8123 4567' } });
    fireEvent.click(screen.getByText('Start my first tab'));
    await go('#/tab/sample-zichar/send');
    await waitFor(() => expect(screen.getByText(/Couldn't reach Kosong/)).toBeTruthy());
    const link = screen.getByLabelText("Open Marcus's link").getAttribute('href')!;
    expect(link).toContain('#/p/');
    await go(link.slice(link.indexOf('#')));
    await waitFor(() => expect(screen.getByText('Marcus, your share is')).toBeTruthy());
  });

  test('a broken friend link shows a friendly message', async () => {
    await freshApp();
    await go('#/pay/garbage');
    await waitFor(() => expect(screen.getByText("This link doesn't work")).toBeTruthy());
  });
});
