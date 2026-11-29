import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import type { PlantFormValues } from '../../types.ts';
import type { EditPlantFormProps } from '../EditPlantForm.tsx';
import { EditPlantForm } from '../EditPlantForm.tsx';

const VALUES: PlantFormValues = {
  name: "Bulbasaur's fern",
  description: '',
  tags: [],
  tagDraft: '',
  summerIntervalDays: '7',
  winterIntervalDays: '14',
  photo: { kind: 'keep' },
};

const renderForm = (props: Partial<EditPlantFormProps> = {}) => {
  const onChange = vi.fn();

  render(
    <EditPlantForm
      values={VALUES}
      errors={{}}
      tagNote={null}
      tagSuggestions={[]}
      photoUrl={null}
      photoUnreadable={false}
      saving={false}
      failed={false}
      draftRestored={false}
      onChange={onChange}
      onAddTag={vi.fn()}
      onRemoveTag={vi.fn()}
      onChoosePhoto={vi.fn()}
      onRemovePhoto={vi.fn()}
      onSubmit={vi.fn()}
      onStartOver={vi.fn()}
      {...props}
    />,
  );

  return onChange;
};

const field = (name: string) => screen.getByLabelText(name);

describe('EditPlantForm', () => {
  it('should show the fields every plant has', () => {
    // When
    renderForm();

    // Then
    expect(field('Name')).toHaveValue("Bulbasaur's fern");
    expect(screen.getByRole('group', { name: 'Water every' })).toBeInTheDocument();
  });

  it('should ask for no date', () => {
    // When
    renderForm();

    // Then
    expect(screen.queryByLabelText('Next watering')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Last watered')).not.toBeInTheDocument();
  });

  it('should pass on a change of a field', () => {
    // Given
    const onChange = renderForm();

    // When
    fireEvent.change(field('Name'), { target: { value: 'Oddish' } });

    // Then
    expect(onChange).toHaveBeenCalledWith('name', 'Oddish');
  });

  it('should show the errors next to their fields', () => {
    // When
    renderForm({ errors: { name: 'nameRequired' } });

    // Then
    expect(field('Name')).toHaveAccessibleDescription('Enter a name.');
  });

  it('should show its text in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderForm();

    // Then
    expect(field('Nazwa')).toBeInTheDocument();
  });
});
