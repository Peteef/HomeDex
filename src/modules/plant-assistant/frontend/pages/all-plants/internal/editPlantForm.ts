import type { PlantChanges, PlantDetails } from '../../../features/plants/index.ts';
import type { FormErrors, PhotoChoice, PlantFormField, PlantFormValues } from '../types.ts';
import { errorsOf, formValuesOf, toFields, validateFormFields } from './plantForm.ts';

export const editPlantValues = (plant: PlantDetails): PlantFormValues => formValuesOf(plant);

export const editDraftBasis = (plant: PlantDetails): string =>
  JSON.stringify(editPlantValues(plant));

export const validatePlantEdit = (values: PlantFormValues): FormErrors<PlantFormField> =>
  errorsOf<PlantFormField>(validateFormFields(values));

const photoChange = (photo: PhotoChoice): { photo?: string | null } => {
  switch (photo.kind) {
    case 'keep':
      return {};
    case 'remove':
      return { photo: null };
    case 'replace':
      return { photo: photo.jpeg };
  }
};

export const toPlantChanges = (values: PlantFormValues): PlantChanges => ({
  ...toFields(values),
  ...photoChange(values.photo),
});
