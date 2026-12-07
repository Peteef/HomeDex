import { useEffect } from 'react';
import { useCreatePlant } from '../../../features/plants/index.ts';
import type { DateLimits } from '../types.ts';
import { formDraft } from '../../../features/form-drafts/index.ts';
import {
  isAddPlantValues,
  lastWateredLimits,
  newPlantValues,
  toNewPlant,
  validateNewPlant,
} from './addPlantForm.ts';
import { shownPhoto, withoutPhoto } from './plantForm.ts';
import { usePlantFormState } from './usePlantFormState.ts';

const NO_LIMITS: DateLimits = {};
const ADD_DRAFT_NAME = 'add-plant-draft';
const draft = formDraft(ADD_DRAFT_NAME, { isValues: isAddPlantValues, withoutPhoto });

export const useAddPlantForm = () => {
  const create = useCreatePlant();
  const state = usePlantFormState(validateNewPlant);
  const editedValues = state.form?.edited === true ? state.form.values : null;
  const formToday = state.form?.context.today;

  useEffect(() => {
    if (editedValues !== null && formToday !== undefined) {
      draft.save(editedValues, formToday);
    }
  }, [editedValues, formToday]);

  const open = (today: string): void => {
    create.reset();
    const restored = draft.read(today);

    if (restored === null) {
      state.open({ today }, newPlantValues(today));
    } else {
      state.restore({ today }, restored);
    }
  };

  const startOver = (): void => {
    if (state.form === null) {
      return;
    }

    draft.clear();
    state.open(state.form.context, newPlantValues(state.form.context.today));
  };

  const saved = (): void => {
    draft.clear();
    state.close();
  };

  const save = (): void => {
    state.submit((values) => {
      create.mutate(toNewPlant(values), { onSuccess: saved });
    });
  };

  return {
    form: state.form,
    errors: state.errors,
    dateLimits: state.form === null ? NO_LIMITS : lastWateredLimits(state.form.context),
    photoUrl: state.form === null ? null : shownPhoto(state.form.values.photo, null),
    saving: create.isPending,
    failed: create.isError,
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
