import fs from 'node:fs';
import path from 'node:path';
import type { DevDataContext, ModuleDevData, Storage } from '#platform/backend';
import { plantRepository, plantsService } from '../domain/plants/index.ts';
import { addDays, daysBetween, nextWateringAfter } from '../domain/schedule/index.ts';
import { wateringService } from '../domain/watering/index.ts';
import { MOCK_PLANTS } from './mockPlants.ts';
import type { MockPhoto, MockPlant } from './mockPlants.ts';
import { wateringDates } from './wateringDates.ts';

const PHOTOS_DIR = path.join(import.meta.dirname, 'photos');
const PHOTO_EXTENSION = '.jpg';

const photoOf = (photo: MockPhoto | null): string | null =>
  photo === null
    ? null
    : fs.readFileSync(path.join(PHOTOS_DIR, `${photo}${PHOTO_EXTENSION}`)).toString('base64');

// Watered one interval before the next watering, or today when the next watering is further
// away than that.
const lastWateredOnFor = (plant: MockPlant, today: string): string => {
  const interval = daysBetween(today, nextWateringAfter(plant, today));
  return addDays(today, Math.min(0, plant.daysUntilNextWatering - interval));
};

// Added on the first date and watered on the others through the watering service, as each day's
// "today", so the history follows the module's rules. The final dates are then set exactly, so
// the urgencies do not depend on the season.
const seedPlant = ({ storage, today, accounts }: DevDataContext, plant: MockPlant): number => {
  const { photo, daysUntilNextWatering, pastWaterings, ...fields } = plant;
  const lastWateredOn = lastWateredOnFor(plant, today);
  const [addedOn = lastWateredOn, ...watered] = wateringDates(plant, lastWateredOn, pastWaterings);

  const { id } = plantsService(storage, { today: () => today }).create({
    ...fields,
    lastWateredOn: addedOn,
    photo: photoOf(photo),
  });

  watered.forEach((day, index) => {
    const wateredBy = accounts[index % accounts.length] ?? accounts[0];
    wateringService(storage, { today: () => day }).water(id, wateredBy);
  });

  plantRepository(storage).setDates(id, {
    lastWateredOn,
    nextWateringOn: addDays(today, daysUntilNextWatering),
  });

  return id;
};

const seed = (ctx: DevDataContext): number[] => MOCK_PLANTS.map((plant) => seedPlant(ctx, plant));

// Deleting a plant also deletes its tags, photo and watering history.
const wipe = (storage: Storage, ids: readonly number[]): void => {
  const plants = plantRepository(storage);

  for (const id of ids) {
    plants.remove(id);
  }
};

export const devData: ModuleDevData = {
  seed,
  wipe,
};
