import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import type { ChangeEvent } from 'react';
import type { ShownUser } from '../../../../shared/api.ts';
import { YOU } from '../../../features/entries/index.ts';
import type { EntriesOwner } from '../../../features/entries/index.ts';
import { useText } from '../../../locales/index.ts';

export interface UserPickerProps {
  users: ShownUser[];
  picked: EntriesOwner;
  onPick: (owner: EntriesOwner) => void;
}

// Without its native look, WebKit lets the select reach the minimum touch size; the chevron
// replaces its arrow.
const SELECT_CLASSES =
  'w-full appearance-none pr-12 border-dex-field-border text-dex-ink focus-visible:outline-dex-ink bg-dex-surface/95 min-h-11 min-w-11 rounded-full border px-5 text-base focus-visible:outline-3 focus-visible:outline-offset-2';

const youFirst = (a: ShownUser, b: ShownUser): number => Number(b.isYou) - Number(a.isYou);

const ownerOf = ({ id, isYou }: ShownUser): EntriesOwner => (isYou ? YOU : id);

export const UserPicker = ({ users, picked, onPick }: UserPickerProps) => {
  const text = useText('entries.userPicker');
  const selectId = useId();

  const pick = (event: ChangeEvent<HTMLSelectElement>): void => {
    const { value } = event.target;
    onPick(value === YOU ? YOU : Number(value));
  };

  return (
    <div className="flex flex-col gap-1 lg:min-w-64">
      <label htmlFor={selectId} className="text-dex-ink-muted px-5 text-sm font-bold">
        {text.label}
      </label>
      <div className="relative">
        <select id={selectId} value={String(picked)} className={SELECT_CLASSES} onChange={pick}>
          {users.toSorted(youFirst).map((user) => (
            <option key={user.id} value={String(ownerOf(user))}>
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
