export const E2E_DATA_DIR = '.e2e-data';
export const E2E_USER = { username: 'Ash', password: 'fake-e2e-password' };
export const E2E_SECOND_USER = { username: 'Misty', password: 'fake-e2e-password' };
export const E2E_ARCHIVED_USER = { username: 'Gary', password: 'fake-e2e-password' };

export const PROJECTS = {
  iphone13Mini: 'iphone-13-mini',
  iphone17Pro: 'iphone-17-pro',
  desktopChrome: 'desktop-chrome',
  desktopSafari: 'desktop-safari',
} as const;

// Each of these projects needs a late user of its own: they run at the same time, and a new weight
// ends the user's reminder in all of them.
export const E2E_LATE_USERS: Record<string, { username: string; password: string }> = {
  [PROJECTS.iphone13Mini]: { username: 'Nora', password: 'fake-e2e-password' },
  [PROJECTS.desktopChrome]: { username: 'Owen', password: 'fake-e2e-password' },
};
