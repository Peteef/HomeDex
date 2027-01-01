import { Button, LoadFailed, LoadingStatus, moduleArtUrl, partnerArtUrl } from '#platform/frontend';
import { applyIfNotNull, valueIf } from '#platform/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import manifest from '../../../manifest.ts';
import type { ChartAnswer, ShownUser } from '../../../shared/api.ts';
import { DEFAULT_PERIOD } from '../../../shared/periods.ts';
import type { Period } from '../../../shared/periods.ts';
import { NoWeightsYet } from '../../components/no-weights-yet/NoWeightsYet.tsx';
import { Section } from '../../components/section/Section.tsx';
import { useOpenAddWeight } from '../../features/add-weight/index.ts';
import { PLACE_FILES } from '../../features/art/index.ts';
import { useChart } from '../../features/chart/index.ts';
import { useText } from '../../locales/index.ts';
import { ChartLegend } from './components/ChartLegend.tsx';
import { EmptyPeriod } from './components/EmptyPeriod.tsx';
import { EntryCards } from './components/EntryCards.tsx';
import { PartnerMark } from './components/PartnerMark.tsx';
import { PeriodButtons } from './components/PeriodButtons.tsx';
import { TrendSwitch } from './components/TrendSwitch.tsx';
import { WeightChart } from './components/WeightChart.tsx';
import { hasAnyEntry, hasEntriesInPeriod } from './internal/chartUsers.ts';

const EMPTY_ART = moduleArtUrl(manifest.id, PLACE_FILES.empty);
const LOADING_NEXT_PERIOD_CLASSES = 'opacity-50';

const partnerArtOf = ({ partnerSlot }: ShownUser): string | null =>
  applyIfNotNull(partnerSlot, partnerArtUrl);

const partnerOf = (user: ShownUser) => (
  <PartnerMark username={user.username} colour={user.colour} src={partnerArtOf(user)} />
);

export const ChartPage = () => {
  const text = useText('chart');
  const actions = useText('common.actions');
  const openAddWeight = useOpenAddWeight();
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [withTrend, setWithTrend] = useState(true);
  const chartQuery = useChart(period);

  const retry = (): void => {
    void chartQuery.refetch();
  };

  const renderChartOrEmptyState = (chart: ChartAnswer) => {
    if (!chart.users.some(hasAnyEntry)) {
      return <NoWeightsYet artSrc={EMPTY_ART} onAddWeight={openAddWeight} />;
    }

    return (
      <div className="flex flex-col gap-4">
        {renderChartOrEmptyPeriod(chart)}
        <EntryCards users={chart.users} period={chart.period.key} partnerOf={partnerOf} />
      </div>
    );
  };

  const renderChartOrEmptyPeriod = (chart: ChartAnswer) => {
    if (!chart.users.some(hasEntriesInPeriod)) {
      return <EmptyPeriod artSrc={EMPTY_ART} />;
    }

    return (
      <div>
        <WeightChart chart={chart} withTrend={withTrend} />
        <ChartLegend users={chart.users} partnerArtOf={partnerArtOf} />
      </div>
    );
  };

  const renderChartQueryState = () => {
    if (chartQuery.data !== undefined) {
      return (
        <div
          aria-busy={chartQuery.isPlaceholderData}
          className={valueIf(chartQuery.isPlaceholderData, LOADING_NEXT_PERIOD_CLASSES)}
        >
          {renderChartOrEmptyState(chartQuery.data)}
        </div>
      );
    }

    if (chartQuery.isError) {
      return <LoadFailed message={text.loadFailed} onRetry={retry} />;
    }

    return <LoadingStatus />;
  };

  return (
    <Section heading={text.title}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="basis-full lg:basis-auto">
          <PeriodButtons period={period} onChoose={setPeriod} />
        </div>
        <TrendSwitch on={withTrend} onToggle={setWithTrend} />
        <Button className="ml-auto" onClick={openAddWeight}>
          <Plus size={18} aria-hidden />
          {actions.addWeight}
        </Button>
      </div>
      {renderChartQueryState()}
    </Section>
  );
};
