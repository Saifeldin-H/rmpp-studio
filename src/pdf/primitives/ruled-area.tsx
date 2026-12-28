import { StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';

import type { ColorTheme } from '~/lib/color-themes';
import {
  BLANK,
  DEFAULT_LINE_HEIGHT_PIXELS,
  DOT_GRID,
  GRID,
  getLineStroke,
  LINED,
  type LineStyleSettings,
} from '~/lib/line-styles';
import { PAGE_LAYOUT_CHECKLIST, PAGE_LAYOUT_CORNELL, type PageLayout } from '~/lib/page-layouts';
import LineRule from '~/pdf/primitives/line-rule';
import PrefixIcon from '~/pdf/primitives/prefix-icon';

export interface RuledAreaProps {
  layout: PageLayout;
  lineSettings: LineStyleSettings;
  availableHeight: number;
  isLeftHanded?: boolean;
  colorTheme?: ColorTheme;
}

class RuledArea extends React.PureComponent<RuledAreaProps> {
  renderSimpleRule(lineSettings: LineStyleSettings, availableHeight: number) {
    const { colorTheme } = this.props;
    const stroke = getLineStroke(lineSettings, colorTheme?.ruleTint);
    const pitch = lineSettings.lineHeightPixels;
    const count = Math.max(1, Math.floor(availableHeight / pitch));
    const height = count * pitch;
    return (
      <View style={{ height, minHeight: height, width: '100%' }}>
        <LineRule stroke={stroke} count={count} pitch={pitch} />
      </View>
    );
  }

  renderChecklist() {
    const { lineSettings, availableHeight, colorTheme } = this.props;
    const pitch = lineSettings.lineHeightPixels;
    const scale = pitch / DEFAULT_LINE_HEIGHT_PIXELS;
    const iconSize = 10 * scale;
    const iconColor = colorTheme?.textMuted ?? '#444444';
    const stroke = getLineStroke({ ...lineSettings, lineStyle: LINED }, colorTheme?.ruleTint);
    const count = Math.max(1, Math.floor(availableHeight / pitch));

    const styles = StyleSheet.create({
      row: {
        flexDirection: 'row',
        alignItems: 'center',
        height: pitch,
        minHeight: pitch,
        paddingLeft: 8,
      },
      icon: {
        marginRight: 6,
      },
    });

    const rows: React.ReactElement[] = [];
    for (let i = 0; i < count; i++) {
      rows.push(
        <View key={i} style={styles.row} wrap={false}>
          <LineRule stroke={stroke} />
          <PrefixIcon prefix="square" size={iconSize} color={iconColor} style={styles.icon} />
        </View>,
      );
    }

    return <View style={{ flex: 1, flexDirection: 'column' }}>{rows}</View>;
  }

  renderCornell() {
    const { lineSettings, availableHeight, isLeftHanded = false, colorTheme } = this.props;
    const border = colorTheme?.border ?? '#000000';
    const textMuted = colorTheme?.textMuted ?? '#666666';
    const labelHeight = 14;
    const summaryHeight = Math.max(60, Math.floor(availableHeight * 0.18));
    const topHeight = Math.max(60, availableHeight - summaryHeight);
    const linedSettings: LineStyleSettings = { ...lineSettings, lineStyle: LINED };

    const styles = StyleSheet.create({
      root: {
        flex: 1,
        flexDirection: 'column',
        width: '100%',
      },
      topRow: {
        height: topHeight,
        flexDirection: isLeftHanded ? 'row-reverse' : 'row',
        borderBottom: `1 solid ${border}`,
      },
      cueColumn: {
        width: '28%',
        borderRight: isLeftHanded ? 'none' : `1 solid ${border}`,
        borderLeft: isLeftHanded ? `1 solid ${border}` : 'none',
        paddingHorizontal: 6,
        paddingTop: 3,
      },
      notesColumn: {
        flex: 1,
        paddingHorizontal: 6,
        paddingTop: 3,
      },
      summaryBox: {
        height: summaryHeight,
        paddingHorizontal: 6,
        paddingTop: 3,
      },
      label: {
        fontSize: 7,
        fontWeight: 'bold',
        letterSpacing: 0.7,
        textTransform: 'uppercase',
        color: textMuted,
        height: labelHeight,
      },
    });

    return (
      <View style={styles.root}>
        <View style={styles.topRow}>
          <View style={styles.cueColumn}>
            <Text style={styles.label}>Cues</Text>
          </View>
          <View style={styles.notesColumn}>
            <Text style={styles.label}>Notes</Text>
            {this.renderSimpleRule(linedSettings, Math.max(lineSettings.lineHeightPixels, topHeight - labelHeight - 6))}
          </View>
        </View>
        <View style={styles.summaryBox}>
          <Text style={styles.label}>Summary</Text>
          {this.renderSimpleRule(
            linedSettings,
            Math.max(lineSettings.lineHeightPixels, summaryHeight - labelHeight - 6),
          )}
        </View>
      </View>
    );
  }

  render() {
    const { layout, lineSettings, availableHeight } = this.props;
    switch (layout) {
      case BLANK:
        return null;

      case PAGE_LAYOUT_CORNELL:
        return this.renderCornell();

      case PAGE_LAYOUT_CHECKLIST:
        return this.renderChecklist();

      case LINED:
      case GRID:
      case DOT_GRID:
      default:
        return this.renderSimpleRule({ ...lineSettings, lineStyle: layout }, availableHeight);
    }
  }
}

export default RuledArea;
