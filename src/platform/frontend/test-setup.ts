import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import i18next from 'i18next';
import { afterEach, beforeEach, vi } from 'vitest';
import './i18n.ts';

// jsdom has no modal dialog API. These only toggle the open attribute; focus trapping and the
// inert page are checked by the e2e tests in real browsers.
Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    this.open = false;
  },
});

// jsdom has no popover API, so hidePopover does nothing here. It also keeps every popover hidden,
// so tests find popover content with { hidden: true }; opening, light dismiss and Escape are
// checked by the e2e tests.
Object.assign(HTMLElement.prototype, {
  hidePopover() {
    return undefined;
  },
});

// jsdom has no matchMedia; tests run as a touch device unless they stub it themselves.
beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
});

afterEach(async () => {
  cleanup();
  await i18next.changeLanguage('en');
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
});
