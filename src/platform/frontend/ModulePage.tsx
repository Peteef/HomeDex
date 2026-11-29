import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Panel } from './components/panel/Panel.tsx';
import { useText } from './lib/i18n/index.ts';
import { HOME_PATH } from './routes.ts';

export interface ModulePageProps {
  title: string;
  wide?: boolean;
  children: ReactNode;
}

export const ModulePage = ({ title, wide = false, children }: ModulePageProps) => {
  const text = useText('common.actions');

  return (
    <Panel wide={wide} className="flex flex-col gap-4">
      <div className="flex items-center gap-1">
        <Link
          to={HOME_PATH}
          aria-label={text.backToDex}
          className="text-dex-ink-muted hover:text-dex-ink focus-visible:outline-dex-ink -ml-2.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          <ArrowLeft size={24} aria-hidden />
        </Link>
        <h1 className="text-2xl font-extrabold">{title}</h1>
      </div>
      {children}
    </Panel>
  );
};
