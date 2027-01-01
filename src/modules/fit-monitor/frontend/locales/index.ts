import { textHook } from '#platform/frontend';
import type en from './en.ts';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'fit-monitor': typeof en;
  }
}

export const useText = textHook('fit-monitor');
