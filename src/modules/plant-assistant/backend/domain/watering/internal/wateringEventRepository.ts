import type { Storage } from '#platform/backend';

export interface NewWateringEvent {
  plantId: number;
  wateredOn: string;
  accountId: number;
  username: string;
}

export interface StoredWateringEvent {
  id: number;
  plantId: number;
  wateredOn: string;
}

export interface WateredPlant {
  plantId: number;
  wateredOn: string;
}

export interface WateringEventRepository {
  insert(watering: NewWateringEvent): number;
  find(plantId: number, id: number): StoredWateringEvent | undefined;
  newestOf(plantId: number): StoredWateringEvent | undefined;
  wateredBetween(firstDay: string, lastDay: string): WateredPlant[];
  remove(id: number): void;
}

interface WateringEventRow {
  id: number;
  plant_id: number;
  watered_on: string;
}

interface WateredPlantRow {
  plant_id: number;
  watered_on: string;
}

const toWateringEvent = (row: WateringEventRow): StoredWateringEvent => ({
  id: row.id,
  plantId: row.plant_id,
  wateredOn: row.watered_on,
});

export const wateringEventRepository = (db: Storage): WateringEventRepository => {
  const insertEvent = db.prepare(
    `INSERT INTO plant_assistant_watering_events (plant_id, watered_on, account_id, username, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );

  const selectOne = db.prepare<[number, number], WateringEventRow>(
    `SELECT id, plant_id, watered_on FROM plant_assistant_watering_events
     WHERE plant_id = ? AND id = ?`,
  );

  const selectNewest = db.prepare<[number], WateringEventRow>(
    `SELECT id, plant_id, watered_on FROM plant_assistant_watering_events
     WHERE plant_id = ? ORDER BY id DESC LIMIT 1`,
  );

  const selectWateredBetween = db.prepare<[string, string], WateredPlantRow>(
    `SELECT DISTINCT plant_id, watered_on FROM plant_assistant_watering_events
     WHERE watered_on BETWEEN ? AND ? ORDER BY watered_on, plant_id`,
  );

  const deleteEvent = db.prepare('DELETE FROM plant_assistant_watering_events WHERE id = ?');

  const insert = ({ plantId, wateredOn, accountId, username }: NewWateringEvent): number =>
    Number(insertEvent.run(plantId, wateredOn, accountId, username, Date.now()).lastInsertRowid);

  const find = (plantId: number, id: number): StoredWateringEvent | undefined => {
    const row = selectOne.get(plantId, id);
    return row === undefined ? undefined : toWateringEvent(row);
  };

  const newestOf = (plantId: number): StoredWateringEvent | undefined => {
    const row = selectNewest.get(plantId);
    return row === undefined ? undefined : toWateringEvent(row);
  };

  const wateredBetween = (firstDay: string, lastDay: string): WateredPlant[] =>
    selectWateredBetween.all(firstDay, lastDay).map((row) => ({
      plantId: row.plant_id,
      wateredOn: row.watered_on,
    }));

  const remove = (id: number): void => {
    deleteEvent.run(id);
  };

  return {
    insert,
    find,
    newestOf,
    wateredBetween,
    remove,
  };
};
