import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TooltipContentProps } from 'recharts';
import type { ChartAnswer, ChartUser } from '../../../../shared/api.ts';
import type { Period } from '../../../../shared/periods.ts';
import { seriesColour, trendColour } from '../../../components/series/seriesColours.ts';
import { useFormat } from '../../../features/format/index.ts';
import { useText } from '../../../locales/index.ts';
import { firstTimeOfEachLabel } from '../internal/axisTicks.ts';
import { chartRows, weighInsOn, weightsDrawnIn } from '../internal/chartRows.ts';
import type { ChartRow } from '../internal/chartRows.ts';
import { hasEntriesInPeriod, hasSingleEntryInPeriod } from '../internal/chartUsers.ts';
import { weightTicks } from '../internal/weightTicks.ts';
import { ChartTooltip } from './ChartTooltip.tsx';

export interface WeightChartProps {
  answer: ChartAnswer;
  withTrend: boolean;
}

const PERIODS_WITH_MONTH_TICKS: Period[] = ['1Y', 'All'];
const WEIGHT_LINE_WIDTH = 2;
const TREND_LINE_WIDTH = 1.5;
const TREND_DASHES = '6 4';
const SINGLE_POINT_RADIUS = 4;
const ACTIVE_POINT_RADIUS = 5;
const MIN_TICK_GAP = 16;
const CHART_MARGIN = { top: 8, right: 12, bottom: 0, left: 0 };
const AXIS_TICK = { fill: 'var(--color-dex-ink-muted)', fontSize: 12 };
const AXIS_LINE_COLOUR = 'var(--color-dex-line)';
const CURSOR = { stroke: 'var(--color-dex-field-border)' };
const ACTIVE_POINT_RING = 'var(--color-dex-paper)';

const hasTrendLine = ({ trend }: ChartUser): boolean => trend.length > 1;

const weightLine = (user: ChartUser) => {
  const stroke = seriesColour(user.colour);

  return (
    <Line
      key={`weight-${String(user.id)}`}
      dataKey={(row: ChartRow) => row.entries[user.id]?.weightKg}
      stroke={stroke}
      strokeWidth={WEIGHT_LINE_WIDTH}
      dot={hasSingleEntryInPeriod(user) && { r: SINGLE_POINT_RADIUS, fill: stroke }}
      activeDot={{
        r: ACTIVE_POINT_RADIUS,
        fill: stroke,
        stroke: ACTIVE_POINT_RING,
        strokeWidth: 2,
      }}
      connectNulls
      isAnimationActive={false}
    />
  );
};

const trendLine = ({ id, colour }: ChartUser) => (
  <Line
    key={`trend-${String(id)}`}
    dataKey={(row: ChartRow) => row.trends[id]}
    stroke={trendColour(colour)}
    strokeWidth={TREND_LINE_WIDTH}
    strokeDasharray={TREND_DASHES}
    dot={false}
    activeDot={false}
    connectNulls
    isAnimationActive={false}
  />
);

export const WeightChart = ({ answer: { period, users }, withTrend }: WeightChartProps) => {
  const text = useText('chart.weightChart');

  const {
    formatDayTick,
    formatMonthTick,
    formatNames,
    formatPeriod,
    formatWeightNumber,
    formatWholeWeightNumber,
  } = useFormat();

  const drawnUsers = users.filter(hasEntriesInPeriod);
  const rows = chartRows(drawnUsers, withTrend);

  const formatTimeTick = PERIODS_WITH_MONTH_TICKS.includes(period.key)
    ? formatMonthTick
    : formatDayTick;

  const timeTicks = firstTimeOfEachLabel(
    rows.map(({ time }) => time),
    formatTimeTick,
  );

  const kgTicks = weightTicks(weightsDrawnIn(rows));

  const formatKgTick = kgTicks.every(Number.isInteger)
    ? formatWholeWeightNumber
    : formatWeightNumber;

  const summary = text.summary({
    names: formatNames(drawnUsers.map(({ username }) => username)),
    dates: formatPeriod(period.from, period.to),
  });

  const renderTooltip = ({ label }: Pick<TooltipContentProps, 'label'>) => {
    const row = rows.find(({ time }) => time === label);
    return row !== undefined && <ChartTooltip date={row.date} weighIns={weighInsOn(row, users)} />;
  };

  return (
    <div className="h-60 lg:h-90">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} title={summary} margin={CHART_MARGIN}>
          <CartesianGrid stroke={AXIS_LINE_COLOUR} vertical={false} />
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={[Date.parse(period.from), Date.parse(period.to)]}
            ticks={timeTicks}
            tickFormatter={formatTimeTick}
            minTickGap={MIN_TICK_GAP}
            tick={AXIS_TICK}
            stroke={AXIS_LINE_COLOUR}
          />
          <YAxis
            domain={[Math.min(...kgTicks), Math.max(...kgTicks)]}
            ticks={kgTicks}
            tickFormatter={formatKgTick}
            tick={AXIS_TICK}
            stroke={AXIS_LINE_COLOUR}
            width="auto"
          />
          <Tooltip content={renderTooltip} cursor={CURSOR} isAnimationActive={false} />
          {drawnUsers.map(weightLine)}
          {withTrend && drawnUsers.filter(hasTrendLine).map(trendLine)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
