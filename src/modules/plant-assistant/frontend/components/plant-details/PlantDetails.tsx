import { Snowflake, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PlantThumbnail } from '../plant-thumbnail/PlantThumbnail.tsx';
import { UrgencyLabel } from '../urgency-label/UrgencyLabel.tsx';
import type { Urgency } from '../urgency-label/UrgencyLabel.tsx';
import { useText } from '../../locales/index.ts';

export type Season = 'summer' | 'winter';

export interface DetailedPlant {
  description: string | null;
  tags: string[];
  summerIntervalDays: number;
  winterIntervalDays: number;
  currentSeason: Season;
  lastWateredOn: string;
  nextWateringOn: string;
  daysUntil: number;
  urgency: Urgency;
}

export interface PlantDetailsProps {
  plant: DetailedPlant;
  photoUrl: string | null;
  renderTag: (tag: string) => ReactNode;
}

// A calendar date parses as midnight UTC, so it is formatted in UTC to stay on the same day.
const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
};

const DAILY_INTERVAL_DAYS = 1;

const TERM_CLASSES = 'text-dex-ink-muted text-sm font-bold';
const VALUE_CLASSES = 'flex flex-wrap items-center gap-2 text-base font-bold';

const CURRENT_SEASON_TERM_CLASSES = 'inline-flex items-center gap-1.5 text-sm font-bold';
const OTHER_SEASON_VALUE_CLASSES = `text-dex-ink-muted ${VALUE_CLASSES}`;
const ROW_CLASSES = 'col-span-2 grid grid-cols-subgrid items-center';
const CURRENT_SEASON_ROW_CLASSES = `${ROW_CLASSES} -mx-2 rounded-xl px-2 py-1`;

const SEASON_TEXT_CLASSES: Record<Season, string> = {
  summer: 'text-dex-amber-text',
  winter: 'text-dex-blue-text',
};

const SEASON_BACKGROUND_CLASSES: Record<Season, string> = {
  summer: 'bg-dex-amber-soft',
  winter: 'bg-dex-blue-soft',
};

const SEASON_ICONS: Record<Season, LucideIcon> = {
  summer: Sun,
  winter: Snowflake,
};

export const PlantDetails = ({ plant, photoUrl, renderTag }: PlantDetailsProps) => {
  const text = useText('components.plantDetails');
  const { i18n } = useTranslation();
  const dateFormat = new Intl.DateTimeFormat(i18n.language, DATE_FORMAT);

  const formatDate = (date: string): string => dateFormat.format(new Date(date));

  const everyDays = (days: number): string =>
    days === DAILY_INTERVAL_DAYS ? text.everyDay : text.every({ count: days });

  const currentInterval = (season: Season, days: number) => {
    const Icon = SEASON_ICONS[season];
    const textClasses = SEASON_TEXT_CLASSES[season];

    return (
      <div className={`${CURRENT_SEASON_ROW_CLASSES} ${SEASON_BACKGROUND_CLASSES[season]}`}>
        <dt className={`${CURRENT_SEASON_TERM_CLASSES} ${textClasses}`}>
          <Icon size={16} aria-hidden />
          {text[season]}
        </dt>
        <dd className={`${VALUE_CLASSES} ${textClasses}`}>
          {everyDays(days)}
          <span className="sr-only">{text.currentSeason}</span>
        </dd>
      </div>
    );
  };

  const otherInterval = (season: Season, days: number) => (
    <div className={ROW_CLASSES}>
      <dt className={TERM_CLASSES}>{text[season]}</dt>
      <dd className={OTHER_SEASON_VALUE_CLASSES}>{everyDays(days)}</dd>
    </div>
  );

  const interval = (season: Season, days: number) =>
    plant.currentSeason === season ? currentInterval(season, days) : otherInterval(season, days);

  return (
    <div className="flex flex-col gap-4">
      <PlantThumbnail photoUrl={photoUrl} size="large" />
      {plant.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {plant.tags.map((tag) => (
            <Fragment key={tag}>{renderTag(tag)}</Fragment>
          ))}
        </div>
      )}
      {plant.description !== null && (
        <p className="text-base break-words whitespace-pre-line">{plant.description}</p>
      )}
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
        {interval('summer', plant.summerIntervalDays)}
        {interval('winter', plant.winterIntervalDays)}
        <div className={ROW_CLASSES}>
          <dt className={TERM_CLASSES}>{text.lastWatered}</dt>
          <dd className={VALUE_CLASSES}>{formatDate(plant.lastWateredOn)}</dd>
        </div>
        <div className={ROW_CLASSES}>
          <dt className={TERM_CLASSES}>{text.nextWatering}</dt>
          <dd className={VALUE_CLASSES}>
            {formatDate(plant.nextWateringOn)}
            <UrgencyLabel urgency={plant.urgency} daysUntil={plant.daysUntil} />
          </dd>
        </div>
      </dl>
    </div>
  );
};
