import { assetUrl } from './assetUrl.ts';

const MODULE_ART_FOLDER = 'modules';

export const moduleArtUrl = (moduleId: string, file: string): string =>
  assetUrl(`${MODULE_ART_FOLDER}/${moduleId}/${file}`);
