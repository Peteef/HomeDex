import { useText } from '../../../locales/index.ts';
import type { CalendarFormat } from '../internal/calendarFormat.ts';
import { DESKTOP_FOCUS_CLASSES } from '../internal/dayStyles.ts';

export interface DesktopMoreButtonProps {
  date: string;
  count: number;
  visibility: string;
  format: CalendarFormat;
  onShowDay: (date: string) => void;
}

export const DesktopMoreButton = ({
  date,
  count,
  visibility,
  format,
  onShowDay,
}: DesktopMoreButtonProps) => {
  const text = useText('calendar.monthGrid');

  const showDay = (): void => {
    onShowDay(date);
  };

  return (
    <button
      type="button"
      onClick={showDay}
      className={`${DESKTOP_FOCUS_CLASSES} ${visibility} text-dex-ink-muted hover:text-dex-ink h-6 items-center rounded-md px-1 text-xs font-bold underline underline-offset-2`}
    >
      {text.more({ count })}
      <span className="sr-only">{text.moreOn({ date: format.fullDate(date) })}</span>
    </button>
  );
};
