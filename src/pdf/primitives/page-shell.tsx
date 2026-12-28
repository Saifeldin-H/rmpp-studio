import { Page, View } from '@react-pdf/renderer';
import React from 'react';

import type { BaseDocumentConfig } from '~/lib/base-config';
import { getColorTheme } from '~/lib/color-themes';
import { getPageSizeInPoints } from '~/lib/device-utils';
import { SIDEBAR_LEFT, SIDEBAR_RIGHT } from '~/lib/sidebar-utils';
import TabBar, { type TabItem, type TabPlacement } from '~/pdf/primitives/tab-bar';
import { pageStyle } from '~/pdf/styles';

export interface PageShellProps {
  id?: string;
  base: BaseDocumentConfig;
  tabs?: TabItem[];
  tabPlacement?: TabPlacement | 'none';
  children: React.ReactNode;
}

function getSideTabEdge(base: BaseDocumentConfig): 'left' | 'right' {
  if (base.sidebarOffset > 0) {
    if (base.sidebarPosition === SIDEBAR_RIGHT) {
      return 'left';
    }
    if (base.sidebarPosition === SIDEBAR_LEFT) {
      return 'right';
    }
  }
  return base.isLeftHanded ? 'left' : 'right';
}

class PageShell extends React.PureComponent<PageShellProps> {
  static defaultProps = {
    tabPlacement: 'top' as TabPlacement | 'none',
  };

  render() {
    const { id, base, tabs, tabPlacement = 'top', children } = this.props;
    const theme = getColorTheme(base.colorTheme);
    const hasTabs = tabPlacement !== 'none' && Boolean(tabs && tabs.length > 0);
    const sideEdge = getSideTabEdge(base);

    const body = <View style={{ flex: 1, flexDirection: 'column', minWidth: 0, minHeight: 0 }}>{children}</View>;

    return (
      <Page id={id} size={getPageSizeInPoints(base)} wrap={false}>
        <View style={pageStyle(base, theme)}>
          {hasTabs && tabPlacement === 'top' ? (
            <>
              <TabBar tabs={tabs ?? []} placement="top" colorTheme={theme} />
              {body}
            </>
          ) : hasTabs && tabPlacement === 'side' ? (
            <View style={{ flex: 1, flexDirection: 'row', minHeight: 0 }}>
              {sideEdge === 'left' ? (
                <>
                  <TabBar tabs={tabs ?? []} placement="side" edge="left" colorTheme={theme} />
                  {body}
                </>
              ) : (
                <>
                  {body}
                  <TabBar tabs={tabs ?? []} placement="side" edge="right" colorTheme={theme} />
                </>
              )}
            </View>
          ) : (
            body
          )}
        </View>
      </Page>
    );
  }
}

export default PageShell;
