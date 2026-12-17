import { assetUrl } from '../../lib/media/index.ts';
import { PARTNER_ART_FOLDER, partnerFileName } from '../../../shared/partners/partnerFiles.ts';

export const partnerArtUrl = (slot: number): string =>
  assetUrl(`${PARTNER_ART_FOLDER}/${partnerFileName(slot)}`);
