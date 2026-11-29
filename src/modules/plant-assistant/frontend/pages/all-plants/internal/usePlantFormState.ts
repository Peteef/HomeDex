import { useState } from 'react';
import { resizePhoto } from '../../../features/plants/index.ts';
import type { FormErrors, PlantFormValues, TagNote } from '../types.ts';
import { addTag, hasErrors, removeTag } from './plantForm.ts';

export interface PlantFormState<Values extends PlantFormValues, Context> {
  context: Context;
  values: Values;
  submitted: boolean;
  tagNote: TagNote | null;
  photoUnreadable: boolean;
  edited: boolean;
  draftRestored: boolean;
}

const NO_ERRORS = {};

// Errors show after the first save attempt and then follow every change, so they disappear as
// soon as a field is fixed.
export const usePlantFormState = <
  Values extends PlantFormValues,
  Context,
  Field extends keyof Values & string,
>(
  validate: (values: Values, context: Context) => FormErrors<Field>,
) => {
  const [form, setForm] = useState<PlantFormState<Values, Context> | null>(null);

  const errors: FormErrors<Field> =
    form?.submitted === true ? validate(form.values, form.context) : NO_ERRORS;

  const start = (context: Context, values: Values, draftRestored: boolean): void => {
    setForm({
      context,
      values,
      submitted: false,
      tagNote: null,
      photoUnreadable: false,
      edited: false,
      draftRestored,
    });
  };

  const open = (context: Context, values: Values): void => {
    start(context, values, false);
  };

  const restore = (context: Context, draft: Values): void => {
    start(context, draft, true);
  };

  const close = (): void => {
    setForm(null);
  };

  const change = (field: Field, value: string): void => {
    setForm(
      (current) =>
        current && {
          ...current,
          values: { ...current.values, [field]: value },
          tagNote: field === 'tagDraft' ? null : current.tagNote,
          edited: true,
        },
    );
  };

  const withDraftTagAdded = (
    current: PlantFormState<Values, Context>,
  ): PlantFormState<Values, Context> => {
    const added = addTag(current.values);

    return {
      ...current,
      ...added,
      edited: current.edited || added.values !== current.values,
    };
  };

  const addDraftTag = (): void => {
    setForm((current) => current && withDraftTagAdded(current));
  };

  const removeTagNamed = (tag: string): void => {
    setForm(
      (current) =>
        current && {
          ...current,
          values: removeTag(current.values, tag),
          tagNote: null,
          edited: true,
        },
    );
  };

  const takePhoto = (jpeg: string): void => {
    setForm(
      (current) =>
        current && {
          ...current,
          values: { ...current.values, photo: { kind: 'replace', jpeg } },
          photoUnreadable: false,
          edited: true,
        },
    );
  };

  const markPhotoUnreadable = (): void => {
    setForm((current) => current && { ...current, photoUnreadable: true });
  };

  // A photo the browser can't decode (HEIC on desktop Chrome, say) leaves the current one.
  const choosePhoto = (file: File): void => {
    resizePhoto(file).then(takePhoto, markPhotoUnreadable);
  };

  const removePhoto = (): void => {
    setForm(
      (current) =>
        current && {
          ...current,
          values: { ...current.values, photo: { kind: 'remove' } },
          photoUnreadable: false,
          edited: true,
        },
    );
  };

  const submit = (save: (values: Values, context: Context) => void): void => {
    if (form === null) {
      return;
    }

    setForm({ ...form, submitted: true });

    if (!hasErrors(validate(form.values, form.context))) {
      save(form.values, form.context);
    }
  };

  return {
    form,
    errors,
    open,
    restore,
    close,
    change,
    addTag: addDraftTag,
    removeTag: removeTagNamed,
    choosePhoto,
    removePhoto,
    submit,
  };
};
