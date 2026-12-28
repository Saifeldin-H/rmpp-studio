import { BLANK, DOT_GRID, GRID, LINED, type LineStyle } from '~/lib/line-styles';

export const PAGE_LAYOUT_INHERIT = 'inherit';
export const PAGE_LAYOUT_CORNELL = 'cornell';
export const PAGE_LAYOUT_CHECKLIST = 'checklist';

export const PAGE_LAYOUTS = [LINED, GRID, DOT_GRID, BLANK, PAGE_LAYOUT_CORNELL, PAGE_LAYOUT_CHECKLIST] as const;

export type PageLayout = (typeof PAGE_LAYOUTS)[number];

export const SECTION_LAYOUTS = [PAGE_LAYOUT_INHERIT, ...PAGE_LAYOUTS] as const;

export type SectionLayout = (typeof SECTION_LAYOUTS)[number];

export const PAGE_LAYOUT_LABELS: Record<PageLayout, string> = {
  [LINED]: 'Lined',
  [GRID]: 'Grid',
  [DOT_GRID]: 'Dot grid',
  [BLANK]: 'Blank',
  [PAGE_LAYOUT_CORNELL]: 'Cornell notes',
  [PAGE_LAYOUT_CHECKLIST]: 'Checklist',
};

export const SECTION_LAYOUT_LABELS: Record<SectionLayout, string> = {
  [PAGE_LAYOUT_INHERIT]: 'Use page template',
  ...PAGE_LAYOUT_LABELS,
};

export function isPageLayout(value: unknown): value is PageLayout {
  return (PAGE_LAYOUTS as readonly unknown[]).includes(value);
}

export function normalizePageLayout(value: unknown): PageLayout {
  return isPageLayout(value) ? value : LINED;
}

export function isSectionLayout(value: unknown): value is SectionLayout {
  return (SECTION_LAYOUTS as readonly unknown[]).includes(value);
}

export function normalizeSectionLayout(value: unknown): SectionLayout {
  return isSectionLayout(value) ? value : PAGE_LAYOUT_INHERIT;
}

export function resolveSectionLayout(layout: SectionLayout, defaultLineStyle: LineStyle): PageLayout {
  return layout === PAGE_LAYOUT_INHERIT ? defaultLineStyle : layout;
}
