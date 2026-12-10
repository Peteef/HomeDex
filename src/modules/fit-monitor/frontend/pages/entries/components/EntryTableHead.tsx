import type { ReactNode } from 'react';
import { useText } from '../../../locales/index.ts';

export interface EntryTableHeadProps {
  children?: ReactNode;
}

const HEADER_CLASSES = 'px-4 py-2';

// Fixed widths keep the columns in place while a cell turns into an input.
const COLUMN_WIDTHS = {
  date: 'w-56',
  weight: 'w-40',
  change: 'w-32',
} as const;

export const EntryTableHead = ({ children }: EntryTableHeadProps) => {
  const text = useText('entries.entryTableHead');

  return (
    <thead>
      <tr className="text-dex-ink-muted text-left text-sm font-bold">
        <th scope="col" className={`${HEADER_CLASSES} ${COLUMN_WIDTHS.date}`}>
          {text.date}
        </th>
        <th scope="col" className={`${HEADER_CLASSES} ${COLUMN_WIDTHS.weight}`}>
          {text.weight}
        </th>
        <th scope="col" className={`${HEADER_CLASSES} ${COLUMN_WIDTHS.change}`}>
          {text.change}
        </th>
        <th scope="col" className={HEADER_CLASSES}>
          {text.note}
        </th>
        {children}
      </tr>
    </thead>
  );
};
