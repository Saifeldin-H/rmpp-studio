import { type ColorThemeId, DEFAULT_COLOR_THEME, normalizeColorTheme } from '~/lib/color-themes';
import {
  getPageProperties,
  getSidebarOffset,
  normalizeOrientation,
  ORIENTATION_PORTRAIT,
  type Orientation,
  type PageProperties,
  REMARKABLE_PAPER_PRO,
} from '~/lib/device-utils';
import {
  AUTOMATIC_SPACING,
  DEFAULT_LINE_HEIGHT_PIXELS,
  DEFAULT_LINE_OPACITY,
  LINED,
  type LineStyleSettings,
  normalizeLineStyle,
} from '~/lib/line-styles';
import { SIDEBAR_LEFT, type SidebarSettings } from '~/lib/sidebar-utils';
import { LATO } from '~/pdf/lib/fonts';

export const DEFAULT_DEVICE = REMARKABLE_PAPER_PRO;

export interface BaseDocumentConfig extends PageProperties, SidebarSettings, LineStyleSettings {
  device: string;
  orientation: Orientation;
  fontFamily: string;
  isLeftHanded: boolean;
  colorTheme: ColorThemeId;
}

const BASE_CONFIG_FIELDS = Object.keys({
  device: true,
  dpi: true,
  pageSize: true,
  orientation: true,
  fontFamily: true,
  isLeftHanded: true,
  sidebarPosition: true,
  sidebarOffset: true,
  colorTheme: true,
  lineStyle: true,
  lineHeightPixels: true,
  lineSpacingPixels: true,
  lineOpacity: true,
} satisfies Record<keyof BaseDocumentConfig, true>) as (keyof BaseDocumentConfig)[];

export function pickBaseConfigFields(object: Partial<BaseDocumentConfig>): Partial<BaseDocumentConfig> {
  return Object.fromEntries(
    BASE_CONFIG_FIELDS.filter((field) => object[field] !== undefined).map((field) => [field, object[field]]),
  ) as Partial<BaseDocumentConfig>;
}

export function getDefaultBaseConfig(): BaseDocumentConfig {
  const { dpi, pageSize } = getPageProperties(DEFAULT_DEVICE);
  return {
    device: DEFAULT_DEVICE,
    dpi,
    pageSize,
    orientation: ORIENTATION_PORTRAIT,
    fontFamily: LATO,
    isLeftHanded: false,
    sidebarPosition: SIDEBAR_LEFT,
    sidebarOffset: getSidebarOffset(DEFAULT_DEVICE),
    colorTheme: DEFAULT_COLOR_THEME,
    lineStyle: LINED,
    lineHeightPixels: DEFAULT_LINE_HEIGHT_PIXELS,
    lineSpacingPixels: AUTOMATIC_SPACING,
    lineOpacity: DEFAULT_LINE_OPACITY,
  };
}

export function createBaseConfig(overrides: Partial<BaseDocumentConfig> = {}): BaseDocumentConfig {
  const base = { ...getDefaultBaseConfig(), ...overrides };
  return {
    ...base,
    orientation: normalizeOrientation(base.orientation),
    colorTheme: normalizeColorTheme(base.colorTheme),
    lineStyle: normalizeLineStyle(base.lineStyle),
  };
}
