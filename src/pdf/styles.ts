import type { Styles } from '@react-pdf/renderer';

import type { BaseDocumentConfig } from '~/lib/base-config';
import type { ColorTheme } from '~/lib/color-themes';
import { getPageSizeInPoints } from '~/lib/device-utils';
import {
  isHorizontalSidebar,
  SIDEBAR_BOTTOM,
  SIDEBAR_LEFT,
  SIDEBAR_RIGHT,
  SIDEBAR_TOP,
  type SidebarSettings,
} from '~/lib/sidebar-utils';

export type Style = Styles[string];

export function defineStyles<K extends string>(styles: Record<K, Style>) {
  return styles;
}

export function sidebarPadding({ sidebarPosition, sidebarOffset }: SidebarSettings) {
  return {
    paddingLeft: sidebarPosition === SIDEBAR_LEFT ? sidebarOffset : 0,
    paddingRight: sidebarPosition === SIDEBAR_RIGHT ? sidebarOffset : 0,
    paddingTop: sidebarPosition === SIDEBAR_TOP ? sidebarOffset : 0,
    paddingBottom: sidebarPosition === SIDEBAR_BOTTOM ? sidebarOffset : 0,
  };
}

export function pageStyle(config: SidebarSettings, theme?: ColorTheme): Style {
  return {
    flex: 1,
    width: '100%',
    height: '100%',
    flexGrow: 1,
    flexDirection: 'column',
    color: theme?.text ?? '#000000',
    backgroundColor: '#FFFFFF',
    ...sidebarPadding(config),
  };
}

export function contentStyle(theme?: ColorTheme): Style {
  return {
    flex: 1,
    flexGrow: 1,
    borderTop: `1 solid ${theme?.border ?? 'black'}`,
  };
}

export const content: Style = contentStyle();

export function getContentDimensions(
  base: BaseDocumentConfig,
  tabBar?: { placement: 'top' | 'side'; size: number },
): { pageWidth: number; pageHeight: number; contentWidth: number; contentHeight: number } {
  const [pageWidth, pageHeight] = getPageSizeInPoints(base);
  const hSidebar = isHorizontalSidebar(base.sidebarPosition) ? base.sidebarOffset : 0;
  const vSidebar = isHorizontalSidebar(base.sidebarPosition) ? 0 : base.sidebarOffset;
  const hTab = tabBar?.placement === 'side' ? tabBar.size : 0;
  const vTab = tabBar?.placement === 'top' ? tabBar.size : 0;
  return {
    pageWidth,
    pageHeight,
    contentWidth: Math.max(0, pageWidth - hSidebar - hTab),
    contentHeight: Math.max(0, pageHeight - vSidebar - vTab),
  };
}
