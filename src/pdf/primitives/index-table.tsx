import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';

import type { ColorTheme } from '~/lib/color-themes';

export interface IndexTableRow {
  id: string;
  indexLabel?: string;
  title: string;
  subtitle?: string;
  meta?: string;
  targetId: string;
}

export interface IndexTableProps {
  title?: string;
  rows: IndexTableRow[];
  columns?: 1 | 2;
  colorTheme?: ColorTheme;
}

function createStyles(columns: 1 | 2, colorTheme?: ColorTheme) {
  const accent = colorTheme?.accent ?? '#000000';
  const accentText = colorTheme?.accentText ?? '#FFFFFF';
  const border = colorTheme?.border ?? '#000000';
  const borderSubtle = colorTheme?.borderSubtle ?? '#AAAAAA';
  const text = colorTheme?.text ?? '#000000';
  const textMuted = colorTheme?.textMuted ?? '#666666';

  return StyleSheet.create({
    container: {
      flexDirection: 'column',
      width: '100%',
    },
    sectionTitle: {
      fontSize: 10,
      fontWeight: 'bold',
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      color: accent,
      borderBottom: `1 solid ${border}`,
      paddingBottom: 4,
      marginBottom: 4,
    },
    grid: {
      flexDirection: columns === 2 ? 'row' : 'column',
      flexWrap: columns === 2 ? 'wrap' : 'nowrap',
    },
    rowWrapper: {
      width: columns === 2 ? '50%' : '100%',
      paddingRight: columns === 2 ? 8 : 0,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 28,
      paddingVertical: 5,
      paddingHorizontal: 6,
      borderBottom: `0.75 solid ${borderSubtle}`,
      textDecoration: 'none',
      color: text,
    },
    badge: {
      minWidth: 20,
      height: 18,
      borderRadius: 2,
      backgroundColor: accent,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 4,
      marginRight: 8,
    },
    badgeText: {
      fontSize: 8,
      fontWeight: 'bold',
      color: accentText,
    },
    content: {
      flex: 1,
      flexDirection: 'column',
      minWidth: 0,
    },
    title: {
      fontSize: 11,
      fontWeight: 'bold',
      color: text,
      maxLines: 1,
      textOverflow: 'ellipsis',
    },
    subtitle: {
      fontSize: 8,
      color: textMuted,
      marginTop: 1,
      maxLines: 1,
      textOverflow: 'ellipsis',
    },
    meta: {
      fontSize: 9,
      color: textMuted,
      marginLeft: 8,
      flexShrink: 0,
    },
  });
}

class IndexTable extends React.PureComponent<IndexTableProps> {
  static defaultProps = {
    columns: 1 as const,
  };

  render() {
    const { title, rows, columns = 1, colorTheme } = this.props;
    const styles = createStyles(columns, colorTheme);

    return (
      <View style={styles.container}>
        {title && <Text style={styles.sectionTitle}>{title}</Text>}
        <View style={styles.grid}>
          {rows.map((row) => (
            <View key={row.id} style={styles.rowWrapper}>
              <Link src={'#' + row.targetId} style={styles.row}>
                {row.indexLabel && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{row.indexLabel}</Text>
                  </View>
                )}
                <View style={styles.content}>
                  <Text style={styles.title}>{row.title}</Text>
                  {row.subtitle && <Text style={styles.subtitle}>{row.subtitle}</Text>}
                </View>
                {row.meta && <Text style={styles.meta}>{row.meta}</Text>}
              </Link>
            </View>
          ))}
        </View>
      </View>
    );
  }
}

export default IndexTable;
