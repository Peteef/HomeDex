import type { Storage } from '#platform/backend';

export interface PartnerRepository {
  slotOf(accountId: number): number | null;
  save(accountId: number, slot: number): void;
  remove(accountId: number): void;
}

export const partnerRepository = (db: Storage): PartnerRepository => {
  const selectSlot = db.prepare<[number], { slot: number }>(
    'SELECT slot FROM fit_monitor_partners WHERE account_id = ?',
  );

  const upsertSlot = db.prepare(
    `INSERT INTO fit_monitor_partners (account_id, slot, updated_at)
     VALUES (@accountId, @slot, @now)
     ON CONFLICT (account_id) DO UPDATE SET slot = excluded.slot, updated_at = excluded.updated_at`,
  );

  const deleteSlot = db.prepare('DELETE FROM fit_monitor_partners WHERE account_id = ?');

  const slotOf = (accountId: number): number | null => selectSlot.get(accountId)?.slot ?? null;

  const save = (accountId: number, slot: number): void => {
    upsertSlot.run({ accountId, slot, now: Date.now() });
  };

  const remove = (accountId: number): void => {
    deleteSlot.run(accountId);
  };

  return {
    slotOf,
    save,
    remove,
  };
};
