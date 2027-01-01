import { defineModule } from '#platform/shared';

export default defineModule({
  id: 'fit-monitor',
  icon: 'weight',
  route: '/m/fit-monitor',
  enabled: true,
  // IMPORT_MAX_ROWS rows with NOTE_MAX_LENGTH-character notes are about 1.3 MB of JSON (about 260
  // bytes a row); 2048 KB leaves room above that.
  requestBodyLimitKb: 2048,
});
