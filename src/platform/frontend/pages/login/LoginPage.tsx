import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import { applyIfNotNull } from '../../../shared/objects/applyIfNotNull.ts';
import {
  forgetAccount,
  redirectTarget,
  rememberedAccount,
  useAccounts,
  useLogin,
  useSession,
} from '../../features/auth/index.ts';
import type { SignInAccount } from '../../features/auth/index.ts';
import { partnerArtUrl } from '../../features/partners/index.ts';
import { LanguageSelect } from '../../components/language-select/LanguageSelect.tsx';
import { Panel } from '../../components/panel/Panel.tsx';
import { Wordmark } from '../../components/wordmark/Wordmark.tsx';
import { useLanguage, useText } from '../../lib/i18n/index.ts';
import { AccountPicker } from './components/AccountPicker.tsx';
import type { AccountTile } from './components/AccountTiles.tsx';
import { PasswordStep } from './components/PasswordStep.tsx';
import { loginFailure } from './internal/loginMessages.ts';

const toTile = ({ username, partnerSlot }: SignInAccount): AccountTile => ({
  username,
  art: applyIfNotNull(partnerSlot, partnerArtUrl),
});

export const LoginPage = () => {
  const errors = useText('login.errors');
  const { language, languages, change } = useLanguage();
  const location = useLocation();
  const session = useSession();
  const accounts = useAccounts();
  const login = useLogin();
  const [remembered, setRemembered] = useState(rememberedAccount);
  const [picked, setPicked] = useState<string | null>(null);

  if (session.data) {
    return <Navigate to={redirectTarget(location.state)} replace />;
  }

  const tiles = accounts.data?.map(toTile);
  const usernames = tiles?.map(({ username }) => username);
  const rememberedStillExists = remembered !== null && (usernames?.includes(remembered) ?? false);
  const welcomeBack = picked === null && rememberedStillExists;
  const chosen = picked ?? (rememberedStillExists ? remembered : null);

  const pick = (username: string) => {
    login.reset();
    setPicked(username);
  };

  const switchAccount = () => {
    forgetAccount();
    login.reset();
    setRemembered(null);
    setPicked(null);
  };

  return (
    <Panel className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Wordmark />
        <LanguageSelect languages={languages} value={language} onChange={change} />
      </div>
      {chosen ? (
        <PasswordStep
          key={chosen}
          username={chosen}
          art={tiles?.find(({ username }) => username === chosen)?.art ?? null}
          welcomeBack={welcomeBack}
          pending={login.isPending}
          failure={login.isError ? errors[loginFailure(login.error)] : null}
          onSubmit={(password) => login.mutateAsync({ username: chosen, password })}
          onSwitch={switchAccount}
        />
      ) : (
        <AccountPicker
          accounts={tiles}
          failed={accounts.isError}
          onRetry={() => {
            void accounts.refetch();
          }}
          onPick={pick}
        />
      )}
    </Panel>
  );
};
