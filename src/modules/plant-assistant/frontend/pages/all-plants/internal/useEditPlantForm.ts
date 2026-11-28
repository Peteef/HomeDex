import { photoUrl, useEditPlant } from '../../../features/plants/index.ts';
import type { PlantDetails } from '../../../features/plants/index.ts';
import type { EditPlantContext, PlantFormField, PlantFormValues } from '../types.ts';
import { editPlantValues, toPlantChanges, validatePlantEdit } from './editPlantForm.ts';
import { shownPhoto } from './plantForm.ts';
import { usePlantFormState } from './usePlantFormState.ts';

export const useEditPlantForm = () => {
  const edit = useEditPlant();

  const state = usePlantFormState<PlantFormValues, EditPlantContext, PlantFormField>(
    validatePlantEdit,
  );

  const open = (plant: PlantDetails): void => {
    edit.reset();
    state.open({ plant }, editPlantValues(plant));
  };

  const save = (): void => {
    state.submit((values, { plant }) => {
      edit.mutate({ id: plant.id, changes: toPlantChanges(values) }, { onSuccess: state.close });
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
    close: state.close,
    change: state.change,
    addTag: state.addTag,
    removeTag: state.removeTag,
    choosePhoto: state.choosePhoto,
    removePhoto: state.removePhoto,
    save,
  };
};
