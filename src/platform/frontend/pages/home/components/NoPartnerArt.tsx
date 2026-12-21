import { useText } from '../../../lib/i18n/index.ts';

export const NoPartnerArt = () => {
  const text = useText('home.noPartnerArt');

  return <p className="text-dex-ink-muted text-sm">{text.message}</p>;
};
