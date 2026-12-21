import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { applyIfNotNull } from '../../../shared/objects/applyIfNotNull.ts';
import { LanguageSelect } from '../../components/language-select/LanguageSelect.tsx';
import { Panel } from '../../components/panel/Panel.tsx';
import { TextInput } from '../../components/text-input/TextInput.tsx';
import { Wordmark } from '../../components/wordmark/Wordmark.tsx';
import { useCurrentUser, useLogout } from '../../features/auth/index.ts';
import { partnerArtUrl, usePartnerSlots, useYourPartner } from '../../features/partners/index.ts';
import { displayText, sortTiles, useTiles, useTogglePin } from '../../features/tiles/index.ts';
import type { Tile } from '../../features/tiles/index.ts';
import { useTimeOfDay } from '../../features/time-of-day/index.ts';
import { useLanguage, useText } from '../../lib/i18n/index.ts';
import type { Language } from '../../lib/i18n/index.ts';
import { modulePath } from '../../routes.ts';
import { PartnerPicker } from './components/PartnerPicker.tsx';
import { ProfileButton } from './components/ProfileButton.tsx';
import { ProfileMenu } from './components/ProfileMenu.tsx';
import { TileDialog } from './components/TileDialog.tsx';
import { TileList } from './components/TileList.tsx';
import type { TileEntry } from './components/TileList.tsx';
import { findTiles, isBlankQuery } from './internal/quickFind.ts';
import { useProfileMenu } from './internal/useProfileMenu.ts';
import { useTileEditor } from './internal/useTileEditor.ts';

const FINE_POINTER = '(pointer: fine)';
const NEW_TAB = '_blank';
const NEW_TAB_FEATURES = 'noopener,noreferrer';

// The Dex number is the place in the sorted list, so the numbers stay in order in every language.
// Quick-find keeps them, so a tile shows the same number while the user looks for it.
type NumberedTile = Tile & { dexNo: number };

const numberInOrder = (tile: Tile, index: number): NumberedTile => ({
  ...tile,
  dexNo: index + 1,
});

const toEntry = (tile: NumberedTile, language: Language): TileEntry => {
  const { title, description } = displayText(tile, language);
  const external = tile.url !== null;

  return {
    id: tile.id,
    dexNo: tile.dexNo,
    icon: tile.icon,
    title,
    ...(description === null ? {} : { description }),
    href: tile.url ?? modulePath(tile.moduleId ?? ''),
    external,
    countOnBadge: tile.countOnBadge,
    pinned: tile.pinned,
    editable: tile.editable,
  };
};

export const HomePage = () => {
  const text = useText('home');
  const { partOfDay } = useTimeOfDay();
  const { username } = useCurrentUser();
  const { language, languages, change } = useLanguage();
  const logout = useLogout();
  const yourPartner = useYourPartner();
  const partnerSlots = usePartnerSlots();
  const profile = useProfileMenu();
  const menuId = useId();
  const yourArt = applyIfNotNull(yourPartner.data ?? null, partnerArtUrl);
  const tiles = useTiles();
  const togglePin = useTogglePin();
  const editor = useTileEditor();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const searching = !isBlankQuery(query);

  useEffect(() => {
    if (window.matchMedia(FINE_POINTER).matches) {
      searchRef.current?.focus();
    }
  }, []);

  const found =
    tiles.data === undefined
      ? undefined
      : findTiles(sortTiles(tiles.data, language).map(numberInOrder), query, language);

  const open = ({ href, external }: TileEntry): void => {
    if (external) {
      window.open(href, NEW_TAB, NEW_TAB_FEATURES);
    } else {
      void navigate(href);
    }
  };

  const openBestMatch = (): void => {
    const [best] = found ?? [];

    if (searching && best !== undefined) {
      open(toEntry(best, language));
    }
  };

  const edit = ({ id }: TileEntry): void => {
    const tile = tiles.data?.find((candidate) => candidate.id === id);

    if (tile !== undefined) {
      editor.openEdit(tile);
    }
  };

  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      openBestMatch();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setQuery('');
    }
  };

  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Wordmark />
        <div className="flex items-center gap-2">
          <LanguageSelect languages={languages} value={language} onChange={change} />
          <ProfileButton
            username={username}
            art={yourArt}
            menuId={menuId}
            expanded={profile.menuOpen}
          />
        </div>
      </div>
      <h1 className="text-3xl font-extrabold">{text.greeting[partOfDay]({ username })}</h1>
      <TextInput
        ref={searchRef}
        label={text.search.label}
        hideLabel
        placeholder={text.search.placeholder}
        type="search"
        enterKeyHint="go"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
        onKeyDown={onSearchKey}
      />
      <h2 className="text-dex-ink-muted text-xs font-extrabold tracking-[0.2em] uppercase">
        {searching ? text.results : text.allEntries}
      </h2>
      <TileList
        entries={found?.map((tile) => toEntry(tile, language))}
        failed={tiles.isError && tiles.data === undefined}
        query={searching ? query.trim() : ''}
        onRetry={() => {
          void tiles.refetch();
        }}
        onTogglePin={({ id, pinned }) => {
          togglePin.mutate({ id, pinned: !pinned });
        }}
        onEdit={edit}
        onAdd={editor.openAdd}
      />
      <TileDialog {...editor.dialog} />
      <ProfileMenu
        id={menuId}
        onToggle={profile.setMenuOpen}
        username={username}
        art={yourArt}
        signingOut={logout.isPending}
        onChoosePartner={profile.openPicker}
        onSignOut={() => {
          logout.mutate();
        }}
      />
      <PartnerPicker
        open={profile.pickerOpen}
        slots={partnerSlots.data}
        slotsFailed={partnerSlots.isError && partnerSlots.data === undefined}
        current={yourPartner.data ?? null}
        artOf={partnerArtUrl}
        saving={profile.saving}
        saveFailed={profile.saveFailed}
        onRetrySlots={() => {
          void partnerSlots.refetch();
        }}
        onChoose={profile.choose}
        onClose={profile.closePicker}
      />
    </Panel>
  );
};
