import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALEX_ON_CHART,
  CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import type { ChartAnswer } from '../../../../../shared/api.ts';
import { WeightChart } from '../WeightChart.tsx';

const CHART_WIDTH = 600;
const CHART_HEIGHT = 300;

class IdleResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

const motionQuery = () => ({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

const renderLikeABrowser = () => {
  vi.stubGlobal('ResizeObserver', IdleResizeObserver);
  vi.stubGlobal('matchMedia', motionQuery);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(CHART_WIDTH);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(CHART_HEIGHT);
};

const THREE_USERS: ChartAnswer = {
  ...CHART,
  users: [ALEX_ON_CHART, ROBIN_ON_CHART, SAM_WITHOUT_ENTRIES],
};

const chart = () =>
  screen.getByRole('application', {
    name: 'Weights of Alex and Robin, Sep 8 – Dec 8, 2026. The Entries tab lists every value.',
  });

const tickLabels = (container: HTMLElement) =>
  [...container.querySelectorAll('.recharts-cartesian-axis-tick-value')].map(
    (tick) => tick.textContent,
  );

const WEIGHT_LABELS = ['63.0', '78.0', '93.0', '108.0', '114.0'];

const lineStrokes = (container: HTMLElement) =>
  [...container.querySelectorAll('.recharts-line-curve')].map((line) =>
    line.getAttribute('stroke-width') === '3.5'
      ? `trend ${String(line.getAttribute('stroke'))}`
      : `weight ${String(line.getAttribute('stroke'))}`,
  );

describe('WeightChart', () => {
  beforeEach(renderLikeABrowser);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should sum up whose weights it shows and the dates of the period', () => {
    // When
    render(<WeightChart answer={THREE_USERS} withTrend />);

    // Then
    expect(chart()).toBeInTheDocument();
  });

  it('should draw the weights and the trend of each user with entries in their colour', () => {
    // When
    const { container } = render(<WeightChart answer={THREE_USERS} withTrend />);

    // Then
    expect(lineStrokes(container)).toEqual([
      'trend var(--color-dex-series-1)',
      'trend var(--color-dex-series-2)',
      'weight var(--color-dex-series-1)',
      'weight var(--color-dex-series-2)',
    ]);
  });

  it('should draw only the weights when the trend is off', () => {
    // When
    const { container } = render(<WeightChart answer={THREE_USERS} withTrend={false} />);

    // Then
    expect(lineStrokes(container)).toEqual([
      'weight var(--color-dex-series-1)',
      'weight var(--color-dex-series-2)',
    ]);
  });

  it("should show the next date's weights when the right arrow moves along the chart", async () => {
    // Given
    render(<WeightChart answer={THREE_USERS} withTrend />);

    // When
    act(() => {
      chart().focus();
    });

    fireEvent.keyDown(chart(), { key: 'ArrowRight' });

    // Then
    expect(await screen.findByText('Sat, Dec 5, 2026')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('Robin64.2 kg—Morning');
  });

  it('should label each entry date by day and the weights with one decimal', () => {
    // When
    const { container } = render(<WeightChart answer={THREE_USERS} withTrend />);

    // Then
    expect(tickLabels(container)).toEqual(['Dec 1', 'Dec 5', 'Dec 8', ...WEIGHT_LABELS]);
  });

  it('should label the time once per month over a year', () => {
    // Given
    const year: ChartAnswer = {
      ...THREE_USERS,
      period: { key: '1Y', from: '2025-12-08', to: '2026-12-08' },
    };

    // When
    const { container } = render(<WeightChart answer={year} withTrend />);

    // Then
    expect(tickLabels(container)).toEqual(['Dec 2026', ...WEIGHT_LABELS]);
  });
});
