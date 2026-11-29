import { Button, TextInput } from '#platform/frontend';
import { includeIf } from '#platform/shared';
import { useState } from 'react';
import type { ChangeEvent, SubmitEvent } from 'react';
import { useText } from '../../../locales/index.ts';
import {
  MAX_POSTPONE_DAYS,
  isPostponeDays,
  MIN_POSTPONE_DAYS,
  QUICK_POSTPONE_DAYS,
} from '../internal/postponeDays.ts';
import { QuickPostponeOption } from './QuickPostponeOption.tsx';

export interface PostponeChoiceProps {
  postponing: boolean;
  failed: boolean;
  onPostpone: (days: number) => void;
}

export const PostponeChoice = ({ postponing, failed, onPostpone }: PostponeChoiceProps) => {
  const text = useText('today.postponeChoice');
  const [quickDays, setQuickDays] = useState<number | null>(null);
  const [otherDays, setOtherDays] = useState('');
  const [invalid, setInvalid] = useState(false);

  const chooseQuick = (days: number): void => {
    setQuickDays(days);
    setOtherDays('');
    setInvalid(false);
  };

  const typeOther = (event: ChangeEvent<HTMLInputElement>): void => {
    setOtherDays(event.target.value);
    setQuickDays(null);
  };

  const postponeByOther = (): void => {
    const days = Number(otherDays);
    const valid = isPostponeDays(days);
    setInvalid(!valid);

    if (valid) {
      onPostpone(days);
    }
  };

  const postpone = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();

    if (quickDays === null) {
      postponeByOther();
    } else {
      onPostpone(quickDays);
    }
  };

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={postpone}>
      <fieldset className="flex flex-col gap-3">
        <legend className="text-dex-ink-muted mb-1 px-5 text-sm font-bold">{text.quick}</legend>
        <div className="grid grid-cols-3 gap-2">
          {QUICK_POSTPONE_DAYS.map((days) => (
            <QuickPostponeOption
              key={days}
              days={days}
              label={text.days({ count: days })}
              checked={quickDays === days}
              disabled={postponing}
              onChoose={chooseQuick}
            />
          ))}
        </div>
        <TextInput
          label={text.other}
          type="number"
          inputMode="numeric"
          min={MIN_POSTPONE_DAYS}
          max={MAX_POSTPONE_DAYS}
          step={1}
          value={otherDays}
          disabled={postponing}
          {...includeIf(invalid, { error: text.invalid })}
          onChange={typeOther}
        />
      </fieldset>
      <Button type="submit" className="w-full" disabled={postponing}>
        {text.postpone}
      </Button>
      {failed && (
        <p role="alert" className="text-dex-red-text px-5 text-base font-bold">
          {text.failed}
        </p>
      )}
    </form>
  );
};
