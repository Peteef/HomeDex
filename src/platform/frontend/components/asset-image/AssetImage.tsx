import { useState } from 'react';
import { classNames } from '../classNames.ts';

export interface AssetImageProps {
  src: string;
  className?: string;
}

type Outcome = 'loaded' | 'failed';

interface SettledArt {
  src: string;
  outcome: Outcome;
}

export const AssetImage = ({ src, className }: AssetImageProps) => {
  const [settled, setSettled] = useState<SettledArt | null>(null);
  const outcome = settled?.src === src ? settled.outcome : null;

  const markLoaded = () => {
    setSettled({ src, outcome: 'loaded' });
  };

  const markFailed = () => {
    setSettled({ src, outcome: 'failed' });
  };

  if (outcome === 'failed') {
    return null;
  }

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      onLoad={markLoaded}
      onError={markFailed}
      className={classNames(outcome !== 'loaded' && 'invisible', className)}
    />
  );
};
