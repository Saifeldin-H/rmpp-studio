import dayjs from 'dayjs/esm';
import { t } from 'i18next';

import type { BaseDocumentConfig } from '~/lib/base-config';
import { type Identified, type WithOptionalId, wrapWithId } from '~/lib/id-utils';
import { ITINERARY_ITEM, ITINERARY_LINES, ITINERARY_NEW_PAGE, type ItineraryItem } from '~/lib/itinerary-utils';
import { EVENT_DAY_TYPE, HOLIDAY_DAY_TYPE, type SpecialDate } from '~/lib/special-dates-utils';
import type { TemplatePreset } from '~/templates/types';

export interface ListItem extends Identified {
  value: string;
}

export interface DayItinerary {
  dayOfWeek: number;
  items: ItineraryItem[];
  isEnabled: boolean;
}

export function byDayOfWeek(dayOfWeek: number) {
  return (dayItinerary: Pick<DayItinerary, 'dayOfWeek'>) => dayItinerary.dayOfWeek === dayOfWeek;
}

export interface CalendarData {
  year: number;
  month: number;
  firstDayOfWeek: number;
  monthCount: number;
  weekendDays: number[];
  isYearNotesEnabled: boolean;
  yearNotesItinerary: ItineraryItem[];
  isMonthOverviewEnabled: boolean;
  habits: ListItem[];
  monthItinerary: ItineraryItem[];
  isWeekOverviewEnabled: boolean;
  todos: ListItem[];
  dayItineraries: DayItinerary[];
  isWeekRetrospectiveEnabled: boolean;
  weekRetrospectiveItinerary: ItineraryItem[];
  specialDates: SpecialDate[];
}

export type CalendarListField =
  | 'habits'
  | 'todos'
  | 'yearNotesItinerary'
  | 'monthItinerary'
  | 'weekRetrospectiveItinerary'
  | 'specialDates';

interface DayItineraryInput extends Omit<DayItinerary, 'items'> {
  items: WithOptionalId<ItineraryItem>[];
}

export type CalendarDataInput = Omit<CalendarData, CalendarListField | 'dayItineraries'> & {
  [F in CalendarListField]: WithOptionalId<CalendarData[F][number]>[];
} & {
  dayItineraries: DayItineraryInput[];
};

export type CalendarDataOverrides = Partial<CalendarDataInput>;

export interface CalendarPdfConfig extends BaseDocumentConfig, CalendarData {
  isPreview?: boolean;
}

const CALENDAR_DATA_FIELDS = Object.keys({
  year: true,
  month: true,
  firstDayOfWeek: true,
  monthCount: true,
  weekendDays: true,
  isYearNotesEnabled: true,
  yearNotesItinerary: true,
  isMonthOverviewEnabled: true,
  habits: true,
  monthItinerary: true,
  isWeekOverviewEnabled: true,
  todos: true,
  dayItineraries: true,
  isWeekRetrospectiveEnabled: true,
  weekRetrospectiveItinerary: true,
  specialDates: true,
} satisfies Record<keyof CalendarData, true>) as (keyof CalendarData)[];

export function pickCalendarDataFields(object: Partial<CalendarData>): Partial<CalendarData> {
  return Object.fromEntries(
    CALENDAR_DATA_FIELDS.filter((field) => object[field] !== undefined).map((field) => [field, object[field]]),
  ) as Partial<CalendarData>;
}

function withIds<T extends Identified>(items: WithOptionalId<T>[]): T[] {
  return items.map((item) => wrapWithId<T>(item));
}

