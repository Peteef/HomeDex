export interface CountPillProps {
  count: number;
}

const MAX_SHOWN = 99;

// Only the eye needs the number here: the tab's link says it in words.
export const CountPill = ({ count }: CountPillProps) => (
  <span
    aria-hidden
    className="bg-dex-red ring-dex-card inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs leading-none font-extrabold text-white ring-2"
  >
    {count > MAX_SHOWN ? `${String(MAX_SHOWN)}+` : count}
  </span>
);
