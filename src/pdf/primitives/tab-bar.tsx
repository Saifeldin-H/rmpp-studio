import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';

import type { ColorTheme } from '~/lib/color-themes';

export const TAB_BAR_TOP_HEIGHT = 24;
export const TAB_BAR_SIDE_WIDTH = 36;

export type TabPlacement = 'top' | 'side';

export interface TabItem {
  id: string;
  shortCode?: string;
  label: string;
  targetId: string;
  active?: boolean;
}

export interface TabBarProps {
  tabs: TabItem[];
  placement: TabPlacement;
  edge?: 'left' | 'right';
  colorTheme?: ColorTheme;
}

function createStyles(placement: TabPlacement, edge: 'left' | 'right', colorTheme?: ColorTheme) {
  const accent = colorTheme?.accent ?? '#000000';
  const accentText = colorTheme?.accentText ?? '#FFFFFF';
  const accentSoft = colorTheme?.accentSoft ?? '#EEEEEE';
  const border = colorTheme?.border ?? '#000000';
  const borderSubtle = colorTheme?.borderSubtle ?? '#AAAAAA';
  const text = colorTheme?.text ?? '#000000';
  const textMuted = colorTheme?.textMuted ?? '#666666';

  if (placement === 'top') {
    return StyleSheet.create({
      container: {
        flexDirection: 'row',
        height: TAB_BAR_TOP_HEIGHT,
        minHeight: TAB_BAR_TOP_HEIGHT,
        flexGrow: 0,
        flexShrink: 0,
        borderBottom: `1 solid ${border}`,
        backgroundColor: '#FFFFFF',
      },
      tab: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 3,
        textDecoration: 'none',
        borderRight: `0.75 solid ${borderSubtle}`,
        backgroundColor: accentSoft,
        color: text,
      },
      activeTab: {
        backgroundColor: accent,
        color: accentText,
      },
      shortCode: {
        display: 'none',
      },
      activeShortCode: {
        display: 'none',
      },
      shortCodeOnly: {
        fontSize: 8,
        fontWeight: 'bold',
      },
      label: {
        fontSize: 7.5,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        maxLines: 1,
        textOverflow: 'ellipsis',
      },
    });
  }

  return StyleSheet.create({
    container: {
      flexDirection: 'column',
      width: TAB_BAR_SIDE_WIDTH,
      minWidth: TAB_BAR_SIDE_WIDTH,
      flexGrow: 0,
      flexShrink: 0,
      borderLeft: edge === 'right' ? `1 solid ${border}` : 'none',
      borderRight: edge === 'left' ? `1 solid ${border}` : 'none',
      backgroundColor: '#FFFFFF',
    },
    tab: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 2,
      paddingHorizontal: 2,
      textDecoration: 'none',
      borderBottom: `0.75 solid ${borderSubtle}`,
      backgroundColor: accentSoft,
      color: text,
    },
    activeTab: {
      backgroundColor: accent,
      color: accentText,
    },
    shortCode: {
      fontSize: 7,
      fontWeight: 'bold',
      color: textMuted,
      marginBottom: 1,
      maxLines: 1,
    },
    shortCodeOnly: {
      fontSize: 9.5,
      fontWeight: 'bold',
      color: text,
      maxLines: 1,
    },
    activeShortCode: {
      color: accentText,
    },
    label: {
      fontSize: 6.5,
      fontWeight: 'bold',
      textTransform: 'uppercase',
      textAlign: 'center',
      maxLines: 1,
      textOverflow: 'ellipsis',
    },
  });
}

class TabBar extends React.PureComponent<TabBarProps> {
  static defaultProps = {
    edge: 'right' as const,
  };

  render() {
    const { tabs, placement, edge = 'right', colorTheme } = this.props;
    if (tabs.length === 0) {
      return null;
    }

    const styles = createStyles(placement, edge, colorTheme);
    return (
      <View style={styles.container}>
        {tabs.map((tab, index) => {
          const isLast = index === tabs.length - 1;
          const hasLabel = tab.label.trim().length > 0;
          const borderReset =
            placement === 'top'
              ? isLast
                ? { borderRight: 'none' }
                : undefined
              : isLast
                ? { borderBottom: 'none' }
                : undefined;
          return (
            <Link
              key={tab.id}
              src={'#' + tab.targetId}
              style={[styles.tab, ...(tab.active ? [styles.activeTab] : []), ...(borderReset ? [borderReset] : [])]}
            >
              {placement === 'side' ? (
                hasLabel ? (
                  <>
                    {tab.shortCode && (
                      <Text style={[styles.shortCode, ...(tab.active ? [styles.activeShortCode] : [])]}>
                        {tab.shortCode}
                      </Text>
                    )}
                    <Text style={styles.label}>{tab.label}</Text>
                  </>
                ) : (
                  <Text style={[styles.shortCodeOnly, ...(tab.active ? [styles.activeShortCode] : [])]}>
                    {tab.shortCode ?? ''}
                  </Text>
                )
              ) : (
                <Text style={hasLabel ? styles.label : styles.shortCodeOnly}>
                  {hasLabel ? tab.label : (tab.shortCode ?? '')}
                </Text>
              )}
            </Link>
          );
        })}
      </View>
    );
  }
}

export default TabBar;
