import { TextInput } from '#platform/frontend';
import { definedProps, lookup } from '#platform/shared';
import { Pencil } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import type { NoteError, WeightError } from '../../../components/entry-fields/EntryFields.tsx';
import type { Reading } from '../../../features/entries/index.ts';
import { useText } from '../../../locales/index.ts';
import { useCellEditor } from '../internal/useCellEditor.ts';

export interface EditableCellProps<Value> {
  label: string;
  shown: string;
  initialText: string;
  inputMode: 'decimal' | 'text';
  read: (text: string) => Reading<Value, WeightError | NoteError>;
  blocked: boolean;
  onSave: (value: Value) => Promise<void>;
  onLostSaveFailure: () => void;
}

const BUTTON_CLASSES =
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-60 hover:bg-dex-surface focus-visible:outline-dex-ink flex min-h-11 w-full min-w-11 items-center gap-2 rounded-xl px-3 text-left transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

const PENCIL_CLASSES =
  'text-dex-ink-muted ml-auto shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100';

export const EditableCell = <Value,>({
  label,
  shown,
  initialText,
  inputMode,
  read,
  blocked,
  onSave,
  onLostSaveFailure,
}: EditableCellProps<Value>) => {
  const errorTexts = useText('common.errors');
  const editor = useCellEditor({ read, save: onSave, onLostSaveFailure });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Only Enter and Escape give the focus back to the button; typing after a refused Enter clears
  // it, so a later blur does not pull the focus back.
  const focusButtonOnEnd = useRef(false);
  const { edit } = editor;
  const editing = edit !== null;

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
      return;
    }

    if (focusButtonOnEnd.current) {
      focusButtonOnEnd.current = false;
      buttonRef.current?.focus();
    }
  }, [editing]);

  const begin = (): void => {
    if (blocked) {
      return;
    }

    focusButtonOnEnd.current = false;
    editor.start(initialText);
  };

  const change = (event: ChangeEvent<HTMLInputElement>): void => {
    focusButtonOnEnd.current = false;
    editor.change(event.target.value);
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      focusButtonOnEnd.current = true;
      editor.commit();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      focusButtonOnEnd.current = true;
      editor.cancel();
    }
  };

  if (edit === null) {
    return (
      <button
        ref={buttonRef}
        type="button"
        aria-disabled={blocked}
        className={`group ${BUTTON_CLASSES}`}
        onClick={begin}
      >
        <span className="sr-only">{label}:</span>
        {/* The space keeps the label and the value apart in the button's name; the flex row ignores it. */}{' '}
        <span className="min-w-0 break-words">{shown}</span>
        <Pencil size={16} aria-hidden className={PENCIL_CLASSES} />
      </button>
    );
  }

  return (
    <TextInput
      ref={inputRef}
      label={label}
      hideLabel
      inputMode={inputMode}
      autoComplete="off"
      value={edit.text}
      readOnly={edit.saving}
      aria-busy={edit.saving}
      {...definedProps({ error: lookup(errorTexts, edit.error) })}
      onChange={change}
      onKeyDown={handleKey}
      onBlur={editor.commit}
    />
  );
};
