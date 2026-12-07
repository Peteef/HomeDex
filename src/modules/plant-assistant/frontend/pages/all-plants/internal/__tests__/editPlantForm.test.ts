import { describe, expect, it } from 'vitest';
import type { PlantDetails } from '../../../../features/plants/index.ts';
import type { PlantFormValues } from '../../types.ts';
import {
  editDraftBasis,
  editPlantValues,
  toPlantChanges,
  validatePlantEdit,
} from '../editPlantForm.ts';

const FERN: PlantDetails = {
  id: 1,
  name: "Bulbasaur's fern",
  description: 'Likes shade.',
  tags: ['Living room'],
  photoId: null,
  lastWateredOn: '2026-11-10',
  nextWateringOn: '2026-11-17',
  daysUntil: -3,
  urgency: 'overdue',
  summerIntervalDays: 7,
  winterIntervalDays: 14,
  currentSeason: 'winter',
};

const VALID: PlantFormValues = {
  name: "Bulbasaur's fern",
  description: '',
  tags: [],
  tagDraft: '',
  summerIntervalDays: '7',
  winterIntervalDays: '14',
  photo: { kind: 'keep' },
};

describe('editPlantForm', () => {
  describe('editPlantValues', () => {
    it('should start from the plant', () => {
      // When / Then
      expect(editPlantValues(FERN)).toEqual({
        name: "Bulbasaur's fern",
        description: 'Likes shade.',
        tags: ['Living room'],
        tagDraft: '',
        summerIntervalDays: '7',
        winterIntervalDays: '14',
        photo: { kind: 'keep' },
      });
    });
  });

  describe('editDraftBasis', () => {
    it('should give the same basis for the same plant', () => {
      // When / Then
      expect(editDraftBasis({ ...FERN })).toBe(editDraftBasis(FERN));
    });

    it.each([
      ['name', { name: "Oddish's aloe" }],
      ['description', { description: null }],
      ['tags', { tags: [] }],
      ['summer interval', { summerIntervalDays: 3 }],
      ['winter interval', { winterIntervalDays: 21 }],
    ])('should give another basis when a field of the plant differs: %s', (_field, change) => {
      // When / Then
      expect(editDraftBasis({ ...FERN, ...change })).not.toBe(editDraftBasis(FERN));
    });
  });

  describe('validatePlantEdit', () => {
    it('should find nothing wrong with valid values', () => {
      // When / Then
      expect(validatePlantEdit(VALID)).toEqual({});
    });

    it('should check the fields every plant has', () => {
      // When / Then
      expect(validatePlantEdit({ ...VALID, winterIntervalDays: '0' })).toEqual({
        winterIntervalDays: 'intervalInvalid',
      });
    });
  });

  describe('toPlantChanges', () => {
    it('should send the trimmed values without any date', () => {
      // When / Then
      expect(toPlantChanges({ ...VALID, name: ' Fern ' })).toEqual({
        name: 'Fern',
        description: null,
        tags: [],
        summerIntervalDays: 7,
        winterIntervalDays: 14,
      });
    });

    it('should send a chosen photo, null for a removed one, and nothing to keep it', () => {
      // When / Then
      expect(toPlantChanges({ ...VALID, photo: { kind: 'replace', jpeg: '/9j/AAAA' } }).photo).toBe(
        '/9j/AAAA',
      );

      expect(toPlantChanges({ ...VALID, photo: { kind: 'remove' } }).photo).toBeNull();
      expect(toPlantChanges(VALID)).not.toHaveProperty('photo');
    });
  });
});
