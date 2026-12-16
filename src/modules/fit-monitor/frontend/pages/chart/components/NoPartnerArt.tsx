import { useText } from '../../../locales/index.ts';

export const NoPartnerArt = () => {
  const text = useText('chart.noPartnerArt');

  return <p className="text-dex-ink-muted text-sm">{text.message}</p>;
};
