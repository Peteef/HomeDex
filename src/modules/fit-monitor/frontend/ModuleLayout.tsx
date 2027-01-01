import { AssetImage, moduleArtUrl, ModulePage, ModuleTabs } from '#platform/frontend';
import type { ModuleTab } from '#platform/frontend';
import { applyIfNotNull } from '#platform/shared';
import { ChartLine, List } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Outlet } from 'react-router';
import manifest from '../manifest.ts';
import type { StatusAnswer } from '../shared/api.ts';
import { AddWeightDialog } from './components/add-weight-dialog/AddWeightDialog.tsx';
import { ReminderNote } from './components/reminder-note/ReminderNote.tsx';
import { useAddWeightForm } from './features/add-weight/index.ts';
import type { AddWeightContext } from './features/add-weight/index.ts';
import { PLACE_FILES } from './features/art/index.ts';
import { useFormat } from './features/format/index.ts';
import { useStatus } from './features/status/index.ts';
import { useText } from './locales/index.ts';
import { VIEW_PATHS, VIEWS } from './views.ts';
import type { View } from './views.ts';

const VIEW_ICONS: Record<View, LucideIcon> = {
  chart: ChartLine,
  entries: List,
};

const TITLE_ART = moduleArtUrl(manifest.id, PLACE_FILES.title);
const REMINDER_ART = moduleArtUrl(manifest.id, PLACE_FILES.reminder);

// ModulePage lays its children out in a flex column, so self-end without offsets is the panel's top
// right corner. The margins follow the heights of its title row and the tabs.
const TOP_RIGHT_WITHOUT_TAKING_SPACE = 'pointer-events-none absolute self-end';
const BESIDE_THE_TITLE_ON_PHONES = '-mt-1.5 size-14';
const STANDING_ON_THE_TAB_LINE_ON_DESKTOP = 'lg:mt-6 lg:size-20';
const TITLE_ART_CLASSES = `${TOP_RIGHT_WITHOUT_TAKING_SPACE} ${BESIDE_THE_TITLE_ON_PHONES} ${STANDING_ON_THE_TAB_LINE_ON_DESKTOP} object-contain object-bottom`;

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
      <AssetImage src={TITLE_ART} className={TITLE_ART_CLASSES} />
      <ModuleTabs label={text.tabs.label} tabs={tabs} />
      {daysToRemind !== null && (
        <ReminderNote
          daysSinceLastEntry={daysToRemind}
          artSrc={REMINDER_ART}
          onAddWeight={openAddWeight}
        />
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
