import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALEX_ON_CHART,
  CHART,
  NEWEST,
  OLDEST,
  ROBIN_ON_CHART,
  ROBIN_TWICE_ON_CHART,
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

const pointColours = (container: HTMLElement) =>
  [...container.querySelectorAll('.recharts-line-dots circle')].map((point) =>
    point.getAttribute('fill'),
  );

const activePointColours = (container: HTMLElement) =>
  [...container.querySelectorAll('.recharts-active-dot circle')].map((point) =>
    point.getAttribute('fill'),
  );

const chartWith = (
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

const TWO_USERS = [ALEX_ON_CHART, ROBIN_TWICE_ON_CHART];

const linesOf = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(selector)].map((line) => ({
    colour: line.getAttribute('stroke'),
    width: line.getAttribute('stroke-width'),
  }));

const solidLines = (container: HTMLElement) =>
  linesOf(container, '.recharts-line-curve:not([stroke-dasharray])');

const dashedLines = (container: HTMLElement) =>
  linesOf(container, '.recharts-line-curve[stroke-dasharray]');

describe('WeightChart', () => {
  beforeEach(renderLikeABrowser);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should sum up whose weights it shows and the dates of the period', () => {
    // When
    render(<WeightChart chart={THREE_USERS} withTrend />);

    // Then
    expect(chart()).toBeInTheDocument();
  });

  it('should leave no title text that a browser would show as a second hint', () => {
    // When
    const { container } = render(<WeightChart chart={THREE_USERS} withTrend />);

    // Then
    const titles = [...container.querySelectorAll('title')].map((title) => title.textContent);
    expect(titles.filter((text) => text !== '')).toEqual([]);
    expect(container.querySelectorAll('[title]')).toHaveLength(0);
  });

  it('should draw the lines at their full length at once', () => {
    // When
    const { container } = render(<WeightChart chart={chartWith(TWO_USERS)} withTrend />);

    // Then
    const dashes = [...container.querySelectorAll('.recharts-line-curve')].map((line) =>
      line.getAttribute('stroke-dasharray'),
    );

    expect(dashes).toEqual([null, null, '6 4', '6 4']);
  });

  it("should draw each user's weights as a solid line in their colour, without points", () => {
    // When
    const { container } = render(<WeightChart chart={chartWith(TWO_USERS)} withTrend />);

    // Then
    expect(solidLines(container)).toEqual([
      { colour: 'var(--color-dex-series-1)', width: '2' },
      { colour: 'var(--color-dex-series-2)', width: '2' },
    ]);

    expect(pointColours(container)).toEqual([]);
  });

  it("should draw each user's trend as a thinner dashed line in their colour mixed with the text colour", () => {
    // When
    const { container } = render(<WeightChart chart={chartWith(TWO_USERS)} withTrend />);

    // Then
    expect(dashedLines(container)).toEqual([
      {
        colour: 'color-mix(in srgb, var(--color-dex-series-1) 50%, var(--color-dex-ink))',
        width: '1.5',
      },
      {
        colour: 'color-mix(in srgb, var(--color-dex-series-2) 50%, var(--color-dex-ink))',
        width: '1.5',
      },
    ]);
  });

  it('should draw only the weights when the trend is off', () => {
    // When
    const { container } = render(<WeightChart chart={chartWith(TWO_USERS)} withTrend={false} />);

    // Then
    expect(solidLines(container)).toHaveLength(2);
    expect(dashedLines(container)).toEqual([]);
  });

  it('should draw a point and no trend for a user with a single entry', () => {
    // When
    const { container } = render(<WeightChart chart={THREE_USERS} withTrend />);

    // Then
    expect(pointColours(container)).toEqual(['var(--color-dex-series-2)']);

    expect(dashedLines(container).map(({ colour }) => colour)).toEqual([
      'color-mix(in srgb, var(--color-dex-series-1) 50%, var(--color-dex-ink))',
    ]);
  });

  it("should show the next date's weights and their points when the right arrow moves along the chart", async () => {
    // Given
    const { container } = render(<WeightChart chart={chartWith(TWO_USERS)} withTrend />);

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

  it('should label every third day up to the last one, also before the first entry', () => {
    // When
    const { container } = render(<WeightChart chart={THREE_USERS} withTrend />);

    // Then
    const labels = tickLabels(container, 'xAxis');
    expect(labels).toHaveLength(31);
    expect(labels.slice(0, 3)).toEqual(['Sep 9', 'Sep 12', 'Sep 15']);
    expect(labels.slice(-3)).toEqual(['Dec 2', 'Dec 5', 'Dec 8']);
  });

  it('should label the weights with round whole numbers', () => {
    // When
    const { container } = render(<WeightChart chart={THREE_USERS} withTrend />);

    // Then
    expect(tickLabels(container, 'yAxis')).toEqual(['60', '80', '100', '120']);
  });

  it('should label the first day of each month over a year', () => {
    // Given
    const year: ChartAnswer = {
      ...THREE_USERS,
      period: { key: '1Y', from: '2025-12-08', to: '2026-12-08' },
    };

    // When
    const { container } = render(<WeightChart chart={year} withTrend />);

    // Then
    expect(tickLabels(container, 'xAxis')).toEqual([
      'Jan 2026',
      'Feb 2026',
      'Mar 2026',
      'Apr 2026',
      'May 2026',
      'Jun 2026',
      'Jul 2026',
      'Aug 2026',
      'Sep 2026',
      'Oct 2026',
      'Nov 2026',
      'Dec 2026',
    ]);
  });

  it('should draw the only entry of the chart as one point', () => {
    // When
    const { container } = render(<WeightChart chart={chartWith([ONLY_NEWEST])} withTrend />);

    // Then
    expect(pointColours(container)).toEqual(['var(--color-dex-series-1)']);

    expect(tickLabels(container, 'yAxis')).toEqual([
      '111.0',
      '111.5',
      '112.0',
      '112.5',
      '113.0',
      '113.5',
    ]);
  });

  it.each([true, false])(
    'should keep the weight axis on a single entry when its trend differs and the trend switch is %s',
    (withTrend) => {
      // Given
      const trendOfEarlierWeights: ChartUser = {
        ...ONLY_NEWEST,
        trend: [{ date: NEWEST.date, weightKg: 114.8 }],
      };

      // When
      const { container } = render(
        <WeightChart chart={chartWith([trendOfEarlierWeights])} withTrend={withTrend} />,
      );

      // Then
      expect(tickLabels(container, 'yAxis')).toEqual([
        '111.0',
        '111.5',
        '112.0',
        '112.5',
        '113.0',
        '113.5',
      ]);
    },
  );

  it('should make room on the weight axis for a trend outside the weights', () => {
    // Given
    const trendAboveWeights: ChartUser = {
      ...ALEX_ON_CHART,
      trend: [
        { date: OLDEST.date, weightKg: 115.2 },
        { date: NEWEST.date, weightKg: 114.1 },
      ],
    };

    // When
    const { container } = render(<WeightChart chart={chartWith([trendAboveWeights])} withTrend />);

    // Then
    expect(tickLabels(container, 'yAxis')).toEqual(['112', '113', '114', '115', '116']);
  });

  it('should label weights that are all equal in half kilograms around them', () => {
    // Given
    const steady: ChartUser = {
      ...ALEX_ON_CHART,
      entries: [OLDEST, { ...NEWEST, weightKg: OLDEST.weightKg }],
    };

    // When
    const { container } = render(<WeightChart chart={chartWith([steady])} withTrend={false} />);

    // Then
    expect(tickLabels(container, 'yAxis')).toEqual([
      '111.5',
      '112.0',
      '112.5',
      '113.0',
      '113.5',
      '114.0',
    ]);
  });

  it('should sum up a period of a single day with one date', () => {
    // Given
    const onlyToday = chartWith([ONLY_NEWEST], { key: 'All', from: NEWEST.date, to: NEWEST.date });

    // When
    const { container } = render(<WeightChart chart={onlyToday} withTrend />);

    // Then
    expect(
      screen.getByRole('application', {
        name: 'Weights of Alex, Dec 8, 2026. The Entries tab lists every value.',
      }),
    ).toBeInTheDocument();

    expect(pointColours(container)).toEqual(['var(--color-dex-series-1)']);
    expect(tickLabels(container, 'xAxis')).toEqual(['Dec 8']);
  });
});
