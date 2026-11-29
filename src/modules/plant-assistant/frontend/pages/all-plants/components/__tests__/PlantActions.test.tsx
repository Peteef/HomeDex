import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { PlantActions } from '../PlantActions.tsx';
import type { PlantActionsProps } from '../PlantActions.tsx';

const renderActions = (props: Partial<PlantActionsProps> = {}) =>
  render(
    <PlantActions
      name="Bulbasaur's fern"
      onWater={vi.fn()}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
      {...props}
    />,
  );

describe('PlantActions', () => {
  it('should offer Watered first', () => {
    // When
    renderActions();

    // Then
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Watered',
      'Edit',
      'Delete',
    ]);
  });

  it('should name the plant in the Watered button', () => {
    // Given
    const onWater = vi.fn();
    renderActions({ onWater });

    // When
    fireEvent.click(screen.getByRole('button', { name: "Watered: Bulbasaur's fern" }));

    // Then
    expect(onWater).toHaveBeenCalledOnce();
  });

  it('should offer to edit the plant', () => {
    // Given
    const onEdit = vi.fn();
    renderActions({ onEdit });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

    // Then
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it('should offer to delete the plant', () => {
    // Given
    const onDelete = vi.fn();
    renderActions({ onDelete });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    // Then
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it('should show its text in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderActions();

    // Then
    expect(screen.getByRole('button', { name: "Podlane: Bulbasaur's fern" })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edytuj' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Usuń' })).toBeInTheDocument();
  });
});
