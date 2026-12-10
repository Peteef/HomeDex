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

// A browser may report a blur when the input leaves the page. The ref, not the rendered state,
// tells whether a commit may still start a save, so such a blur and a second commit while saving
// do nothing.
export const useCellEditor = <Value, Error>({
  read,
  save,
  onLostSaveFailure,
}: CellEditorOptions<Value, Error>) => {
  const [edit, setEdit] = useState<CellEdit<Error> | null>(null);
  const open = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const start = (text: string): void => {
    open.current = true;
    setEdit({ initial: text, text, saving: false });
  };

  const change = (text: string): void => {
    setEdit((current) => current && { initial: current.initial, text, saving: current.saving });
  };

  const end = (): void => {
    open.current = false;
    setEdit(null);
  };

  // A cell that left the page, such as when another user is picked, cannot show the failure.
  const failSave = (): void => {
    if (!mounted.current) {
      onLostSaveFailure();
      return;
    }

    open.current = true;
    setEdit((current) => current && { ...current, error: 'saveFailed', saving: false });
  };

  const commit = (): void => {
    if (!open.current || edit === null) {
      return;
    }

    if (edit.text === edit.initial) {
      end();
      return;
    }

    const reading = read(edit.text);

    if ('error' in reading) {
      setEdit({ ...edit, error: reading.error });
      return;
    }

    open.current = false;
    setEdit({ initial: edit.initial, text: edit.text, saving: true });
    save(reading.value).then(end, failSave);
  };

  // A cancel during a save would hide its failure.
  const cancel = (): void => {
    if (edit?.saving !== true) {
      end();
    }
  };

  return {
    edit,
    start,
    change,
    commit,
    cancel,
  };
};
