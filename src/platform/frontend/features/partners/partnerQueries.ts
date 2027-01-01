import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BAD_REQUEST } from '../../../shared/http/status.ts';
import { ApiError } from '../../lib/http/index.ts';
import { fetchPartnerSlots, fetchYourPartner, savePartner } from './internal/partnerApi.ts';

const YOUR_PARTNER_QUERY_KEY = ['partner'] as const;
const PARTNER_SLOTS_QUERY_KEY = ['partners'] as const;

const meansArtWentAway = (error: Error): boolean =>
  error instanceof ApiError && error.status === BAD_REQUEST;

export const useYourPartner = () =>
  useQuery({
    queryKey: YOUR_PARTNER_QUERY_KEY,
    queryFn: fetchYourPartner,
  });

export const usePartnerSlots = () =>
  useQuery({
    queryKey: PARTNER_SLOTS_QUERY_KEY,
    queryFn: fetchPartnerSlots,
  });

export const useChoosePartner = () => {
  const queryClient = useQueryClient();

  const showYourNewPartner = (_saved: unknown, slot: number | null): Promise<void> => {
    queryClient.setQueryData(YOUR_PARTNER_QUERY_KEY, slot);
    return queryClient.invalidateQueries({ queryKey: YOUR_PARTNER_QUERY_KEY });
  };

  const refreshSlotsWhenArtWentAway = async (error: Error): Promise<void> => {
    if (meansArtWentAway(error)) {
      await queryClient.invalidateQueries({ queryKey: PARTNER_SLOTS_QUERY_KEY });
    }
  };

  return useMutation({
    mutationFn: savePartner,
    onSuccess: showYourNewPartner,
    onError: refreshSlotsWhenArtWentAway,
  });
};