function getDefaultCalendarDataInput(): CalendarDataInput {
  const firstDayOfWeek = dayjs.localeData().firstDayOfWeek();

  let dayOfWeek = firstDayOfWeek;
  const dayItineraries = [...Array(7).keys()].map(() => {
    const itinerary: DayItineraryInput = {
      dayOfWeek,
      items: [{ type: ITINERARY_LINES, value: 50 }],
      isEnabled: true,
    };
    dayOfWeek = ++dayOfWeek % 7;
    return itinerary;
  });

  return {
    year: dayjs().year(),
    month: 0,
    firstDayOfWeek,
    weekendDays: [0, 6],
    monthCount: 12,
    isYearNotesEnabled: true,
    yearNotesItinerary: [
      {
        type: ITINERARY_LINES,
        value: 50,
      },
    ],
    isMonthOverviewEnabled: true,
    habits: [
      { value: t('habits.example1', { ns: 'config' }) },
      { value: t('habits.example2', { ns: 'config' }) },
      { value: t('habits.example3', { ns: 'config' }) },
      { value: t('habits.example4', { ns: 'config' }) },
    ],
    monthItinerary: [
      {
        type: ITINERARY_ITEM,
        value: t('month.goal', { ns: 'config' }),
      },
      {
        type: ITINERARY_LINES,
        value: 2,
      },
      {
        type: ITINERARY_ITEM,
        value: t('month.notes', { ns: 'config' }),
      },
      {
        type: ITINERARY_LINES,
        value: 50,
      },
    ],
    isWeekOverviewEnabled: true,
    todos: [{ value: t('todos.example1', { ns: 'config' }) }, { value: t('todos.example2', { ns: 'config' }) }],
    dayItineraries,
    isWeekRetrospectiveEnabled: true,
    weekRetrospectiveItinerary: [
      {
        type: ITINERARY_LINES,
        value: 50,
      },
    ],
    specialDates: [
      {
        date: '01-01',
        value: t('special-dates.example1', { ns: 'config' }),
        type: HOLIDAY_DAY_TYPE,
      },
      {
        date: '01-01',
        value: t('special-dates.example2', { ns: 'config' }),
        type: HOLIDAY_DAY_TYPE,
      },
      {
        date: '01-03',
        value: t('special-dates.example3', { ns: 'config' }),
        type: HOLIDAY_DAY_TYPE,
      },
      {
        date: '01-13',
        value: t('special-dates.example4', { ns: 'config' }),
        type: EVENT_DAY_TYPE,
      },
      {
        date: '01-13',
        value: t('special-dates.example5', { ns: 'config' }),
        type: HOLIDAY_DAY_TYPE,
      },
      {
        date: '01-14',
        value: t('special-dates.example6', { ns: 'config' }),
        type: EVENT_DAY_TYPE,
      },
    ],
  };
}

export function createCalendarData(overrides: CalendarDataOverrides = {}): CalendarData {
  const data = { ...getDefaultCalendarDataInput(), ...overrides };
  return {
    ...data,
    habits: withIds<ListItem>(data.habits),
    todos: withIds<ListItem>(data.todos),
    yearNotesItinerary: withIds<ItineraryItem>(data.yearNotesItinerary),
    monthItinerary: withIds<ItineraryItem>(data.monthItinerary),
    weekRetrospectiveItinerary: withIds<ItineraryItem>(data.weekRetrospectiveItinerary),
    specialDates: withIds<SpecialDate>(data.specialDates),
    dayItineraries: data.dayItineraries.map((dayItinerary) => ({
      ...dayItinerary,
      items: withIds<ItineraryItem>(dayItinerary.items),
    })),
  };
}

export function normalizeCalendarData(raw: unknown): CalendarData {
  if (!raw || typeof raw !== 'object') {
    return createCalendarData();
  }
  const source = raw as Record<string, unknown>;
  const overrides: CalendarDataOverrides = {};
  for (const field of CALENDAR_DATA_FIELDS) {
    if (source[field] !== undefined) {
      (overrides as Record<string, unknown>)[field] = source[field];
    }
  }
  return createCalendarData(overrides);
}

export function createDefaultCalendarData(): CalendarData {
  return createCalendarData();
}

export function toCalendarPdfConfig(
  base: BaseDocumentConfig,
  data: CalendarData,
  isPreview?: boolean,
): CalendarPdfConfig {
  return {
    ...base,
    ...data,
    isPreview,
  };
}

export function getQuarterLabel(year: number, month: number, monthCount: number): string | null {
  if (monthCount === 3 && month % 3 === 0) {
    return `Q${month / 3 + 1} ${year}`;
  }
  return null;
}

export function getCalendarFileName(data: CalendarData): string {
  if (data.monthCount === 1) {
    const slug = dayjs.utc({ year: data.year, month: data.month, day: 1 }).format('YYYY-MM-MMMM').toLowerCase();
    return `${slug}-journal.pdf`;
  }
  if (data.monthCount === 3) {
    if (data.month % 3 === 0) {
      return `${data.year}-q${data.month / 3 + 1}-journal.pdf`;
    }
    const slug = dayjs.utc({ year: data.year, month: data.month, day: 1 }).format('YYYY-MM');
    return `${slug}-quarter-journal.pdf`;
  }
  return `recalendar-${data.year}.pdf`;
}

function generateAdvancedDayItems(dayOfWeek: number): WithOptionalId<ItineraryItem>[] {
  const items: WithOptionalId<ItineraryItem>[] = [];
  for (let i = 8; i <= 20; i += 2) {
    items.push({
      type: ITINERARY_ITEM,
      value: i.toString().padStart(2, '0') + ':00',
    });
    items.push({ type: ITINERARY_LINES, value: 2 });
  }

  items.push({ type: ITINERARY_LINES, value: 20 });

  if (dayOfWeek === 1) {
    items.push({ type: ITINERARY_NEW_PAGE, value: '' });
    items.push({
      type: ITINERARY_ITEM,
      value: t('templates.advanced.day.monday', {
        ns: 'config',
      }),
    });
    items.push({ type: ITINERARY_LINES, value: 50 });
  }

  return items;
}

