import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import type { DetailedPlant } from '../PlantDetails.tsx';
import { PlantDetails } from '../PlantDetails.tsx';

const FERN: DetailedPlant = {
  description: 'Likes shade.\nMist on hot days.',
  tags: ['Living room', 'Shade'],
  lastWateredOn: '2026-11-16',
  nextWateringOn: '2026-11-23',
  daysUntil: 3,
  urgency: 'later',
  summerIntervalDays: 7,
  winterIntervalDays: 21,
  currentSeason: 'winter',
};

const renderDetails = (plant: DetailedPlant) => {
  render(<PlantDetails plant={plant} photoUrl={null} renderTag={(tag) => <span>{tag}</span>} />);
};

const valueOf = (term: string) => screen.getByText(term).nextElementSibling?.textContent;

describe('PlantDetails', () => {
  it('should show the description with its line breaks', () => {
    // When
    renderDetails(FERN);

    // Then
    const description = screen.getByText(/Likes shade/);
    expect(description.textContent).toBe('Likes shade.\nMist on hot days.');
    expect(description).toHaveClass('whitespace-pre-line');
  });

  it('should show the tags', () => {
    // When
    renderDetails(FERN);

    // Then
    expect(screen.getByText('Living room')).toBeInTheDocument();
    expect(screen.getByText('Shade')).toBeInTheDocument();
  });

  it('should mark the current season for screen readers', () => {
    // When
    renderDetails(FERN);

    // Then
    expect(screen.getByText('current season')).toHaveClass('sr-only');
    expect(valueOf('Winter')).toBe('Every 21 dayscurrent season');
    expect(valueOf('Summer')).toBe('Every 7 days');
  });

  it('should show winter in blue with a snowflake when it is the current season', () => {
    // When
    renderDetails(FERN);

    // Then
    const winter = screen.getByText('Winter');
    expect(winter.parentElement).toHaveClass('bg-dex-blue-soft');
    expect(winter).toHaveClass('text-dex-blue-text');
    expect(winter.nextElementSibling).toHaveClass('text-dex-blue-text');
    expect(winter.querySelector('svg.lucide-snowflake')).toBeInTheDocument();
    expect(screen.getByText('Summer').parentElement).not.toHaveClass('bg-dex-amber-soft');
    expect(screen.getByText('Summer').querySelector('svg')).not.toBeInTheDocument();
  });

  it('should show summer in amber with a sun when it is the current season', () => {
    // When
    renderDetails({ ...FERN, currentSeason: 'summer' });

    // Then
    const summer = screen.getByText('Summer');
    expect(summer.parentElement).toHaveClass('bg-dex-amber-soft');
    expect(summer).toHaveClass('text-dex-amber-text');
    expect(summer.nextElementSibling).toHaveClass('text-dex-amber-text');
    expect(summer.querySelector('svg.lucide-sun')).toBeInTheDocument();
    expect(screen.getByText('Winter').parentElement).not.toHaveClass('bg-dex-blue-soft');
    expect(screen.getByText('Winter').querySelector('svg')).not.toBeInTheDocument();
  });

  it('should mute the other season', () => {
    // When
    renderDetails(FERN);

    // Then
    expect(screen.getByText('Summer')).toHaveClass('text-dex-ink-muted');
    expect(screen.getByText('Summer').nextElementSibling).toHaveClass('text-dex-ink-muted');
  });

  it('should say every day for an interval of one day', () => {
    // When
    renderDetails({ ...FERN, summerIntervalDays: 1, currentSeason: 'summer' });

    // Then
    expect(valueOf('Summer')).toBe('Every daycurrent season');
  });

  it('should show the last and the next watering with its urgency', () => {
    // When
    renderDetails(FERN);

    // Then
    expect(valueOf('Last watered')).toBe('Mon, Nov 16');
    expect(valueOf('Next watering')).toBe('Mon, Nov 23In 3 days');
  });

  it('should leave out the description and tags when the plant has none', () => {
    // When
    renderDetails({ ...FERN, description: null, tags: [] });

    // Then
    expect(screen.queryByText(/Likes shade/)).not.toBeInTheDocument();
    expect(screen.queryByText('Shade')).not.toBeInTheDocument();
  });

  it('should show its text and dates in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderDetails(FERN);

    // Then
    expect(valueOf('Lato')).toBe('Co 7 dni');
    expect(valueOf('Zima')).toBe('Co 21 dniobecna pora roku');
    expect(valueOf('Ostatnie podlewanie')).toBe('pon., 16 lis');
    expect(valueOf('Następne podlewanie')).toBe('pon., 23 lisZa 3 dni');
  });

  it('should render each tag the way it is given', () => {
    // When
    render(
      <PlantDetails
        plant={FERN}
        photoUrl={null}
        renderTag={(tag) => <button type="button">{`Pick ${tag}`}</button>}
      />,
    );

    // Then
    expect(screen.getByRole('button', { name: 'Pick Living room' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pick Shade' })).toBeInTheDocument();
  });

  it('should offer no actions of its own', () => {
    // When
    renderDetails(FERN);

    // Then
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should show the photo large', () => {
    // When
    const { container } = render(
      <PlantDetails plant={FERN} photoUrl="/fern.jpg" renderTag={(tag) => <span>{tag}</span>} />,
    );

    // Then
    expect(container.querySelector('img')).toHaveAttribute('src', '/fern.jpg');
  });
});
