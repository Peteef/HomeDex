import { getJson, put } from '../../../lib/http/index.ts';

interface YourPartnerResponse {
  slot: number | null;
}

interface PartnerSlotsResponse {
  slots: number[];
}

const PARTNER_PATH = '/partner';
const PARTNERS_PATH = '/partners';

export const fetchYourPartner = async (): Promise<number | null> =>
  (await getJson<YourPartnerResponse>(PARTNER_PATH)).slot;

export const fetchPartnerSlots = async (): Promise<number[]> =>
  (await getJson<PartnerSlotsResponse>(PARTNERS_PATH)).slots;

export const savePartner = (slot: number | null): Promise<void> => put(PARTNER_PATH, { slot });
