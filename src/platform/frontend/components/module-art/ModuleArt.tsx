import { useState } from 'react';
import { classNames } from '../classNames.ts';

export interface ModuleArtProps {
  src: string;
  className?: string;
}

type Outcome = 'loaded' | 'failed';

interface SettledArt {
  src: string;
  outcome: Outcome;
}

// No loading="lazy": Chrome may never load a lazy image that is still invisible.
export const ModuleArt = ({ src, className }: ModuleArtProps) => {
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
