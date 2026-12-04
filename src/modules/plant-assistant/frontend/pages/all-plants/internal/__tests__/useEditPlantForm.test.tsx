import { fakeApi, status, withProviders } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type { PlantDetails } from '../../../../features/plants/index.ts';
import { useEditPlantForm } from '../useEditPlantForm.ts';

const EDIT = 'PUT /api/m/plant-assistant/plants/1';

const FERN: PlantDetails = {
  id: 1,
  name: "Bulbasaur's fern",
  description: null,
  tags: [],
  photoId: null,
  lastWateredOn: '2026-11-10',
  nextWateringOn: '2026-11-17',
  daysUntil: -3,
  urgency: 'overdue',
  summerIntervalDays: 7,
  winterIntervalDays: 14,
  currentSeason: 'winter',
};

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const renderForm = () => renderHook(() => useEditPlantForm(), { wrapper });

type Form = ReturnType<typeof renderForm>;

const openFern = (form: Form) => {
  act(() => {
    form.result.current.open(FERN);
  });
};

describe('useEditPlantForm', () => {
  it('should be closed at first', () => {
    // When
    const { result } = renderForm();

    // Then
    expect(result.current.form).toBeNull();
  });

  it('should open with the values of the plant', () => {
    // Given
    const form = renderForm();

    // When
    openFern(form);

    // Then
    expect(form.result.current.form?.values.name).toBe("Bulbasaur's fern");
    expect(form.result.current.form?.context.plant).toBe(FERN);
  });

  it('should show the photo of the plant until it is removed', () => {
    // Given
    const form = renderForm();

    act(() => {
      form.result.current.open({ ...FERN, photoId: 4 });
    });

    expect(form.result.current.photoUrl).toBe('/api/m/plant-assistant/plants/1/photo?v=4');

    // When
    act(() => {
      form.result.current.removePhoto();
    });

    // Then
    expect(form.result.current.photoUrl).toBeNull();
  });

  it('should send null for a removed photo, and no photo when it is left as it is', async () => {
    // Given
    const api = fakeApi({ [EDIT]: { status: 204 } });
    const form = renderForm();

    act(() => {
      form.result.current.open({ ...FERN, photoId: 4 });
    });

    act(() => {
      form.result.current.save();
    });

    await waitFor(() => {
      expect(api.callsTo(EDIT)).toHaveLength(1);
    });

    act(() => {
      form.result.current.open({ ...FERN, photoId: 4 });
      form.result.current.removePhoto();
    });

    // When
    act(() => {
      form.result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(api.callsTo(EDIT)).toHaveLength(2);
    });

    expect(api.callsTo(EDIT)[0]?.body).not.toHaveProperty('photo');
    expect(api.callsTo(EDIT)[1]?.body).toMatchObject({ photo: null });
  });

  it('should save the changes of the plant and close when they are saved', async () => {
    // Given
    const api = fakeApi({ [EDIT]: { status: 204 } });
    const form = renderForm();
    openFern(form);

    act(() => {
      form.result.current.change('winterIntervalDays', '21');
    });

    // When
    act(() => {
      form.result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(form.result.current.form).toBeNull();
    });

    expect(api.callsTo(EDIT)[0]?.body).toEqual({
      name: "Bulbasaur's fern",
      description: null,
      tags: [],
      summerIntervalDays: 7,
      winterIntervalDays: 21,
    });
  });

  it('should stay open and say saving failed when the server refuses, until it opens again', async () => {
    // Given
    fakeApi({ [EDIT]: status(400) });
    const form = renderForm();
    openFern(form);

    // When
    act(() => {
      form.result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(form.result.current.failed).toBe(true);
    });

    expect(form.result.current.form).not.toBeNull();

    // When
    openFern(form);

    // Then
    await waitFor(() => {
      expect(form.result.current.failed).toBe(false);
    });
  });

  describe('drafts', () => {
    const EDIT_DRAFT = 'plant-assistant.edit-plant-draft.1';

    const renameFern = (form: Form) => {
      openFern(form);

      act(() => {
        form.result.current.change('name', 'Ivysaur fern');
      });
    };

    const closeForm = (form: Form) => {
      act(() => {
        form.result.current.close();
      });
    };

    it('should restore the draft when the form opens again', () => {
      // Given
      const form = renderForm();
      renameFern(form);
      closeForm(form);

      // When
      openFern(form);

      // Then
      expect(form.result.current.form).toMatchObject({
        values: { name: 'Ivysaur fern' },
        draftRestored: true,
      });
    });

    it('should open the saved values when the draft was saved for a plant that has since changed', () => {
      // Given
      const form = renderForm();
      renameFern(form);
      closeForm(form);

      // When
      act(() => {
        form.result.current.open({ ...FERN, name: "Cacnea's cactus", winterIntervalDays: 30 });
      });

      // Then
      expect(form.result.current.form).toMatchObject({
        values: { name: "Cacnea's cactus", winterIntervalDays: '30' },
        draftRestored: false,
      });

      expect(sessionStorage.getItem(EDIT_DRAFT)).toBeNull();
    });

    it('should forget the draft of a plant when asked', () => {
      // Given
      const form = renderForm();
      renameFern(form);
      closeForm(form);

      // When
      act(() => {
        form.result.current.forgetDraft(1);
      });

      // Then
      expect(sessionStorage.getItem(EDIT_DRAFT)).toBeNull();
      openFern(form);
      expect(form.result.current.form?.draftRestored).toBe(false);
    });

    it('should keep a draft for each plant', () => {
      // Given
      const form = renderForm();
      renameFern(form);
      closeForm(form);

      // When
      act(() => {
        form.result.current.open({ ...FERN, id: 2, name: "Oddish's aloe" });
      });

      // Then
      expect(form.result.current.form).toMatchObject({
        values: { name: "Oddish's aloe" },
        draftRestored: false,
      });
    });

    it('should start over with fresh values', () => {
      // Given
      const form = renderForm();
      renameFern(form);
      closeForm(form);
      openFern(form);

      // When
      act(() => {
        form.result.current.startOver();
      });

      // Then
      expect(form.result.current.form).toMatchObject({
        values: { name: "Bulbasaur's fern" },
        draftRestored: false,
      });

      expect(sessionStorage.getItem(EDIT_DRAFT)).toBeNull();
    });

    it('should remove the draft after a save', async () => {
      // Given
      fakeApi({ [EDIT]: { status: 204 } });
      const form = renderForm();
      renameFern(form);
      expect(sessionStorage.getItem(EDIT_DRAFT)).not.toBeNull();

      // When
      act(() => {
        form.result.current.save();
      });

      // Then
      await waitFor(() => {
        expect(form.result.current.form).toBeNull();
      });

      expect(sessionStorage.getItem(EDIT_DRAFT)).toBeNull();
    });

    it('should keep the draft when the form closes', () => {
      // Given
      const form = renderForm();
      renameFern(form);

      // When
      closeForm(form);

      // Then
      expect(JSON.parse(sessionStorage.getItem(EDIT_DRAFT) ?? 'null')).toMatchObject({
        values: { name: 'Ivysaur fern' },
      });
    });
  });
});
