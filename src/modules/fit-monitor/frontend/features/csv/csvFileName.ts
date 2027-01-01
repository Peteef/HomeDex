const FILE_PREFIX = 'fit-monitor';
const FILE_EXTENSION = 'csv';

export const csvFileName = (username: string, today: string): string =>
  `${FILE_PREFIX}-${username}-${today}.${FILE_EXTENSION}`;
