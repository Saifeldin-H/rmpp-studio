import dayjs from 'dayjs/esm';

import type { BaseDocumentConfig } from '~/lib/base-config';
import type { WithOptionalId } from '~/lib/id-utils';
import { SIDEBAR_LEFT, SIDEBAR_RIGHT } from '~/lib/sidebar-utils';
import { EVENT_DAY_TYPE, DATE_FORMAT as SPECIAL_DATES_DATE_FORMAT, type SpecialDate } from '~/lib/special-dates-utils';
import type { CalendarDataOverrides, ListItem } from '~/templates/calendar/config';

export const CONFIG_VERSION_1 = 'v1';
export const CONFIG_VERSION_2 = 'v2';
export const CONFIG_VERSION_3 = 'v3';
export const CONFIG_VERSION_4 = 'v4';

const LEGACY_SIDEBAR_OFFSET = 31;

type LegacyListItem = string | WithOptionalId<ListItem>;

export interface LegacyConfig
  extends Partial<BaseDocumentConfig>,
    Omit<CalendarDataOverrides, 'habits' | 'todos' | 'specialDates'> {
  version?: string;
  language?: string;
  alwaysOnSidebar?: boolean;
  habits?: LegacyListItem[];
  todos?: LegacyListItem[];
  specialDates?: Record<string, string[]> | WithOptionalId<SpecialDate>[];
}

export function convertConfigToCurrentVersion(config: LegacyConfig): LegacyConfig {
  switch (config.version) {
    case CONFIG_VERSION_1:
      convertFromVersion3(convertFromVersion2(convertFromVersion1(config)));
      break;

    case CONFIG_VERSION_2:
      convertFromVersion3(convertFromVersion2(config));
      break;

    case CONFIG_VERSION_3:
      convertFromVersion3(config);
      break;

    case CONFIG_VERSION_4:
    default:
      break;
  }

  return config;
}

function convertFromVersion1(config: LegacyConfig) {
  if (config.dayItineraries) {
    config.dayItineraries = config.dayItineraries.map((dayItinerary) =>
      Object.assign({ isEnabled: true }, dayItinerary),
    );
  }

  return config;
}

function toListItem(item: LegacyListItem): WithOptionalId<ListItem> {
  return typeof item === 'string' ? { value: item } : item;
}

function convertFromVersion2(config: LegacyConfig) {
  const oldDateKeyFormat = 'DD-MM';
  const oldSpecialDates = (config.specialDates || {}) as Record<string, string[]>;
  const newSpecialDates: WithOptionalId<SpecialDate>[] = [];
  Object.entries(oldSpecialDates).forEach(([dateKey, specialDates]) => {
    const newDateKey = dayjs(dateKey, oldDateKeyFormat).format(SPECIAL_DATES_DATE_FORMAT);
    newSpecialDates.push(
      ...specialDates.map(
        (specialDate): WithOptionalId<SpecialDate> => ({
          date: newDateKey,
          value: specialDate,
          type: EVENT_DAY_TYPE,
        }),
      ),
    );
  });
  config.specialDates = newSpecialDates;

  if (config.habits) {
    config.habits = config.habits.map(toListItem);
  }
  if (config.todos) {
    config.todos = config.todos.map(toListItem);
  }

  return config;
}

function convertFromVersion3(config: LegacyConfig) {
  if (config.alwaysOnSidebar) {
    config.sidebarPosition = config.isLeftHanded ? SIDEBAR_RIGHT : SIDEBAR_LEFT;
    config.sidebarOffset = LEGACY_SIDEBAR_OFFSET;
  }

  return config;
}
