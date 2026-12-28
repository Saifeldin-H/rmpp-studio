import type { BaseDocumentConfig } from '~/lib/base-config';
import { getPageSizeInPoints } from '~/lib/device-utils';
import { isHorizontalSidebar } from '~/lib/sidebar-utils';
import type { NotebookData } from '~/templates/notebook/config';

export const INDEX_VERTICAL_OVERHEAD = 82;
export const INDEX_ROW_HEIGHT = 36;
export const TAB_BAR_TOP_HEIGHT_PT = 24;
export const TAB_BAR_SIDE_WIDTH_PT = 36;
export const PREVIEW_MAX_TOPICS = 12;

export interface IndexLayoutMetrics {
  columns: 1 | 2;
  rowsPerColumn: number;
  rowsPerPage: number;
  indexPageCount: number;
  totalPages: number;
}

export function getIndexLayoutMetrics(base: BaseDocumentConfig, data: NotebookData): IndexLayoutMetrics {
  const [, pageHeight] = getPageSizeInPoints(base);
  const vSidebar = isHorizontalSidebar(base.sidebarPosition) ? 0 : base.sidebarOffset;
  const vTab = data.tabPlacement === 'top' ? TAB_BAR_TOP_HEIGHT_PT : 0;
  const contentHeight = Math.max(0, pageHeight - vSidebar - vTab);

  const columns: 1 | 2 =
    data.indexColumns === 1 || data.indexColumns === 2
      ? data.indexColumns
      : base.orientation === 'landscape' && data.sections.length > 10
        ? 2
        : 1;

  const rowsPerColumn = Math.max(4, Math.floor((contentHeight - INDEX_VERTICAL_OVERHEAD) / INDEX_ROW_HEIGHT));
  const rowsPerPage = rowsPerColumn * columns;
  const indexPageCount = data.showIndex ? Math.max(1, Math.ceil(data.sections.length / rowsPerPage)) : 0;
  const totalPages =
    (data.coverStyle !== 'none' ? 1 : 0) +
    indexPageCount +
    data.sections.reduce((sum, section) => sum + section.pageCount, 0);

  return {
    columns,
    rowsPerColumn,
    rowsPerPage,
    indexPageCount,
    totalPages,
  };
}

export function formatTopicNumber(index: number, total: number): string {
  const width = total >= 100 ? 3 : 2;
  return String(index + 1).padStart(width, '0');
}
