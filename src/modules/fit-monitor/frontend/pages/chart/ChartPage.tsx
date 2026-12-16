import { Button, LoadFailed, LoadingStatus, moduleArtUrl } from '#platform/frontend';
import { applyIfNotNull, valueIf } from '#platform/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { ChartAnswer, ChartUser } from '../../../shared/api.ts';
import { DEFAULT_PERIOD } from '../../../shared/periods.ts';
import type { Period } from '../../../shared/periods.ts';
import manifest from '../../../manifest.ts';
import { NoWeightsYet } from '../../components/no-weights-yet/NoWeightsYet.tsx';
import { Section } from '../../components/section/Section.tsx';
import { useOpenAddWeight } from '../../features/add-weight/index.ts';
import { partnerFile } from '../../features/art/index.ts';
import { useChart } from '../../features/chart/index.ts';
import { useText } from '../../locales/index.ts';
import { ChartLegend } from './components/ChartLegend.tsx';
import { EmptyPeriod } from './components/EmptyPeriod.tsx';
import { EntryCards } from './components/EntryCards.tsx';
import { PartnerButton } from './components/PartnerButton.tsx';
import { PartnerMark } from './components/PartnerMark.tsx';
import { PartnerPicker } from './components/PartnerPicker.tsx';
import { PeriodButtons } from './components/PeriodButtons.tsx';
import { TrendSwitch } from './components/TrendSwitch.tsx';
import { WeightChart } from './components/WeightChart.tsx';
import { hasAnyEntry, hasEntriesInPeriod } from './internal/chartUsers.ts';
import { usePartnerPicker } from './internal/usePartnerPicker.ts';

const LOADING_NEXT_PERIOD_CLASSES = 'opacity-50';

const partnerArt = (slot: number): string => moduleArtUrl(manifest.id, partnerFile(slot));

const partnerArtOf = ({ partnerSlot }: ChartUser): string | null =>
  applyIfNotNull(partnerSlot, partnerArt);

const yourPartnerSlot = (chart: ChartAnswer): number | null =>
  chart.users.find(({ isYou }) => isYou)?.partnerSlot ?? null;

export const ChartPage = () => {
  const text = useText('chart');
  const actions = useText('common.actions');
  const openAddWeight = useOpenAddWeight();
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [withTrend, setWithTrend] = useState(true);
  const chartQuery = useChart(period);
  const partnerPicker = usePartnerPicker();

  const retry = (): void => {
    void chartQuery.refetch();
  };

  const partnerOf = (user: ChartUser) => {
    if (user.isYou) {
      return (
        <PartnerButton
          username={user.username}
          colour={user.colour}
          src={partnerArtOf(user)}
          onPress={partnerPicker.open}
        />
      );
    }

    return <PartnerMark username={user.username} colour={user.colour} src={partnerArtOf(user)} />;
  };

  const renderChartOrEmptyState = (chart: ChartAnswer) => {
    if (!chart.users.some(hasAnyEntry)) {
      return <NoWeightsYet onAddWeight={openAddWeight} />;
    }

    return (
      <div className="flex flex-col gap-4">
        {renderChartOrEmptyPeriod(chart)}
        <EntryCards users={chart.users} period={chart.period.key} partnerOf={partnerOf} />
        {partnerPicker.isOpen && (
          <PartnerPicker
            current={yourPartnerSlot(chart)}
            artOf={partnerArt}
            saving={partnerPicker.saving}
            saveFailed={partnerPicker.saveFailed}
            onChoose={partnerPicker.choose}
            onClose={partnerPicker.close}
          />
        )}
      </div>
    );
  };

  const renderChartOrEmptyPeriod = (chart: ChartAnswer) => {
    if (!chart.users.some(hasEntriesInPeriod)) {
      return <EmptyPeriod />;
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
