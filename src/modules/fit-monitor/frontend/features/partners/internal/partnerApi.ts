import { put } from '#platform/frontend';

const PARTNER_PATH = '/m/fit-monitor/partner';

export const savePartner = (slot: number | null): Promise<void> => put(PARTNER_PATH, { slot });
