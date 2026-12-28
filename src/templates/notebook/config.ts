import { type Identified, type WithOptionalId, wrapWithId } from '~/lib/id-utils';
import { BLANK, DOT_GRID, GRID, LINED } from '~/lib/line-styles';
import {
  normalizeSectionLayout,
  PAGE_LAYOUT_CHECKLIST,
  PAGE_LAYOUT_CORNELL,
  PAGE_LAYOUT_INHERIT,
  type SectionLayout,
} from '~/lib/page-layouts';
import type { TemplatePreset } from '~/templates/types';

export const NOTEBOOK_TAB_PLACEMENTS = ['side', 'top', 'none'] as const;
export type NotebookTabPlacement = (typeof NOTEBOOK_TAB_PLACEMENTS)[number];

export const NOTEBOOK_COVER_STYLES = ['minimal', 'blank', 'none'] as const;
export type NotebookCoverStyle = (typeof NOTEBOOK_COVER_STYLES)[number];

export const NOTEBOOK_INDEX_COLUMNS = ['auto', 1, 2] as const;
export type NotebookIndexColumns = (typeof NOTEBOOK_INDEX_COLUMNS)[number];

export const MIN_NOTEBOOK_SECTIONS = 1;
export const MAX_TABBED_SECTIONS = 12;
export const MAX_INDEX_ONLY_SECTIONS = 120;
export const MIN_SECTION_PAGES = 1;
export const MAX_SECTION_PAGES = 100;

export function getMaxNotebookSections(tabPlacement: NotebookTabPlacement) {
  return tabPlacement === 'none' ? MAX_INDEX_ONLY_SECTIONS : MAX_TABBED_SECTIONS;
}

export interface NotebookSection extends Identified {
  title: string;
  shortLabel: string;
  pageCount: number;
  layout: SectionLayout;
}

export interface NotebookData {
  title: string;
  subtitle: string;
  coverStyle: NotebookCoverStyle;
  showIndex: boolean;
  indexColumns: NotebookIndexColumns;
  tabPlacement: NotebookTabPlacement;
  showSectionHeader: boolean;
  showPageNumbers: boolean;
  sections: NotebookSection[];
}

export interface NotebookDataInput extends Omit<NotebookData, 'sections'> {
  sections: WithOptionalId<NotebookSection>[];
}

function isTabPlacement(value: unknown): value is NotebookTabPlacement {
  return (NOTEBOOK_TAB_PLACEMENTS as readonly unknown[]).includes(value);
}

function normalizeTabPlacement(value: unknown): NotebookTabPlacement {
  return isTabPlacement(value) ? value : 'side';
}

function isCoverStyle(value: unknown): value is NotebookCoverStyle {
  return (NOTEBOOK_COVER_STYLES as readonly unknown[]).includes(value);
}

function normalizeCoverStyle(value: unknown): NotebookCoverStyle {
  return isCoverStyle(value) ? value : 'minimal';
}

