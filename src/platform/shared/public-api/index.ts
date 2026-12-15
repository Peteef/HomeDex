// Public API of the code both platform sides share (as #platform/shared), for any module file.
export { defineModule } from '../manifest/defineModule.ts';
export { foldText } from '../text/foldText.ts';
export type { ModuleManifest, QuickAction } from '../manifest/manifestSchema.ts';
export { BAD_REQUEST, CONFLICT, CREATED, NO_CONTENT, NOT_FOUND } from '../http/status.ts';
export { applyIfNotNull } from '../objects/applyIfNotNull.ts';
export { definedProps } from '../objects/definedProps.ts';
export { includeIf } from '../objects/includeIf.ts';
export { lookup } from '../objects/lookup.ts';
export { valueIf } from '../objects/valueIf.ts';
