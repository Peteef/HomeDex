import { useEffect } from 'react';
import { photoUrl, useEditPlant } from '../../../features/plants/index.ts';
import type { PlantDetails } from '../../../features/plants/index.ts';
import type { EditPlantContext, PlantFormField, PlantFormValues } from '../types.ts';
import { editPlantValues, toPlantChanges, validatePlantEdit } from './editPlantForm.ts';
import { formDraft } from './formDraft.ts';
import { shownPhoto } from './plantForm.ts';
import { usePlantFormState } from './usePlantFormState.ts';

const EDIT_DRAFT_KEY_PREFIX = 'plant-assistant.edit-plant-draft.';

const draftOf = (plant: PlantDetails) =>
  formDraft<PlantFormValues>(`${EDIT_DRAFT_KEY_PREFIX}${String(plant.id)}`);

export const useEditPlantForm = () => {
  const edit = useEditPlant();

  const state = usePlantFormState<PlantFormValues, EditPlantContext, PlantFormField>(
    validatePlantEdit,
  );

  const editedForm = state.form?.edited === true ? state.form : null;

  useEffect(() => {
    if (editedForm !== null) {
      draftOf(editedForm.context.plant).save(editedForm.values);
    }
  }, [editedForm]);

  const open = (plant: PlantDetails): void => {
    edit.reset();
    const restored = draftOf(plant).read();

    if (restored === null) {
      state.open({ plant }, editPlantValues(plant));
    } else {
      state.restore({ plant }, restored);
    }
  };

  const startOver = (): void => {
    if (state.form === null) {
      return;
    }

    const { plant } = state.form.context;
    draftOf(plant).clear();
    state.open({ plant }, editPlantValues(plant));
  };

  const save = (): void => {
    state.submit((values, { plant }) => {
      const saved = (): void => {
        draftOf(plant).clear();
        state.close();
      };

      edit.mutate({ id: plant.id, changes: toPlantChanges(values) }, { onSuccess: saved });
    });
  };

  return {
    form: state.form,
    errors: state.errors,
    photoUrl:
      state.form === null
        ? null
        : shownPhoto(state.form.values.photo, photoUrl(state.form.context.plant)),
    saving: edit.isPending,
    failed: edit.isError,
    open,
    startOver,
    close: state.close,
    change: state.change,
    addTag: state.addTag,
    removeTag: state.removeTag,
    choosePhoto: state.choosePhoto,
    removePhoto: state.removePhoto,
    save,
  };
};
