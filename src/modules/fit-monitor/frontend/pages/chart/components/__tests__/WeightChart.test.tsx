import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALEX_ON_CHART,
  CHART,
  NEWEST,
  OLDEST,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import type { ChartAnswer, ChartUser } from '../../../../../shared/api.ts';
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

const tickLabels = (container: HTMLElement, axis: 'xAxis' | 'yAxis') =>
  [
    ...container.querySelectorAll(
      `.recharts-${axis}-tick-labels .recharts-cartesian-axis-tick-value`,
    ),
  ].map((tick) => tick.textContent);

const lowestAndHighestWeightLabels = (container: HTMLElement) => {
  const labels = tickLabels(container, 'yAxis');
  return [labels.at(0), labels.at(-1)];
};

const ONE_DECIMAL = /^\d+\.\d$/;

const dots = (container: HTMLElement) => container.querySelectorAll('.recharts-line-dots circle');

const answerWith = (
  users: ChartUser[],
  period: ChartAnswer['period'] = CHART.period,
): ChartAnswer => ({
  ...CHART,
  period,
  users,
});

const ONLY_NEWEST: ChartUser = {
  ...ALEX_ON_CHART,
  entries: [NEWEST],
  trend: [{ date: NEWEST.date, weightKg: NEWEST.weightKg }],
};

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
    expect(tickLabels(container, 'xAxis')).toEqual(['Dec 1', 'Dec 5', 'Dec 8']);
    expect(lowestAndHighestWeightLabels(container)).toEqual(['63.0', '114.0']);

    expect(tickLabels(container, 'yAxis').every((label) => ONE_DECIMAL.test(label))).toBe(true);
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
    expect(tickLabels(container, 'xAxis')).toEqual(['Dec 2026']);
  });

  it('should draw a single entry as one dot', () => {
    // When
    const { container } = render(
      <WeightChart answer={answerWith([ONLY_NEWEST])} withTrend={false} />,
    );

    // Then
    expect(dots(container)).toHaveLength(1);
    expect(tickLabels(container, 'xAxis')).toEqual(['Dec 8']);
    expect(lowestAndHighestWeightLabels(container)).toEqual(['111.0', '114.0']);
  });

  it('should keep a margin around weights that are all equal', () => {
    // Given
    const steady: ChartUser = {
      ...ALEX_ON_CHART,
      entries: [OLDEST, { ...NEWEST, weightKg: OLDEST.weightKg }],
    };

    // When
    const { container } = render(<WeightChart answer={answerWith([steady])} withTrend={false} />);

    // Then
    expect(dots(container)).toHaveLength(2);
    expect(lowestAndHighestWeightLabels(container)).toEqual(['111.0', '114.0']);
  });

  it('should sum up a period of a single day with one date', () => {
    // Given
    const onlyToday = answerWith([ONLY_NEWEST], { key: 'All', from: NEWEST.date, to: NEWEST.date });

    // When
    const { container } = render(<WeightChart answer={onlyToday} withTrend={false} />);

    // Then
    expect(
      screen.getByRole('application', {
        name: 'Weights of Alex, Dec 8, 2026. The Entries tab lists every value.',
      }),
    ).toBeInTheDocument();

    expect(dots(container)).toHaveLength(1);
    expect(tickLabels(container, 'xAxis')).toEqual(['Dec 2026']);
  });
});
