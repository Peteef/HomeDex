import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALEX_ON_CHART,
  CHART,
  NEWEST,
  OLDEST,
  ROBIN_ENTRY,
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

const pointColours = (container: HTMLElement) =>
  [...container.querySelectorAll('.recharts-line-dots circle')].map((point) =>
    point.getAttribute('fill'),
  );

const activePointColours = (container: HTMLElement) =>
  [...container.querySelectorAll('.recharts-active-dot circle')].map((point) =>
    point.getAttribute('fill'),
  );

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

const ROBIN_TWICE: ChartUser = {
  ...ROBIN_ON_CHART,
  entries: [{ ...ROBIN_ENTRY, date: OLDEST.date }, ROBIN_ENTRY],
  trend: [
    { date: OLDEST.date, weightKg: 64.2 },
    { date: ROBIN_ENTRY.date, weightKg: 64.2 },
  ],
};

const strokesOf = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(selector)].map((line) => line.getAttribute('stroke'));

const solidLines = (container: HTMLElement) =>
  strokesOf(container, '.recharts-line-curve:not([stroke-dasharray])');

const dashedLines = (container: HTMLElement) =>
  strokesOf(container, '.recharts-line-curve[stroke-dasharray]');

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

  it("should draw each user's weights as a solid line in their colour, without points", () => {
    // When
    const { container } = render(
      <WeightChart answer={answerWith([ALEX_ON_CHART, ROBIN_TWICE])} withTrend />,
    );

    // Then
    expect(solidLines(container)).toEqual([
      'var(--color-dex-series-1)',
      'var(--color-dex-series-2)',
    ]);

    expect(pointColours(container)).toEqual([]);
  });

  it("should draw each user's trend as a dashed line in a deeper shade of their colour", () => {
    // When
    const { container } = render(
      <WeightChart answer={answerWith([ALEX_ON_CHART, ROBIN_TWICE])} withTrend />,
    );

    // Then
    expect(dashedLines(container)).toEqual([
      'color-mix(in srgb, var(--color-dex-series-1) 50%, var(--color-dex-ink))',
      'color-mix(in srgb, var(--color-dex-series-2) 50%, var(--color-dex-ink))',
    ]);
  });

  it('should draw only the weights when the trend is off', () => {
    // When
    const { container } = render(
      <WeightChart answer={answerWith([ALEX_ON_CHART, ROBIN_TWICE])} withTrend={false} />,
    );

    // Then
    expect(solidLines(container)).toHaveLength(2);
    expect(dashedLines(container)).toEqual([]);
  });

  it('should draw a point and no trend for a user with a single entry', () => {
    // When
    const { container } = render(<WeightChart answer={THREE_USERS} withTrend />);

    // Then
    expect(pointColours(container)).toEqual(['var(--color-dex-series-2)']);

    expect(dashedLines(container)).toEqual([
      'color-mix(in srgb, var(--color-dex-series-1) 50%, var(--color-dex-ink))',
    ]);
  });

  it("should show the next date's weights and point when the right arrow moves along the chart", async () => {
    // Given
    const { container } = render(<WeightChart answer={THREE_USERS} withTrend />);

    // When
    act(() => {
      chart().focus();
    });

    fireEvent.keyDown(chart(), { key: 'ArrowRight' });

    // Then
    expect(await screen.findByText('Sat, Dec 5, 2026')).toBeInTheDocument();
    expect(screen.getByRole('listitem')).toHaveTextContent('Robin64.2 kg—Morning');
    expect(activePointColours(container)).toEqual(['var(--color-dex-series-2)']);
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

  it('should draw the only entry of the chart as one point', () => {
    // When
    const { container } = render(<WeightChart answer={answerWith([ONLY_NEWEST])} withTrend />);

    // Then
    expect(pointColours(container)).toEqual(['var(--color-dex-series-1)']);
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
    expect(lowestAndHighestWeightLabels(container)).toEqual(['111.0', '114.0']);
  });

  it('should sum up a period of a single day with one date', () => {
    // Given
    const onlyToday = answerWith([ONLY_NEWEST], { key: 'All', from: NEWEST.date, to: NEWEST.date });

    // When
    const { container } = render(<WeightChart answer={onlyToday} withTrend />);

    // Then
    expect(
      screen.getByRole('application', {
        name: 'Weights of Alex, Dec 8, 2026. The Entries tab lists every value.',
      }),
    ).toBeInTheDocument();

    expect(pointColours(container)).toEqual(['var(--color-dex-series-1)']);
    expect(tickLabels(container, 'xAxis')).toEqual(['Dec 2026']);
  });
});
