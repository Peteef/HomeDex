import { useMutation } from '@tanstack/react-query';
import { useRefreshModule } from '../entries/index.ts';
import { importEntries } from './internal/importApi.ts';

export const useImportEntries = () => {
  const refreshModule = useRefreshModule();

  return useMutation({
    mutationFn: importEntries,
    onSuccess: refreshModule,
  });
};