function normalizeIndexColumns(value: unknown): NotebookIndexColumns {
  if (value === 1 || value === 2 || value === 'auto') {
    return value;
  }
  return 'auto';
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function getSectionTabLabel(section: Pick<NotebookSection, 'title' | 'shortLabel'>): string {
  const short = section.shortLabel.trim();
  if (short.length > 0) {
    return short;
  }
  const firstWord = section.title.trim().split(/\s+/)[0] ?? '';
  return firstWord.slice(0, 6);
}

export function getTotalNotebookPages(data: NotebookData): number {
  return (
    (data.coverStyle !== 'none' ? 1 : 0) +
    (data.showIndex ? 1 : 0) +
    data.sections.reduce((sum, section) => sum + section.pageCount, 0)
  );
}

export function getNotebookFileName(data: NotebookData): string {
  const slug = data.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'rmpp-notebook'}.pdf`;
}

export function createUntitledSections(
  count: number,
  pageCount: number,
  layout: SectionLayout = PAGE_LAYOUT_INHERIT,
): WithOptionalId<NotebookSection>[] {
  return Array.from(
    { length: count },
    (): WithOptionalId<NotebookSection> => ({
      title: '',
      shortLabel: '',
      pageCount,
      layout,
    }),
  );
}

export function resizeNotebookSections(
  sections: NotebookSection[],
  targetCount: number,
  defaultPageCount: number,
  maxSections: number = MAX_INDEX_ONLY_SECTIONS,
): NotebookSection[] {
  const clamped = Math.max(MIN_NOTEBOOK_SECTIONS, Math.min(maxSections, Math.round(targetCount)));
  if (clamped <= sections.length) {
    return sections.slice(0, clamped);
  }
  const extras = createUntitledSections(clamped - sections.length, defaultPageCount, PAGE_LAYOUT_INHERIT).map(
    (section) => wrapWithId<NotebookSection>(section),
  );
  return [...sections, ...extras];
}

function getDefaultNotebookDataInput(): NotebookDataInput {
  return {
    title: '',
    subtitle: '',
    coverStyle: 'minimal',
    showIndex: true,
    indexColumns: 'auto',
    tabPlacement: 'side',
    showSectionHeader: true,
    showPageNumbers: true,
    sections: createUntitledSections(8, 10, PAGE_LAYOUT_INHERIT),
  };
}

export function createNotebookData(overrides: Partial<NotebookDataInput> = {}): NotebookData {
  const input = { ...getDefaultNotebookDataInput(), ...overrides };
  const rawSections = input.sections.length > 0 ? input.sections : createUntitledSections(8, 10, PAGE_LAYOUT_INHERIT);
  let tabPlacement = normalizeTabPlacement(input.tabPlacement);
  if (rawSections.length > MAX_TABBED_SECTIONS) {
    tabPlacement = 'none';
  }
  const sections = rawSections.slice(0, MAX_INDEX_ONLY_SECTIONS).map((section) =>
    wrapWithId<NotebookSection>({
      ...(section.id ? { id: section.id } : {}),
      title: section.title ?? '',
      shortLabel: section.shortLabel ?? '',
      pageCount: clampInt(section.pageCount, MIN_SECTION_PAGES, MAX_SECTION_PAGES, 10),
      layout: normalizeSectionLayout(section.layout),
    }),
  );

  return {
    title: input.title,
    subtitle: input.subtitle,
    coverStyle: normalizeCoverStyle(input.coverStyle),
    showIndex: Boolean(input.showIndex),
    indexColumns: normalizeIndexColumns(input.indexColumns),
    tabPlacement,
    showSectionHeader: Boolean(input.showSectionHeader),
    showPageNumbers: Boolean(input.showPageNumbers),
    sections,
  };
}

export function createDefaultNotebookData(): NotebookData {
  return createNotebookData();
}

export function normalizeNotebookData(raw: unknown): NotebookData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultNotebookData();
  }

  const record = raw as Record<string, unknown>;
  const legacyShowCoverIndex = typeof record.showCoverIndex === 'boolean' ? record.showCoverIndex : undefined;

  const sections = Array.isArray(record.sections)
    ? record.sections
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map(
          (item): WithOptionalId<NotebookSection> => ({
            ...(typeof item.id === 'string' && item.id.length > 0 ? { id: item.id } : {}),
            title: typeof item.title === 'string' ? item.title : '',
            shortLabel: typeof item.shortLabel === 'string' ? item.shortLabel : '',
            pageCount: clampInt(item.pageCount, MIN_SECTION_PAGES, MAX_SECTION_PAGES, 10),
            layout: normalizeSectionLayout(item.layout),
          }),
        )
    : undefined;

  return createNotebookData({
    title: typeof record.title === 'string' ? record.title : '',
    subtitle: typeof record.subtitle === 'string' ? record.subtitle : '',
    coverStyle: isCoverStyle(record.coverStyle)
      ? record.coverStyle
      : legacyShowCoverIndex === false
        ? 'none'
        : 'minimal',
    showIndex:
      typeof record.showIndex === 'boolean'
        ? record.showIndex
        : legacyShowCoverIndex !== undefined
          ? legacyShowCoverIndex
          : true,
    indexColumns: normalizeIndexColumns(record.indexColumns),
    tabPlacement: normalizeTabPlacement(record.tabPlacement),
    showSectionHeader: typeof record.showSectionHeader === 'boolean' ? record.showSectionHeader : true,
    showPageNumbers: typeof record.showPageNumbers === 'boolean' ? record.showPageNumbers : true,
    sections,
  });
}

export function createNotebookPresets(): TemplatePreset<NotebookData>[] {
  return [
    {
      id: 'blank-8-tab',
      label: 'Blank 8-Tab',
      description: '8 untitled topics (10 pages each) using your Page template, side tabs, and writable Index.',
      variant: 'info',
      createData: () => createDefaultNotebookData(),
    },
    {
      id: 'research-60',
      label: 'Research / Concepts (60)',
      description:
        '60 untitled topics (2 pages each) with Index-only navigation (2 columns across 2 Index pages) for thesis notes.',
      variant: 'primary',
      createData: () =>
        createNotebookData({
          tabPlacement: 'none',
          indexColumns: 2,
          coverStyle: 'minimal',
          sections: createUntitledSections(60, 2, PAGE_LAYOUT_INHERIT),
        }),
    },
    {
      id: 'large-index-100',
      label: 'Large Index (100)',
      description:
        '100 untitled topics (1 page each, expand on Paper Pro with Add Page) with multi-page 2-column Index.',
      variant: 'dark',
      createData: () =>
        createNotebookData({
          tabPlacement: 'none',
          indexColumns: 2,
          coverStyle: 'minimal',
          sections: createUntitledSections(100, 1, PAGE_LAYOUT_INHERIT),
        }),
    },
    {
      id: 'all-in-one',
      label: 'All-in-One Hub',
      description: '6 pre-labeled sections showcasing every layout (Dot Grid, Cornell, Checklist, Grid, Lined, Blank).',
      variant: 'secondary',
      createData: () =>
        createNotebookData({
          title: 'Paper Pro Notebook',
          subtitle: 'Tabbed workspace & reference hub',
          sections: [
            { title: 'Quick Notes', shortLabel: 'Notes', pageCount: 10, layout: DOT_GRID },
            { title: 'Meetings', shortLabel: 'Meet', pageCount: 10, layout: PAGE_LAYOUT_CORNELL },
            { title: 'Action Items', shortLabel: 'Tasks', pageCount: 10, layout: PAGE_LAYOUT_CHECKLIST },
            { title: 'Projects', shortLabel: 'Proj', pageCount: 10, layout: GRID },
            { title: 'Reading Notes', shortLabel: 'Read', pageCount: 10, layout: LINED },
            { title: 'Sketchpad', shortLabel: 'Draw', pageCount: 10, layout: BLANK },
          ],
        }),
    },
  ];
}
