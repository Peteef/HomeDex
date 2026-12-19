import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../../logger.ts';
import { partnerArtSlots } from '../partnerArtSlots.ts';

describe('partnerArtSlots', () => {
  let assetsDir: string;
  let partnersDir: string;

  const addFiles = (...names: string[]): void => {
    fs.mkdirSync(partnersDir, { recursive: true });

    names.forEach((name) => {
      fs.writeFileSync(path.join(partnersDir, name), '');
    });
  };

  beforeEach(() => {
    assetsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'homedex-partner-art-'));
    partnersDir = path.join(assetsDir, 'partners');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(assetsDir, { recursive: true, force: true });
  });

  it('should give the slots of the partner files sorted by number', () => {
    // Given
    addFiles('partner-12.webp', 'partner-03.webp', 'partner-100.webp');

    // When
    const slots = partnerArtSlots(assetsDir)();

    // Then
    expect(slots).toEqual([3, 12, 100]);
  });

  it('should count only files named as the server names them', () => {
    // Given
    addFiles(
      'partner-01.webp',
      'partner-2.webp',
      'partner-003.webp',
      'Partner-04.webp',
      'partner-05.WEBP',
      'partner-06.png',
      '.partner-07.webp',
      'notes.txt',
    );

    // When
    const slots = partnerArtSlots(assetsDir)();

    // Then
    expect(slots).toEqual([1]);
  });

  it('should give a number once when other files only look like its name', () => {
    // Given
    addFiles('partner-03.webp', 'partner-3.webp', 'partner-003.webp');

    // When
    const slots = partnerArtSlots(assetsDir)();

    // Then
    expect(slots).toEqual([3]);
  });

  it('should ignore a folder with a partner name', () => {
    // Given
    addFiles('partner-01.webp');
    fs.mkdirSync(path.join(partnersDir, 'partner-02.webp'));

    // When
    const slots = partnerArtSlots(assetsDir)();

    // Then
    expect(slots).toEqual([1]);
  });

  it('should ignore a symbolic link with a partner name', () => {
    // Given
    addFiles('partner-01.webp');

    fs.symlinkSync(
      path.join(partnersDir, 'partner-01.webp'),
      path.join(partnersDir, 'partner-02.webp'),
    );

    // When
    const slots = partnerArtSlots(assetsDir)();

    // Then
    expect(slots).toEqual([1]);
  });

  it('should read the folder again on every call', () => {
    // Given
    addFiles('partner-01.webp');
    const availableSlots = partnerArtSlots(assetsDir);
    const before = availableSlots();

    // When
    addFiles('partner-02.webp');
    fs.rmSync(path.join(partnersDir, 'partner-01.webp'));

    // Then
    expect(before).toEqual([1]);
    expect(availableSlots()).toEqual([2]);
  });

  it('should give no slots and log nothing when the folder is missing', () => {
    // Given
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

    // When
    const slots = partnerArtSlots(assetsDir)();

    // Then
    expect(slots).toEqual([]);
    expect(error).not.toHaveBeenCalled();
  });

  it('should give no slots and log the error when the folder cannot be read', () => {
    // Given
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    fs.writeFileSync(partnersDir, '');

    // When
    const slots = partnerArtSlots(assetsDir)();

    // Then
    expect(slots).toEqual([]);

    expect(error).toHaveBeenCalledWith(
      'Could not read the partner art folder',
      expect.objectContaining({ code: 'ENOTDIR' }),
    );
  });

  it('should log an error once while it repeats', () => {
    // Given
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    fs.writeFileSync(partnersDir, '');
    const availableSlots = partnerArtSlots(assetsDir);

    // When
    availableSlots();
    availableSlots();

    // Then
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('should log the error again when it comes back after a good read', () => {
    // Given
    const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    fs.writeFileSync(partnersDir, '');
    const availableSlots = partnerArtSlots(assetsDir);
    availableSlots();

    // When
    fs.rmSync(partnersDir);
    addFiles('partner-01.webp');
    const goodRead = availableSlots();
    fs.rmSync(partnersDir, { recursive: true });
    fs.writeFileSync(partnersDir, '');
    availableSlots();

    // Then
    expect(goodRead).toEqual([1]);
    expect(error).toHaveBeenCalledTimes(2);
  });
});
