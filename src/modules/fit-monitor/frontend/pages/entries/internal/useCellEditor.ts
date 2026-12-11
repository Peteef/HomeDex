import { useEffect, useRef, useState } from 'react';
import type { Reading } from '../../../features/entries/index.ts';

export interface CellEdit<Error> {
  initial: string;
  text: string;
  saving: boolean;
  error?: Error | 'saveFailed';
}

export interface CellEditorOptions<Value, Error> {
  read: (text: string) => Reading<Value, Error>;
  save: (value: Value) => Promise<void>;
  onLostSaveFailure: () => void;
}

export const useCellEditor = <Value, Error>({
  read,
  save,
  onLostSaveFailure,
}: CellEditorOptions<Value, Error>) => {
  const [edit, setEdit] = useState<CellEdit<Error> | null>(null);
  const mayCommit = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const start = (text: string): void => {
    mayCommit.current = true;
    setEdit({ initial: text, text, saving: false });
  };

  const change = (text: string): void => {
    setEdit((current) => current && { initial: current.initial, text, saving: current.saving });
  };

  const end = (): void => {
    mayCommit.current = false;
    setEdit(null);
  };

  const failSave = (): void => {
    if (!mounted.current) {
      onLostSaveFailure();
      return;
    }

    mayCommit.current = true;
    setEdit((current) => current && { ...current, error: 'saveFailed', saving: false });
  };

  const commit = (): void => {
    if (!mayCommit.current || edit === null) {
      return;
    }

    if (edit.text === edit.initial) {
      end();
      return;
    }

    const reading = read(edit.text);

    if (!reading.ok) {
      setEdit({ ...edit, error: reading.error });
      return;
    }

    mayCommit.current = false;
    setEdit({ initial: edit.initial, text: edit.text, saving: true });
    save(reading.value).then(end, failSave);
  };

  const cancelUnlessSaving = (): void => {
    if (edit?.saving !== true) {
      end();
    }
  };

  return {
    edit,
    start,
    change,
    commit,
    cancel: cancelUnlessSaving,
  };
};
