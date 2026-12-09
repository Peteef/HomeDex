import { withProviders } from '#platform/frontend/testing';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartPage } from '../ChartPage.tsx';

describe('ChartPage', () => {
  it('should be a region named Chart', () => {
    // When
    render(withProviders(<ChartPage />));

    // Then
    expect(screen.getByRole('region', { name: 'Chart' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Chart' })).toBeInTheDocument();
  });
});
