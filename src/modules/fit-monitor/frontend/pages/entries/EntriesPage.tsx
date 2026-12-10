import { Button, LoadFailed, LoadingStatus } from '#platform/frontend';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { Entry } from '../../../shared/api.ts';
import { Section } from '../../components/section/Section.tsx';
import { useOpenAddWeight } from '../../features/add-weight/index.ts';
import {
  useDeleteEntryWithUndo,
  useEntries,
  useSaveEntry,
  useSavingDates,
  useUsers,
} from '../../features/entries/index.ts';
import type { EntryValues } from '../../features/entries/index.ts';
import { useText } from '../../locales/index.ts';
import { EmptyEntries } from './components/EmptyEntries.tsx';
import { EmptyOwnEntries } from './components/EmptyOwnEntries.tsx';
import { EntriesNotice } from './components/EntriesNotice.tsx';
import { EntryTable } from './components/EntryTable.tsx';
import { MobileEditEntrySheet } from './components/MobileEditEntrySheet.tsx';
import { MobileEntryList } from './components/MobileEntryList.tsx';
import { MobileReadOnlyEntryList } from './components/MobileReadOnlyEntryList.tsx';
import { ReadOnlyEntryTable } from './components/ReadOnlyEntryTable.tsx';
import { UserPicker } from './components/UserPicker.tsx';
import { useEditEntryForm } from './internal/useEditEntryForm.ts';

export const EntriesPage = () => {
  const text = useText('entries');
  const actions = useText('common.actions');
  const openAddWeight = useOpenAddWeight();
  const users = useUsers();
  const [pickedId, setPickedId] = useState<number | null>(null);

  // A picked user who is no longer shown, such as an archived account, falls back to you, and
  // stays so when a later refresh shows them again.
  const pickedGone =
    pickedId !== null && users.data?.users.some(({ id }) => id === pickedId) !== true;

  if (pickedGone) {
    setPickedId(null);
  }

  const accountId = pickedGone ? null : pickedId;

  const entries = useEntries(accountId);
  const save = useSaveEntry();
  const savingDates = useSavingDates();
  const editor = useEditEntryForm();
  const deletion = useDeleteEntryWithUndo();

  const retryEntries = (): void => {
    void entries.refetch();
  };

  const retryUsers = (): void => {
    void users.refetch();
  };

  const saveValues = (values: EntryValues): Promise<void> => save.mutateAsync(values);

  const deleteEntry = (entry: Entry): void => {
    void deletion.delete(entry);
  };

  const deleteEdited = (): void => {
    if (editor.form === null) {
      return;
    }

    deleteEntry(editor.form.entry);
    editor.close();
  };

  const renderOwnEntries = (own: Entry[]) =>
    own.length === 0 ? (
      <EmptyOwnEntries onAddWeight={openAddWeight} />
    ) : (
      <>
        <div className="lg:hidden">
          <MobileEntryList entries={own} onOpen={editor.open} />
        </div>
        <div className="hidden lg:block">
          <EntryTable
            entries={own}
            savingDates={savingDates}
            onSave={saveValues}
            onDelete={deleteEntry}
            onLostSaveFailure={deletion.showSaveFailed}
          />
        </div>
      </>
    );

  const renderTheirEntries = (theirs: Entry[]) =>
    theirs.length === 0 ? (
      <EmptyEntries />
    ) : (
      <>
        <div className="lg:hidden">
          <MobileReadOnlyEntryList entries={theirs} />
        </div>
        <div className="hidden lg:block">
          <ReadOnlyEntryTable entries={theirs} />
        </div>
      </>
    );

  const renderEntries = () => {
    if (entries.data !== undefined) {
      const { user, entries: all } = entries.data;
      return user.isYou ? renderOwnEntries(all) : renderTheirEntries(all);
    }

    if (entries.isError) {
      return <LoadFailed message={text.loadFailed} onRetry={retryEntries} />;
    }

    return <LoadingStatus />;
  };

  const renderPicker = () => {
    if (users.data !== undefined) {
      return <UserPicker users={users.data.users} pickedId={accountId} onPick={setPickedId} />;
    }

    return users.isError && <LoadFailed message={text.usersLoadFailed} onRetry={retryUsers} />;
  };

  return (
    <Section heading={text.title}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        {accountId === null && (
          <Button className="lg:self-end" onClick={openAddWeight}>
            <Plus size={18} aria-hidden />
            {actions.addWeight}
          </Button>
        )}
        {renderPicker()}
      </div>
      {renderEntries()}
      {editor.form !== null && (
        <MobileEditEntrySheet
          date={editor.form.entry.date}
          values={editor.form}
          errors={editor.errors}
          saving={editor.saving}
          onChange={editor.change}
          onSave={editor.save}
          onDelete={deleteEdited}
          onClose={editor.close}
        />
      )}
      <EntriesNotice
        notice={deletion.notice}
        canUndo={deletion.canUndo}
        undoing={deletion.undoing}
        onUndo={deletion.undo}
        onPause={deletion.pause}
        onResume={deletion.resume}
      />
    </Section>
  );
};
