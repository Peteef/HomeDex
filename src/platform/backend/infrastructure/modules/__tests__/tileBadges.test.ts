import { describe, expect, it, vi } from 'vitest';
import type { Logger } from '../../logger.ts';
import { ModuleError } from '../errors.ts';
import { tileBadges } from '../tileBadges.ts';

const ASH = 1;
const MISTY = 2;

const silentLogger = (): Logger => ({
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
});

describe('tileBadges', () => {
  describe('countOnBadge', () => {
    it('should return the count when it is above 0', () => {
      // Given
      const badges = tileBadges();
      badges.set('notes', () => 7, silentLogger());

      // When
      const count = badges.countOnBadge('notes', ASH);

      // Then
      expect(count).toBe(7);
    });

    it('should return 0 when the count is 0', () => {
      // Given
      const badges = tileBadges();
      badges.set('notes', () => 0, silentLogger());

      // When
      const count = badges.countOnBadge('notes', ASH);

      // Then
      expect(count).toBe(0);
    });

    it('should return 0 without a log when the count is below 0', () => {
      // Given
      const badges = tileBadges();
      const error = vi.fn();
      badges.set('notes', () => -2, { ...silentLogger(), error });

      // When
      const count = badges.countOnBadge('notes', ASH);

      // Then
      expect(count).toBe(0);
      expect(error).not.toHaveBeenCalled();
    });

    it('should return 0 when the module set no badge', () => {
      // Given
      const badges = tileBadges();
      badges.set('notes', () => 7, silentLogger());

      // When
      const count = badges.countOnBadge('clock', ASH);

      // Then
      expect(count).toBe(0);
    });

    it('should call the count on every request when the count changes', () => {
      // Given
      const badges = tileBadges();
      const count = vi.fn().mockReturnValueOnce(2).mockReturnValueOnce(1);
      badges.set('notes', count, silentLogger());

      // When
      const counts = [badges.countOnBadge('notes', ASH), badges.countOnBadge('notes', ASH)];

      // Then
      expect(counts).toEqual([2, 1]);
    });

    it("should pass the account id to the count when counting a module's badge", () => {
      // Given
      const badges = tileBadges();
      badges.set('notes', (accountId) => (accountId === MISTY ? 4 : 1), silentLogger());

      // When
      const counts = [badges.countOnBadge('notes', ASH), badges.countOnBadge('notes', MISTY)];

      // Then
      expect(counts).toEqual([1, 4]);
    });

    it('should log the error with the account id in the module logger and return 0 when the count throws', () => {
      // Given
      const badges = tileBadges();
      const error = vi.fn();
      const logger = { ...silentLogger(), error };
      const failure = new Error('database locked');

      badges.set(
        'notes',
        () => {
          throw failure;
        },
        logger,
      );

      // When
      const count = badges.countOnBadge('notes', ASH);

      // Then
      expect(count).toBe(0);
      expect(error).toHaveBeenCalledWith('The tile badge failed for account 1', failure);
    });

    it.each([
      ['NaN', NaN],
      ['Infinity', Infinity],
      ['-Infinity', -Infinity],
      ['not a whole number', 2.5],
    ])('should give 0 and log the failure when the count is %s', (_case, value) => {
      // Given
      const badges = tileBadges();
      const error = vi.fn();
      badges.set('notes', () => value, { ...silentLogger(), error });

      // When
      const count = badges.countOnBadge('notes', ASH);

      // Then
      expect(count).toBe(0);

      expect(error).toHaveBeenCalledExactlyOnceWith(
        'The tile badge failed for account 1',
        new ModuleError('The tile badge count is not a whole number'),
      );
    });
  });

  describe('set', () => {
    it('should throw a ModuleError when a module sets its badge twice', () => {
      // Given
      const badges = tileBadges();
      badges.set('notes', () => 1, silentLogger());

      // When / Then
      expect(() => {
        badges.set('notes', () => 2, silentLogger());
      }).toThrow(new ModuleError('Module "notes" set its tile badge twice'));
    });
  });
});
