import {
  createCalendarPresets,
  createDefaultCalendarData,
  getCalendarFileName,
  normalizeCalendarData,
} from '~/templates/calendar/config';
import CalendarSettingsForm from '~/templates/calendar/settings-form';
import {
  createDefaultNotebookData,
  createNotebookPresets,
  getNotebookFileName,
  getTotalNotebookPages,
  normalizeNotebookData,
} from '~/templates/notebook/config';
import { PREVIEW_MAX_TOPICS } from '~/templates/notebook/layout';
import NotebookSettingsForm from '~/templates/notebook/settings-form';
import {
  defineTemplate,
  TEMPLATE_CALENDAR,
  TEMPLATE_NOTEBOOK,
  type TemplateDefinition,
  type TemplateId,
} from '~/templates/types';

export const TEMPLATES: Record<TemplateId, TemplateDefinition> = {
  [TEMPLATE_CALENDAR]: defineTemplate({
    id: TEMPLATE_CALENDAR,
    label: 'Calendar',
    description:
      'Hyperlinked yearly, monthly, weekly, and daily planner with habits, special dates, and custom itineraries.',
    previewSubtitle: '(only first month is rendered for preview)',
    createDefaultData: createDefaultCalendarData,
    normalizeData: normalizeCalendarData,
    getFileName: getCalendarFileName,
    estimateFullMultiplier: (data) => data.monthCount,
    presets: [],
    SettingsForm: CalendarSettingsForm,
  }),
  [TEMPLATE_NOTEBOOK]: defineTemplate({
    id: TEMPLATE_NOTEBOOK,
    label: 'Notebook',
    description:
      'Minimalist tabbed notebook with a writable cover & index linking straight to clean topic pages using your Page template.',
    previewSubtitle: '(shows cover, index + first page of each topic)',
    createDefaultData: createDefaultNotebookData,
    normalizeData: normalizeNotebookData,
    getFileName: getNotebookFileName,
    estimateFullMultiplier: (data) => {
      const previewPages =
        (data.coverStyle !== 'none' ? 1 : 0) +
        (data.showIndex ? 1 : 0) +
        Math.min(PREVIEW_MAX_TOPICS, data.sections.length);
      return Math.max(1, Math.round(getTotalNotebookPages(data) / Math.max(1, previewPages)));
    },
    presets: [],
    SettingsForm: NotebookSettingsForm,
  }),
};

export function getTemplate(id: TemplateId): TemplateDefinition {
  const base = TEMPLATES[id];
  switch (id) {
    case TEMPLATE_CALENDAR:
      return {
        ...base,
        presets: createCalendarPresets() as TemplateDefinition['presets'],
      };

    case TEMPLATE_NOTEBOOK:
      return {
        ...base,
        presets: createNotebookPresets() as TemplateDefinition['presets'],
      };
  }
}

export function getTemplateList(): TemplateDefinition[] {
  return (Object.keys(TEMPLATES) as TemplateId[]).map((id) => getTemplate(id));
}
