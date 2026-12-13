import { Button, LoadFailed, LoadingStatus } from '#platform/frontend';
import { valueIf } from '#platform/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { ChartAnswer } from '../../../shared/api.ts';
import { DEFAULT_PERIOD } from '../../../shared/periods.ts';
import type { Period } from '../../../shared/periods.ts';
import { DexScreen } from '../../components/dex-screen/DexScreen.tsx';
import { NoWeightsYet } from '../../components/no-weights-yet/NoWeightsYet.tsx';
import { Section } from '../../components/section/Section.tsx';
import { useOpenAddWeight } from '../../features/add-weight/index.ts';
import { useChart } from '../../features/chart/index.ts';
import { useText } from '../../locales/index.ts';
import { ChartLegend } from './components/ChartLegend.tsx';
import { EmptyPeriod } from './components/EmptyPeriod.tsx';
import { PeriodButtons } from './components/PeriodButtons.tsx';
import { TrendSwitch } from './components/TrendSwitch.tsx';
import { WeightChart } from './components/WeightChart.tsx';
import { hasAnyEntry, hasEntriesInPeriod } from './internal/chartUsers.ts';

const LOADING_NEXT_PERIOD_CLASSES = 'opacity-50';

export const ChartPage = () => {
  const text = useText('chart');
  const actions = useText('common.actions');
  const openAddWeight = useOpenAddWeight();
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [withTrend, setWithTrend] = useState(true);
  const chart = useChart(period);

  const retry = (): void => {
    void chart.refetch();
  };

  const renderAnswer = (answer: ChartAnswer) => {
    if (!answer.users.some(hasAnyEntry)) {
      return <NoWeightsYet onAddWeight={openAddWeight} />;
    }

    if (!answer.users.some(hasEntriesInPeriod)) {
      return <EmptyPeriod />;
    }

    return (
      <>
        <WeightChart answer={answer} withTrend={withTrend} />
        <ChartLegend users={answer.users} />
      </>
    );
  };

  const renderScreen = () => {
    if (chart.data !== undefined) {
      return (
        <div
          aria-busy={chart.isPlaceholderData}
          className={valueIf(chart.isPlaceholderData, LOADING_NEXT_PERIOD_CLASSES)}
        >
          {renderAnswer(chart.data)}
        </div>
      );
    }

    if (chart.isError) {
      return <LoadFailed message={text.loadFailed} onRetry={retry} />;
    }

    return <LoadingStatus />;
  };

  const controls = (
    <div className="contents lg:flex lg:items-center lg:gap-2">
      <div className="order-last flex basis-full lg:order-none lg:basis-auto">
        <PeriodButtons period={period} onChoose={setPeriod} />
      </div>
      <TrendSwitch on={withTrend} onToggle={setWithTrend} />
    </div>
  );

  return (
    <Section heading={text.title}>
      <Button className="self-start" onClick={openAddWeight}>
        <Plus size={18} aria-hidden />
        {actions.addWeight}
      </Button>
      <DexScreen controls={controls}>{renderScreen()}</DexScreen>
    </Section>
  );
};
