import { type BaseDocumentConfig, createBaseConfig, pickBaseConfigFields } from '~/lib/base-config';
import { GRAYSCALE_THEME } from '~/lib/color-themes';
import { convertConfigToCurrentVersion, type LegacyConfig } from '~/lib/config-compat';
import { ORIENTATION_PORTRAIT } from '~/lib/device-utils';
import { normalizeCalendarData } from '~/templates/calendar/config';
import { normalizeNotebookData } from '~/templates/notebook/config';
import { isTemplateId, TEMPLATE_CALENDAR, TEMPLATE_NOTEBOOK, type TemplateId } from '~/templates/types';

export const CONFIG_FILE = 'config.json';
export const CONFIG_VERSION_5 = 'v5';
export const CONFIG_CURRENT_VERSION = CONFIG_VERSION_5;

export interface SavedDocumentConfig<TData = unknown> {
  version: typeof CONFIG_VERSION_5;
  templateId: TemplateId;
  language?: string;
  base: BaseDocumentConfig;
  data: TData;
}

export type DataNormalizer = (templateId: TemplateId, raw: unknown) => unknown;

function defaultNormalizeData(templateId: TemplateId, raw: unknown): unknown {
  switch (templateId) {
    case TEMPLATE_CALENDAR:
      return normalizeCalendarData(raw);

    case TEMPLATE_NOTEBOOK:
      return normalizeNotebookData(raw);
  }
}

export function parseSavedConfig(
  raw: unknown,
  normalizeData: DataNormalizer = defaultNormalizeData,
): SavedDocumentConfig {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid config payload');
  }

  const record = raw as Record<string, unknown>;
  if (record.version === CONFIG_VERSION_5 && isTemplateId(record.templateId)) {
    const baseOverrides =
      record.base && typeof record.base === 'object' ? (record.base as Partial<BaseDocumentConfig>) : {};
    return {
      version: CONFIG_VERSION_5,
      templateId: record.templateId,
      language: typeof record.language === 'string' ? record.language : undefined,
      base: createBaseConfig(baseOverrides),
      data: normalizeData(record.templateId, record.data),
    };
  }

  // Legacy recalendar.js v1-v4 config -> migrate into v5 calendar envelope
  // Preserve legacy sidebar offset (0 if unset) and Classic Grayscale ink.
  const migrated = convertConfigToCurrentVersion({ ...(record as LegacyConfig) });
  const baseFields = pickBaseConfigFields(migrated);
  return {
    version: CONFIG_VERSION_5,
    templateId: TEMPLATE_CALENDAR,
    language: typeof migrated.language === 'string' ? migrated.language : undefined,
    base: createBaseConfig({
      ...baseFields,
      orientation: ORIENTATION_PORTRAIT,
      colorTheme: GRAYSCALE_THEME,
      sidebarOffset: migrated.sidebarOffset ?? 0,
    }),
    data: normalizeData(TEMPLATE_CALENDAR, migrated),
  };
}
