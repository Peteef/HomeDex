import { PlantForm } from './PlantForm.tsx';
import type { PlantFormProps } from './PlantForm.tsx';

export type EditPlantFormProps = Omit<PlantFormProps, 'dateField'>;

export const EditPlantForm = (props: EditPlantFormProps) => (
  <PlantForm dateField={null} {...props} />
);
