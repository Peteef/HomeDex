import { AssetImage } from '#platform/frontend';
import { useText } from '../../../locales/index.ts';

export interface EmptyPeriodProps {
  artSrc: string;
}

export const EmptyPeriod = ({ artSrc }: EmptyPeriodProps) => {
  const text = useText('chart.emptyPeriod');

  return (
    <div className="flex flex-col gap-3 py-10">
      <AssetImage src={artSrc} className="size-24 self-center object-contain" />
      <p role="status" className="text-dex-ink-muted text-center text-base font-bold">
        {text.message}
      </p>
    </div>
  );
};
