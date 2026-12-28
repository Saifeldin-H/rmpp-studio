import { StyleSheet, Text, View } from '@react-pdf/renderer';
import type { Dayjs } from 'dayjs/esm';
import React from 'react';

import type { ColorTheme } from '~/lib/color-themes';
import { normalizePrefix } from '~/lib/itinerary-prefixes';
import { ITINERARY_ITEM, ITINERARY_LINES, type ItineraryItem } from '~/lib/itinerary-utils';
import { DEFAULT_LINE_HEIGHT_PIXELS, getLineStroke, type LineStyleSettings } from '~/lib/line-styles';
import LineRule from '~/pdf/primitives/line-rule';
import PrefixIcon from '~/pdf/primitives/prefix-icon';
import type { Style } from '~/pdf/styles';

// See: https://regex101.com/r/FZ5T35/1
const DATE_TEMPLATE_REGEX = /{{date(?::([^}]*?))?}}/g;
const DEFAULT_DATE_FORMAT = 'L';

function applyDateTemplates(text: string, date?: Dayjs) {
  if (!date) {
    return text;
  }
  return text.replaceAll(DATE_TEMPLATE_REGEX, (_match, format: string | undefined) =>
    date.format(format || DEFAULT_DATE_FORMAT),
  );
}

const LEADING_SPACES_REGEX = /^ +/;

function splitLeadingSpaces(text: string): [string, string] {
  const [indent] = text.match(LEADING_SPACES_REGEX) || [''];
  return [indent, text.slice(indent.length)];
}

export interface ItineraryProps {
  items: ItineraryItem[];
  lineSettings: LineStyleSettings;
  colorTheme?: ColorTheme;
  date?: Dayjs;
}

class Itinerary extends React.PureComponent<ItineraryProps> {
  scale = this.props.lineSettings.lineHeightPixels / DEFAULT_LINE_HEIGHT_PIXELS;
  prefixSize = 10 * this.scale;
  prefixColor = this.props.colorTheme?.textMuted ?? '#333333';
  stroke = getLineStroke(this.props.lineSettings, this.props.colorTheme?.ruleTint);

  textStyle: Style = {
    fontSize: 12 * this.scale,
    fontWeight: 'bold',
    color: this.props.colorTheme?.text ?? '#000000',
  };

  styles = StyleSheet.create({
    line: {
      flexDirection: 'row',
      height: this.props.lineSettings.lineHeightPixels,
      minHeight: this.props.lineSettings.lineHeightPixels,
      padding: `${2 * this.scale} 0 0 5`,
    },
    prefix: {
      marginRight: 4,
      marginTop: 3 * this.scale,
    },
    indent: this.textStyle,
    text: { ...this.textStyle, flex: 1 },
  });

  renderItineraryItem = (item: ItineraryItem, index: number) => {
    const { type, value } = item;
    const prefix = normalizePrefix(item.prefix);

    switch (type) {
      case ITINERARY_ITEM:
        return this.renderLine(String(value), prefix, index);

      case ITINERARY_LINES:
      default:
        return this.renderLines(Number(value), prefix, index);
    }
  };

  renderLine(text: string, prefix: string, key: React.Key) {
    const [indent, content] = splitLeadingSpaces(applyDateTemplates(text, this.props.date));
    return (
      <View key={key} style={this.styles.line} wrap={false}>
        <LineRule stroke={this.stroke} />
        <PrefixIcon prefix={prefix} size={this.prefixSize} color={this.prefixColor} style={this.styles.prefix} />
        {indent.length > 0 && <Text style={this.styles.indent}>{indent}</Text>}
        {content.length > 0 && <Text style={this.styles.text}>{content}</Text>}
      </View>
    );
  }

  renderLines(count: number, prefix: string, index: number) {
    if (!prefix) {
      return count > 0 && this.renderBlankLines(Math.ceil(count), index);
    }

    const lines: React.ReactElement[] = [];
    for (let i = 0; i < count; i++) {
      lines.push(this.renderLine('', prefix, `${index}-${i}`));
    }

    return lines;
  }

  renderBlankLines(count: number, key: React.Key) {
    const { lineHeightPixels } = this.props.lineSettings;
    const height = count * lineHeightPixels;
    return (
      <View key={key} style={{ height, minHeight: height }}>
        <LineRule stroke={this.stroke} count={count} pitch={lineHeightPixels} />
      </View>
    );
  }

  render() {
    return <>{this.props.items.map(this.renderItineraryItem)}</>;
  }
}

export default Itinerary;
