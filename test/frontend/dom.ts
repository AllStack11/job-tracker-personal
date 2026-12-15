import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');

/** Body markup from the real index.html, minus scripts (we import app.js ourselves). */
function bodyMarkup(): string {
  const html = readFileSync(path.join(publicDir, 'index.html'), 'utf8');
  const match = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (!match) throw new Error('public/index.html has no <body>');
  return match[1].replace(/<script[\s\S]*?<\/script>/gi, '');
}

export type TestApplication = {
  id: string;
  company: string;
  role: string;
  status: string;
  applied_date: string;
  link: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

/**
 * Creates a fresh happy-dom window populated with the app shell and exposes
 * the browser globals that public/app.js relies on.
 */
export function setupDom(): Window {
  const window = new Window({ url: 'https://job-tracker.test/', width: 1280, height: 800 });
  window.document.body.innerHTML = bodyMarkup();

  const g = globalThis as Record<string, unknown>;
  g.window = window;
  g.document = window.document;
  g.requestAnimationFrame = window.requestAnimationFrame.bind(window);
  g.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
  g.Event = window.Event;
  g.MouseEvent = window.MouseEvent;
  g.KeyboardEvent = window.KeyboardEvent;
  g.CustomEvent = window.CustomEvent;
  g.HTMLElement = window.HTMLElement;
  g.Element = window.Element;
  g.Node = window.Node;

  return window;
}

/** Imports public/app.js; the module auto-runs init() on import. */
export async function mountApp(): Promise<void> {
  // @ts-expect-error public/app.js is a plain browser script without type declarations
  await import('../../public/app.js');
}

/** Local YYYY-MM-DD for a date offset from today (matches todayISO() in app.js). */
export function isoDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Query one element (throws if missing) typed as a DOM element. */
export function q<T extends Element = HTMLElement>(window: Window, selector: string): T {
  const el = window.document.querySelector(selector);
  if (!el) throw new Error(`No element matches ${selector}`);
  return el as unknown as T;
}

/** Query all elements typed as DOM elements. */
export function qa<T extends Element = HTMLElement>(window: Window, selector: string): T[] {
  return [...window.document.querySelectorAll(selector)] as unknown as T[];
}

export function click(window: Window, el: Element): void {
  const MouseEventCtor = (window as unknown as { MouseEvent: typeof MouseEvent }).MouseEvent;
  el.dispatchEvent(new MouseEventCtor('click', { bubbles: true, cancelable: true }));
}

export function typeInto(
  window: Window,
  input: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): void {
  input.value = value;
  const event = new window.Event('input', { bubbles: true }) as unknown as Event;
  input.dispatchEvent(event);
}

export function submit(window: Window, form: HTMLFormElement): void {
  const event = new window.Event('submit', {
    bubbles: true,
    cancelable: true,
  }) as unknown as Event;
  form.dispatchEvent(event);
}

export function pressKey(window: Window, key: string): void {
  const target = (window.document.activeElement ?? window.document) as unknown as {
    dispatchEvent(event: unknown): boolean;
  };
  target.dispatchEvent(
    new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
}

export function cardByCompany(window: Window, company: string): HTMLElement {
  const card = qa(window, '.card').find(
    (c) => c.querySelector('.card-company')?.textContent === company,
  );
  if (!card) throw new Error(`No card rendered for ${company}`);
  return card;
}
