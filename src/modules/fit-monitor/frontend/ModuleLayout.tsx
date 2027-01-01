import { ModulePage, ModuleTabs } from '#platform/frontend';
import type { ModuleTab } from '#platform/frontend';
import { applyIfNotNull } from '#platform/shared';
import { ChartLine, List } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Outlet } from 'react-router';
import type { StatusAnswer } from '../shared/api.ts';
import { AddWeightDialog } from './components/add-weight-dialog/AddWeightDialog.tsx';
import { ReminderNote } from './components/reminder-note/ReminderNote.tsx';
import { useAddWeightForm } from './features/add-weight/index.ts';
import type { AddWeightContext } from './features/add-weight/index.ts';
import { useFormat } from './features/format/index.ts';
import { useStatus } from './features/status/index.ts';
import { useText } from './locales/index.ts';
import { VIEW_PATHS, VIEWS } from './views.ts';
import type { View } from './views.ts';

const VIEW_ICONS: Record<View, LucideIcon> = {
  chart: ChartLine,
  entries: List,
};

const daysToRemindOf = (status: StatusAnswer | undefined): number | null =>
  status?.reminderDue ? status.daysSinceLastEntry : null;

export const ModuleLayout = () => {
  const text = useText('layout');
  const addWeight = useAddWeightForm();
  const { formatWeight } = useFormat();
  const openAddWeight = addWeight.open;
  const status = useStatus();
  const daysToRemind = daysToRemindOf(status.data);

  const context = useMemo((): AddWeightContext => ({ openAddWeight }), [openAddWeight]);

  const tabs = VIEWS.map((view): ModuleTab => ({
    to: VIEW_PATHS[view],
    label: text.tabs[view],
    icon: VIEW_ICONS[view],
  }));

  const replacedWeight = applyIfNotNull(addWeight.replacedWeightKg, formatWeight);

  return (
    <ModulePage title={text.title} wide>
      <ModuleTabs label={text.tabs.label} tabs={tabs} />
      {daysToRemind !== null && (
        <ReminderNote daysSinceLastEntry={daysToRemind} onAddWeight={openAddWeight} />
      )}
      <Outlet context={context} />
      <AddWeightDialog
        open={addWeight.isOpen}
        values={addWeight.values}
        errors={addWeight.errors}
        dateLimits={addWeight.dateLimits}
        dateCheck={addWeight.dateCheck}
        replacedWeight={replacedWeight}
        saving={addWeight.saving}
        onChange={addWeight.change}
        onRetryDateCheck={addWeight.retryDateCheck}
        onSave={addWeight.save}
        onClose={addWeight.close}
      />
    </ModulePage>
  );
};
