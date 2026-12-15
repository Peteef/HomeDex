import { Button } from '#platform/frontend';
import type { EntriesCsvReading } from '../../../features/csv/index.ts';
import { useText } from '../../../locales/index.ts';

export interface ImportPreviewProps {
  reading: EntriesCsvReading;
  saving: boolean;
  saveFailed: boolean;
  onImport: () => void;
}

const SHOWN_ERRORS = 10;
const SUMMARY_SEPARATOR = ', ';

export const ImportPreview = ({ reading, saving, saveFailed, onImport }: ImportPreviewProps) => {
  const text = useText('entries.importPreview');
  const { rows, counts, errors } = reading;

  const summary = [
    { count: counts.added, phrase: text.added },
    { count: counts.replaced, phrase: text.replaced },
    { count: counts.unchanged, phrase: text.unchanged },
    { count: errors.length, phrase: text.errors },
  ]
    .filter(({ count }) => count > 0)
    .map(({ count, phrase }) => phrase({ count }))
    .join(SUMMARY_SEPARATOR);

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-base font-bold">
        {summary === '' ? text.noRows : summary}
      </p>
      {errors.length > 0 && (
        <ul className="text-dex-ink-muted flex flex-col gap-1 text-sm">
          {errors.slice(0, SHOWN_ERRORS).map(({ row, reason }) => (
            <li key={row}>{text.errorRow({ row, reason: text.reasons[reason] })}</li>
          ))}
        </ul>
      )}
      {saveFailed && (
        <p role="alert" className="text-dex-red-text text-base font-bold">
          {text.importFailed}
        </p>
      )}
      {rows.length > 0 ? (
        <Button disabled={saving} onClick={onImport}>
          {saving ? text.importing : text.import}
        </Button>
      ) : (
        <p className="text-dex-ink-muted text-base font-bold">{text.nothingToImport}</p>
      )}
    </div>
  );
};
