import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { classNames } from './components/classNames.ts';
import {
  ICON_BUTTON_CLASSES,
  ICON_BUTTON_IDLE_CLASSES,
} from './components/icon-button/iconButtonClasses.ts';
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
      <div className="flex items-center gap-3">
        <Link
          to={HOME_PATH}
          aria-label={text.backToDex}
          className={classNames(ICON_BUTTON_CLASSES, ICON_BUTTON_IDLE_CLASSES, 'shrink-0')}
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="text-2xl font-extrabold">{title}</h1>
      </div>
      {children}
    </Panel>
  );
};
