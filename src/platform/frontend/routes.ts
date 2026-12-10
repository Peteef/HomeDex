export const LOGIN_PATH = '/login';
export const HOME_PATH = '/';
export const modulePath = (moduleId: string): string => `/m/${moduleId}`;
export const MODULE_PAGE_PATTERN = `${modulePath(':moduleId')}/*`;
