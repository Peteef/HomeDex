import { Button, Dialog } from '#platform/frontend';
import { useState } from 'react';
import { PARTNER_SLOT_COUNT } from '../../../../shared/limits.ts';
import { useText } from '../../../locales/index.ts';
import { NoPartnerArt } from './NoPartnerArt.tsx';
import { PartnerChoice } from './PartnerChoice.tsx';

export interface PartnerPickerProps {
  current: number | null;
  artOf: (slot: number) => string;
  saving: boolean;
  saveFailed: boolean;
  onChoose: (slot: number | null) => void;
  onClose: () => void;
}

const SLOTS = Array.from({ length: PARTNER_SLOT_COUNT }, (_, index) => index + 1);

export const PartnerPicker = ({
  current,
  artOf,
  saving,
  saveFailed,
  onChoose,
  onClose,
}: PartnerPickerProps) => {
  const text = useText('chart.partnerPicker');
  const actions = useText('common.actions');
  const [missingSlots, setMissingSlots] = useState<readonly number[]>([]);
  const shownSlots = SLOTS.filter((slot) => !missingSlots.includes(slot));

  const markMissing = (slot: number) => {
    setMissingSlots((missing) => [...missing, slot]);
  };

  const renderChoices = () => {
    if (shownSlots.length === 0) {
      return <NoPartnerArt />;
    }

    return (
      <div role="group" aria-label={text.label} className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {shownSlots.map((slot) => (
          <PartnerChoice
            key={slot}
            slot={slot}
            src={artOf(slot)}
            chosen={slot === current}
            disabled={saving}
            onChoose={onChoose}
            onMissing={markMissing}
          />
        ))}
      </div>
    );
  };

  return (
    <Dialog open title={actions.choosePartner} onClose={onClose}>
      {renderChoices()}
      <Button
        variant="secondary"
        aria-pressed={current === null}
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
