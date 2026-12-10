import { useText } from '../../../locales/index.ts';

export const EmptyEntries = () => {
  const text = useText('entries.emptyEntries');

  return (
    <p role="status" className="text-dex-ink-muted py-4 text-center text-base font-bold">
      {text.message}
    </p>
  );
};
