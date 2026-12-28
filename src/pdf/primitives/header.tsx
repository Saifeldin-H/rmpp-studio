import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';

import type { ColorTheme } from '~/lib/color-themes';
import { defineStyles } from '~/pdf/styles';

export interface HeaderBadgeItem {
  id: string;
  value: string;
}

export interface HeaderProps {
  id?: string;
  calendar?: React.ReactNode;
  isLeftHanded: boolean;
  number?: string;
  specialItems?: HeaderBadgeItem[];
  subtitle?: string;
  subtitleSize: number;
  title: string;
  titleLink?: string;
  titleSize: number;
  previousLink?: string;
  nextLink?: string;
  colorTheme?: ColorTheme;
}

function createStyles({
  isLeftHanded,
  subtitleSize,
  titleSize,
  colorTheme,
  hasCalendar,
}: Pick<HeaderProps, 'isLeftHanded' | 'subtitleSize' | 'titleSize' | 'colorTheme'> & { hasCalendar: boolean }) {
  const accent = colorTheme?.accent ?? 'black';
  const border = colorTheme?.border ?? 'black';
  const textMuted = colorTheme?.textMuted ?? '#AAA';
  const text = colorTheme?.text ?? 'black';

  const stylesObject = defineStyles({
    header: {
      flexGrow: 0,
      flexDirection: 'row',
    },
    meta: {
      flexGrow: 1,
      flexDirection: 'column',
      borderRight: hasCalendar ? `1 solid ${border}` : 'none',
    },
    dateMain: {
      flexDirection: 'row',
      marginLeft: 'auto',
    },
    dateInfo: {
      flex: 1,
      flexDirection: 'row',
      paddingRight: 5,
    },
    subtitle: {
      marginLeft: 'auto',
      textTransform: 'uppercase',
      textAlign: 'right',
      margin: '0 5',
      fontSize: subtitleSize,
      color: textMuted,
      flex: 1,
    },
    title: {
      textTransform: 'uppercase',
      textDecoration: 'none',
      justifyContent: 'center',
      textAlign: 'right',
      color: accent,
      padding: '10 5',
      fontSize: titleSize,
      maxWidth: 165,
    },
    arrow: {
      color: textMuted,
      textDecoration: 'none',
      justifyContent: 'center',
      padding: '10 5',
      fontSize: 20,
    },
    hiddenArrow: {
      opacity: 0,
    },
    dayNumber: {
      fontSize: 55,
      fontWeight: 'bold',
      color: accent,
      marginBottom: -5,
    },
    specialItems: {
      flexDirection: 'column',
      width: 130,
    },
    specialItem: {
      fontSize: 10,
      marginLeft: 5,
      fontStyle: 'italic',
      color: text,
    },
  });

  if (isLeftHanded) {
    stylesObject.header.flexDirection = 'row-reverse';

    stylesObject.meta.borderLeft = stylesObject.meta.borderRight;
    stylesObject.meta.borderRight = 'none';

    delete stylesObject.dateMain.marginLeft;
    delete stylesObject.subtitle.marginLeft;

    stylesObject.dateInfo.flexDirection = 'row-reverse';
    stylesObject.subtitle.textAlign = 'left';
  }

  return StyleSheet.create(stylesObject);
}

class Header extends React.PureComponent<HeaderProps> {
  static defaultProps = {
    titleSize: 20,
    subtitleSize: 20,
  };

  styles = createStyles({ ...this.props, hasCalendar: Boolean(this.props.calendar) });

  renderSpecialItems() {
    if (!this.props.specialItems || this.props.specialItems.length === 0) {
      return null;
    }

    return (
      <View style={this.styles.specialItems}>
        {this.props.specialItems.map(({ id, value }) => (
          <Text key={id} style={this.styles.specialItem}>
            » {value}
          </Text>
        ))}
      </View>
    );
  }

  renderArrow(link: string | undefined, symbol: string) {
    if (!link) {
      return <Text style={[this.styles.arrow, this.styles.hiddenArrow]}>{symbol}</Text>;
    }

    return (
      <Link src={'#' + link} style={this.styles.arrow}>
        {symbol}
      </Link>
    );
  }

  render() {
    const { calendar, id, nextLink, number, previousLink, subtitle, title, titleLink } = this.props;
    const hasArrows = Boolean(previousLink || nextLink || number);

    return (
      <View id={id} style={this.styles.header}>
        <View style={this.styles.meta}>
          <View style={this.styles.dateMain}>
            {titleLink ? (
              <Link src={titleLink} style={this.styles.title}>
                {title}
              </Link>
            ) : (
              <Text style={this.styles.title}>{title}</Text>
            )}
            {hasArrows && this.renderArrow(previousLink, '«')}
            {number && <Text style={this.styles.dayNumber}>{number}</Text>}
            {hasArrows && this.renderArrow(nextLink, '»')}
          </View>
          {(this.props.specialItems?.length || subtitle) && (
            <View style={this.styles.dateInfo}>
              {this.renderSpecialItems()}
              {subtitle && <Text style={this.styles.subtitle}>{subtitle}</Text>}
            </View>
          )}
        </View>
        {calendar}
      </View>
    );
  }
}

export default Header;
