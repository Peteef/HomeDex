import type { RegisterModule } from '#platform/backend';

export const register: RegisterModule = ({ setTileBadge }) => {
  setTileBadge((accountId) => accountId);
};
