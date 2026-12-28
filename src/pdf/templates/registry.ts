import CalendarPdfDocument from '~/pdf/templates/calendar/document';
import NotebookPdfDocument from '~/pdf/templates/notebook/document';
import { createDefaultCalendarData, getCalendarFileName, normalizeCalendarData } from '~/templates/calendar/config';
import { createDefaultNotebookData, getNotebookFileName, normalizeNotebookData } from '~/templates/notebook/config';
import {
  definePdfTemplate,
  type PdfTemplateEntry,
  TEMPLATE_CALENDAR,
  TEMPLATE_NOTEBOOK,
  type TemplateId,
} from '~/templates/types';

export const PDF_TEMPLATES: Record<TemplateId, PdfTemplateEntry> = {
  [TEMPLATE_CALENDAR]: definePdfTemplate({
    id: TEMPLATE_CALENDAR,
    createDefaultData: createDefaultCalendarData,
    normalizeData: normalizeCalendarData,
    getFileName: getCalendarFileName,
    PdfDocument: CalendarPdfDocument,
  }),
  [TEMPLATE_NOTEBOOK]: definePdfTemplate({
    id: TEMPLATE_NOTEBOOK,
    createDefaultData: createDefaultNotebookData,
    normalizeData: normalizeNotebookData,
    getFileName: getNotebookFileName,
    PdfDocument: NotebookPdfDocument,
  }),
};

export function getPdfTemplate(id: TemplateId): PdfTemplateEntry {
  return PDF_TEMPLATES[id];
}
