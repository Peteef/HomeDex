import { Button } from '../../../components/button/Button.tsx';
import { Dialog } from '../../../components/dialog/Dialog.tsx';
import { LoadFailed } from '../../../components/load-failed/LoadFailed.tsx';
import { LoadingStatus } from '../../../components/loading-status/LoadingStatus.tsx';
import { useText } from '../../../lib/i18n/index.ts';
import { NoPartnerArt } from './NoPartnerArt.tsx';
import { PartnerChoice } from './PartnerChoice.tsx';

export interface PartnerPickerProps {
  open: boolean;
  slots: readonly number[] | undefined;
  slotsFailed: boolean;
  current: number | null;
  artOf: (slot: number) => string;
  saving: boolean;
  saveFailed: boolean;
  onRetrySlots: () => void;
  onChoose: (slot: number | null) => void;
  onClose: () => void;
}

export const PartnerPicker = ({
  open,
  slots,
  slotsFailed,
  current,
  artOf,
  saving,
  saveFailed,
  onRetrySlots,
  onChoose,
  onClose,
}: PartnerPickerProps) => {
  const text = useText('home.partnerPicker');
  const actions = useText('common.actions');
  const currentHasNoArt = slots !== undefined && current !== null && !slots.includes(current);
  const noPartnerChosen = current === null || currentHasNoArt;

  const renderChoices = () => {
    if (slotsFailed) {
      return <LoadFailed message={text.loadFailed} onRetry={onRetrySlots} />;
    }

    if (slots === undefined) {
      return <LoadingStatus />;
    }

    if (slots.length === 0) {
      return <NoPartnerArt />;
    }

    return (
      <div role="group" aria-label={text.label} className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {slots.map((slot) => (
          <PartnerChoice
            key={slot}
            slot={slot}
            art={artOf(slot)}
            chosen={slot === current}
            disabled={saving}
            onChoose={onChoose}
          />
        ))}
      </div>
    );
  };

  return (
    <Dialog open={open} title={actions.choosePartner} onClose={onClose}>
      {renderChoices()}
      <Button
        variant="secondary"
        aria-pressed={noPartnerChosen}
        disabled={saving}
        onClick={() => {
          onChoose(null);
        }}
      >
        {text.noPartner}
      </Button>
      {saveFailed && (
        <p role="alert" className="text-dex-red-text text-sm font-semibold">
          {text.saveFailed}
        </p>
      )}
    </Dialog>
  );
};
