import { useMutation } from '@tanstack/react-query';
import { useRefreshModule } from '../entries/index.ts';
import { savePartner } from './internal/partnerApi.ts';

export const useChoosePartner = () => {
  const refreshModule = useRefreshModule();

  return useMutation({
    mutationFn: savePartner,
    onSuccess: refreshModule,
  });
};
