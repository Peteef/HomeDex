import { Button, LoadFailed, LoadingStatus, moduleArtUrl } from '#platform/frontend';
import { valueIf } from '#platform/shared';
import { Download, Plus, Upload } from 'lucide-react';
import { useState } from 'react';
import manifest from '../../../manifest.ts';
import type { Entry } from '../../../shared/api.ts';
import { NoWeightsYet } from '../../components/no-weights-yet/NoWeightsYet.tsx';
import { Section } from '../../components/section/Section.tsx';
import { useOpenAddWeight } from '../../features/add-weight/index.ts';
import { PLACE_FILES } from '../../features/art/index.ts';
import { csvFileName, entriesCsv } from '../../features/csv/index.ts';
import {
  useDeleteEntryWithUndo,
  useEntries,
  useSaveEntry,
  useSavingDates,
  useUsers,
  YOU,
} from '../../features/entries/index.ts';
import type { EntriesOwner, EntryValues } from '../../features/entries/index.ts';
import { useText } from '../../locales/index.ts';
import { EmptyEntries } from './components/EmptyEntries.tsx';
import { EntriesNotice } from './components/EntriesNotice.tsx';
import { EntryTable } from './components/EntryTable.tsx';
import { ImportDialog } from './components/ImportDialog.tsx';
import { MobileEditEntrySheet } from './components/MobileEditEntrySheet.tsx';
import { MobileEntryList } from './components/MobileEntryList.tsx';
import { MobileReadOnlyEntryList } from './components/MobileReadOnlyEntryList.tsx';
import { ReadOnlyEntryTable } from './components/ReadOnlyEntryTable.tsx';
import { UserPicker } from './components/UserPicker.tsx';
import { downloadCsv } from './internal/downloadCsv.ts';
import { useEditEntryForm } from './internal/useEditEntryForm.ts';
import { useImportDialog } from './internal/useImportDialog.ts';

const EMPTY_ART = moduleArtUrl(manifest.id, PLACE_FILES.empty);

export const EntriesPage = () => {
  const text = useText('entries');
  const actions = useText('common.actions');
  const openAddWeight = useOpenAddWeight();
  const users = useUsers();
  const [picked, setPicked] = useState<EntriesOwner>(YOU);
  const pickedUserGone = picked !== YOU && !users.data?.users.some(({ id }) => id === picked);

  if (pickedUserGone) {
    setPicked(YOU);
  }

  const owner = pickedUserGone ? YOU : picked;

  const entries = useEntries(owner);
  const save = useSaveEntry();
  const savingDates = useSavingDates();
  const editor = useEditEntryForm();
  const deletion = useDeleteEntryWithUndo();
  const own = valueIf(entries.data?.user.isYou === true, entries.data);
  const importer = useImportDialog();

  const retryEntries = (): void => {
    void entries.refetch();
  };

  const retryUsers = (): void => {
    void users.refetch();
  };

  const exportOwn = (): void => {
    if (own === undefined) {
      return;
    }

    downloadCsv(csvFileName(own.user.username, own.today), entriesCsv(own.entries));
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
      <NoWeightsYet artSrc={EMPTY_ART} onAddWeight={openAddWeight} />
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
    if (users.data) {
      return <UserPicker users={users.data.users} picked={owner} onPick={setPicked} />;
    }

    return users.isError && <LoadFailed message={text.usersLoadFailed} onRetry={retryUsers} />;
  };

  return (
    <Section heading={text.title}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        {owner === YOU && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:self-end">
            <Button className="basis-full lg:basis-auto" onClick={openAddWeight}>
              <Plus size={18} aria-hidden />
              {actions.addWeight}
            </Button>
            {own !== undefined && (
              <div className="flex flex-1 flex-wrap justify-center lg:flex-none">
                <Button
                  variant="quiet"
                  className="min-w-11 px-2! whitespace-nowrap"
                  onClick={importer.open}
                >
                  <Upload size={18} aria-hidden />
                  {text.importCsv}
                </Button>
                {own.entries.length > 0 && (
                  <Button
                    variant="quiet"
                    className="min-w-11 px-2! whitespace-nowrap"
                    onClick={exportOwn}
                  >
                    <Download size={18} aria-hidden />
                    {text.exportCsv}
                  </Button>
                )}
              </div>
            )}
          </div>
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
      {importer.step !== null && own !== undefined && (
        <ImportDialog
          step={importer.step}
          saving={importer.saving}
          saveFailed={importer.saveFailed}
          onChoose={(file) => void importer.choose(file, own)}
          onImport={importer.save}
          onClose={importer.close}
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
