import type { ReactElement, ReactNode } from 'react';

export interface DexScreenProps {
  controls: ReactElement;
  wideControls: ReactElement;
  children: ReactNode;
}

const SMALL_LIGHT_CLASSES = 'border-dex-red-deep size-3.5 rounded-full border';

export const DexScreen = ({ controls, wideControls, children }: DexScreenProps) => (
  <div className="bg-dex-red rounded-panel shadow-panel flex flex-col gap-3 p-3 lg:gap-4 lg:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-start">
      <div aria-hidden className="flex items-center gap-2">
        <span className="bg-dex-blue ring-dex-paper mr-2 size-11 rounded-full ring-4" />
        <span className={`bg-dex-red-soft ${SMALL_LIGHT_CLASSES}`} />
        <span className={`bg-dex-amber-soft ${SMALL_LIGHT_CLASSES}`} />
        <span className={`bg-dex-green-soft ${SMALL_LIGHT_CLASSES}`} />
      </div>
      <div className="order-last flex basis-full lg:order-none lg:ml-auto lg:basis-auto">
        {wideControls}
      </div>
      {controls}
    </div>
    <div className="bg-dex-paper border-dex-red-deep rounded-2xl border-4 p-2 lg:p-4">
      {children}
    </div>
  </div>
);
