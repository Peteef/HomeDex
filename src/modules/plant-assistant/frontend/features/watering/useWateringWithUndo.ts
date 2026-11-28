import type { PlantSummary } from '../plants/index.ts';
import { useText } from '../../locales/index.ts';
import { isConflict } from './conflict.ts';
import { useNotice } from './internal/useNotice.ts';
import type { Watering } from './types.ts';
import { useUndoWatering, useWater } from './wateringMutations.ts';

type Notice =
  | { kind: 'watered'; plant: PlantSummary; watering: Watering }
  | { kind: 'alreadyDone'; name: string }
  | { kind: 'waterFailed'; name: string }
  | { kind: 'undoConflict' }
  | { kind: 'undoFailed' };

export const useWateringWithUndo = () => {
  const text = useText('common.notices');
  const water = useWater();
  const undo = useUndoWatering();
  const notices = useNotice<Notice>();
  const { notice } = notices;

  const messageOf = (shown: Notice | null): string | null => {
    if (shown === null) {
      return null;
    }

    switch (shown.kind) {
      case 'watered':
        return text.watered({ name: shown.plant.name });
      case 'alreadyDone':
        return text.alreadyDone({ name: shown.name });
      case 'waterFailed':
        return text.waterFailed({ name: shown.name });
      case 'undoConflict':
        return text.undoConflict;
      case 'undoFailed':
        return text.undoFailed;
    }
  };

  const showWatered = (plant: PlantSummary, watering: Watering): void => {
    notices.show({ kind: 'watered', plant, watering });
  };

  const showAlreadyDone = (plant: PlantSummary): void => {
    notices.show({ kind: 'alreadyDone', name: plant.name });
  };

  const failWatering = (plant: PlantSummary, error: unknown): void => {
    if (isConflict(error)) {
      showAlreadyDone(plant);
      return;
    }

    notices.show({ kind: 'waterFailed', name: plant.name });
  };

  // mutateAsync, because mutate's callbacks fire only for the latest of several waterings.
  const waterPlant = (plant: PlantSummary): Promise<void> =>
    water.mutateAsync(plant.id).then(
      (watering) => {
        showWatered(plant, watering);
      },
      (error: unknown) => {
        failWatering(plant, error);
      },
    );

  const failUndo = (error: unknown): void => {
    notices.show(isConflict(error) ? { kind: 'undoConflict' } : { kind: 'undoFailed' });
  };

  const undoWatering = (): void => {
    if (notice?.kind !== 'watered') {
      return;
    }

    const { plant, watering } = notice;
    undo.mutate({ plantId: plant.id, ...watering }, { onSuccess: notices.hide, onError: failUndo });
  };

  return {
    water: waterPlant,
    showAlreadyDone,
    message: messageOf(notice),
    canUndo: notice?.kind === 'watered',
    undoing: undo.isPending,
    undo: undoWatering,
    pause: notices.pause,
    resume: notices.resume,
  };
};
