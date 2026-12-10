import { withProviders } from '#platform/frontend/testing';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EntriesPage } from '../EntriesPage.tsx';

describe('EntriesPage', () => {
  it('should be a region named Entries', () => {
    // When
    render(withProviders(<EntriesPage />));

    // Then
    expect(screen.getByRole('region', { name: 'Entries' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Entries' })).toBeInTheDocument();
  });
});