export function createCalendarPresets(): TemplatePreset<CalendarData>[] {
  return [
    {
      id: 'basic',
      label: t('configuration.selector.template.basic.label', { ns: 'app' }),
      description: t('configuration.selector.template.basic.description', { ns: 'app' }),
      variant: 'info',
      createData: () => createCalendarData(),
    },
    {
      id: 'advanced',
      label: t('configuration.selector.template.advanced.label', { ns: 'app' }),
      description: t('configuration.selector.template.advanced.description', { ns: 'app' }),
      variant: 'primary',
      createData: () => {
        let dayOfWeek = dayjs.localeData().firstDayOfWeek();
        const dayItineraries = [...Array(7).keys()].map(() => {
          const itinerary = {
            dayOfWeek,
            items: generateAdvancedDayItems(dayOfWeek),
            isEnabled: true,
          };
          dayOfWeek = ++dayOfWeek % 7;
          return itinerary;
        });
        return createCalendarData({
          dayItineraries,
          weekRetrospectiveItinerary: [
            {
              type: ITINERARY_ITEM,
              value: t('templates.advanced.retrospective.wins', { ns: 'config' }),
            },
            { type: ITINERARY_LINES, value: 7 },
            {
              type: ITINERARY_ITEM,
              value: t('templates.advanced.retrospective.discoveries', { ns: 'config' }),
            },
            { type: ITINERARY_LINES, value: 7 },
            {
              type: ITINERARY_ITEM,
              value: t('templates.advanced.retrospective.fails', { ns: 'config' }),
            },
            { type: ITINERARY_LINES, value: 15 },
          ],
        });
      },
    },
    {
      id: 'blank',
      label: t('configuration.selector.template.blank.label', { ns: 'app' }),
      description: t('configuration.selector.template.blank.description', { ns: 'app' }),
      variant: 'secondary',
      createData: () => {
        let dayOfWeek = dayjs.localeData().firstDayOfWeek();
        return createCalendarData({
          specialDates: [],
          yearNotesItinerary: [],
          habits: [],
          monthItinerary: [],
          todos: [],
          dayItineraries: [...Array(7).keys()].map(() => {
            const itinerary = { dayOfWeek, items: [], isEnabled: true };
            dayOfWeek = ++dayOfWeek % 7;
            return itinerary;
          }),
          weekRetrospectiveItinerary: [],
        });
      },
    },
    {
      id: 'minimalistic',
      label: t('configuration.selector.template.minimalistic.label', { ns: 'app' }),
      description: t('configuration.selector.template.minimalistic.description', { ns: 'app' }),
      variant: 'dark',
      createData: () => {
        let dayOfWeek = dayjs.localeData().firstDayOfWeek();
        return createCalendarData({
          specialDates: [],
          isYearNotesEnabled: false,
          yearNotesItinerary: [],
          habits: [],
          isMonthOverviewEnabled: false,
          monthItinerary: [],
          isWeekOverviewEnabled: true,
          todos: [],
          dayItineraries: [...Array(7).keys()].map(() => {
            const itinerary = { dayOfWeek, items: [], isEnabled: false };
            dayOfWeek = ++dayOfWeek % 7;
            return itinerary;
          }),
          isWeekRetrospectiveEnabled: false,
          weekRetrospectiveItinerary: [],
        });
      },
    },
    {
      id: 'month-journal',
      label: 'Month journal',
      description:
        'Single-month journal with month overview, habit tracker, weekly overviews, daily pages, and retrospectives.',
      variant: 'success',
      createData: () => {
        const now = dayjs();
        return createCalendarData({
          year: now.year(),
          month: now.month(),
          monthCount: 1,
          isYearNotesEnabled: false,
          isMonthOverviewEnabled: true,
          isWeekOverviewEnabled: true,
          isWeekRetrospectiveEnabled: true,
          specialDates: [],
        });
      },
    },
    {
      id: 'quarter-journal',
      label: 'Quarter journal',
      description:
        '3-month quarterly journal with quarter overview, notes, monthly habit trackers, weekly overviews, daily pages, and retrospectives.',
      variant: 'outline-primary',
      createData: () => {
        const now = dayjs();
        return createCalendarData({
          year: now.year(),
          month: Math.floor(now.month() / 3) * 3,
          monthCount: 3,
          isYearNotesEnabled: true,
          isMonthOverviewEnabled: true,
          isWeekOverviewEnabled: true,
          isWeekRetrospectiveEnabled: true,
          specialDates: [],
        });
      },
    },
  ];
}
