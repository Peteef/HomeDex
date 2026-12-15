import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatRow } from '../StatRow.tsx';

describe('StatRow', () => {
  it('should pair the label as a term with the value as its description', () => {
    // When
    render(
      <dl>
        <StatRow label="Lowest">64.2 kg</StatRow>
      </dl>,
    );

    // Then
    expect(screen.getByRole('term')).toHaveTextContent('Lowest');
    expect(screen.getByRole('definition')).toHaveTextContent('64.2 kg');
  });
});
