import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import type { ChangeEvent } from 'react';
import type { ShownUser } from '../../../../shared/api.ts';
import { useText } from '../../../locales/index.ts';

// null is the signed-in user, as in useEntries.
export interface UserPickerProps {
  users: ShownUser[];
  pickedId: number | null;
  onPick: (accountId: number | null) => void;
}

const YOU = 'you';

// Without its native look, WebKit lets the select reach the minimum touch size; the chevron
// replaces its arrow.
const SELECT_CLASSES =
  'w-full appearance-none pr-12 border-dex-field-border text-dex-ink focus-visible:outline-dex-ink bg-dex-surface/95 min-h-11 min-w-11 rounded-full border px-5 text-base focus-visible:outline-3 focus-visible:outline-offset-2';

const youFirst = (a: ShownUser, b: ShownUser): number => Number(b.isYou) - Number(a.isYou);

const optionValue = ({ id, isYou }: ShownUser): string => (isYou ? YOU : String(id));

export const UserPicker = ({ users, pickedId, onPick }: UserPickerProps) => {
  const text = useText('entries.userPicker');
  const selectId = useId();

  const pick = (event: ChangeEvent<HTMLSelectElement>): void => {
    const { value } = event.target;
    onPick(value === YOU ? null : Number(value));
  };

  return (
    <div className="flex flex-col gap-1 lg:min-w-64">
      <label htmlFor={selectId} className="text-dex-ink-muted px-5 text-sm font-bold">
        {text.label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={pickedId === null ? YOU : String(pickedId)}
          className={SELECT_CLASSES}
          onChange={pick}
        >
          {users.toSorted(youFirst).map((user) => (
            <option key={user.id} value={optionValue(user)}>
              {user.isYou ? text.you({ username: user.username }) : user.username}
            </option>
          ))}
        </select>
        <ChevronDown
          size={20}
          aria-hidden
          className="text-dex-ink pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
        />
      </div>
    </div>
  );
};
