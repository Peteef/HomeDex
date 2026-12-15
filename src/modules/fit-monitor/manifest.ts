import { defineModule } from '#platform/shared';

export default defineModule({
  id: 'fit-monitor',
  icon: 'weight',
  route: '/m/fit-monitor',
  enabled: true,
  // An import of 5000 rows with 200-character notes is about 1.3 MB of JSON (up to about 260 bytes a
  // row).
  requestBodyLimitKb: 2048,
});
