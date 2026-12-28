import type React from 'react';

import type { BaseDocumentConfig } from '~/lib/base-config';

export const TEMPLATE_CALENDAR = 'calendar';
export const TEMPLATE_NOTEBOOK = 'notebook';

export const TEMPLATE_IDS = [TEMPLATE_CALENDAR, TEMPLATE_NOTEBOOK] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === 'string' && (TEMPLATE_IDS as readonly string[]).includes(value);
}

export interface PdfDocumentProps<TData> {
  base: BaseDocumentConfig;
  data: TData;
  isPreview: boolean;
}

export interface PdfTemplateEntry<TData = unknown> {
  id: TemplateId;
  createDefaultData: () => TData;
  normalizeData: (raw: unknown) => TData;
  getFileName: (data: TData, base: BaseDocumentConfig) => string;
  PdfDocument: React.ComponentType<PdfDocumentProps<TData>>;
}

export interface TemplatePreset<TData> {
  id: string;
  label: string;
  description: string;
  variant?: string;
  createData: () => TData;
}

export interface TemplateSettingsFormProps<TData> {
  base: BaseDocumentConfig;
  data: TData;
  onChange: (updater: (prev: TData) => TData) => void;
}

export interface TemplateDefinition<TData = unknown> {
  id: TemplateId;
  label: string;
  description: string;
  previewSubtitle: string;
  createDefaultData: () => TData;
  normalizeData: (raw: unknown) => TData;
  getFileName: (data: TData, base: BaseDocumentConfig) => string;
  estimateFullMultiplier: (data: TData) => number;
  presets: TemplatePreset<TData>[];
  SettingsForm: React.ComponentType<TemplateSettingsFormProps<TData>>;
}

export function definePdfTemplate<TData>(entry: PdfTemplateEntry<TData>): PdfTemplateEntry {
  return entry as unknown as PdfTemplateEntry;
}

export function defineTemplate<TData>(definition: TemplateDefinition<TData>): TemplateDefinition {
  return definition as unknown as TemplateDefinition;
}
