import type { ComponentProps, ReactNode } from 'react';
import { classNames } from '../classNames.ts';
import { ICON_BUTTON_CLASSES, ICON_BUTTON_IDLE_CLASSES } from './iconButtonClasses.ts';

export interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: ReactNode;
  label: string;
  pressed?: boolean;
}

export const IconButton = ({
  icon,
  label,
  pressed,
  type = 'button',
  className,
  ...rest
}: IconButtonProps) => (
  <button
    type={type}
    aria-label={label}
    aria-pressed={pressed}
    className={classNames(
      ICON_BUTTON_CLASSES,
      pressed ? 'bg-dex-red border-dex-red text-white' : ICON_BUTTON_IDLE_CLASSES,
      className,
    )}
    {...rest}
  >
    {icon}
  </button>
);
