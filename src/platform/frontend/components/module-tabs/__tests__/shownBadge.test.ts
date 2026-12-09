import { List } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { shownBadge } from '../shownBadge.ts';
import type { ModuleTab } from '../types.ts';

const TAB: ModuleTab = { to: '/m/sample/log', label: 'Log', icon: List };

describe('shownBadge', () => {
  it('should return the badge when the count is above 0 and the tab is not current', () => {
    // When
    const badge = shownBadge({ ...TAB, badge: { count: 2, label: '2 new' } }, false);

    // Then
    expect(badge).toEqual({ count: 2, label: '2 new' });
  });

  it('should return null when the tab is current', () => {
    // When
    const badge = shownBadge({ ...TAB, badge: { count: 2, label: '2 new' } }, true);

    // Then
    expect(badge).toBeNull();
  });

  it('should return null when the count is 0', () => {
    // When
    const badge = shownBadge({ ...TAB, badge: { count: 0, label: '0 new' } }, false);

    // Then
    expect(badge).toBeNull();
  });

  it('should return null when the count is below 0', () => {
    // When
    const badge = shownBadge({ ...TAB, badge: { count: -1, label: '-1 new' } }, false);

    // Then
    expect(badge).toBeNull();
  });

  it('should return null when the tab has no badge', () => {
    // When
    const badge = shownBadge(TAB, false);

    // Then
    expect(badge).toBeNull();
  });
});
