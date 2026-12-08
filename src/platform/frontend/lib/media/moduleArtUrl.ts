const MODULE_ART_PATH = '/media/modules';

export const moduleArtUrl = (moduleId: string, file: string): string =>
  `${MODULE_ART_PATH}/${moduleId}/${file}`;
