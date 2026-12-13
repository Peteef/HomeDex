import { useText } from '../../../locales/index.ts';

export const EmptyPeriod = () => {
  const text = useText('chart.emptyPeriod');

  return (
    <p role="status" className="text-dex-ink-muted py-10 text-center text-base font-bold">
      {text.message}
    </p>
  );
};
