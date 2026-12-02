export const forgetTabData = (): void => {
  try {
    sessionStorage.clear();
  } catch {
    // Storage is blocked (for example in a private window), so the tab kept nothing to clear.
  }
};
