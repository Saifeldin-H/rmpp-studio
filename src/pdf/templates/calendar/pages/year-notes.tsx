import { Link, Page, StyleSheet, View } from '@react-pdf/renderer';
import React from 'react';

import { getColorTheme } from '~/lib/color-themes';
import { getPageSizeInPoints } from '~/lib/device-utils';
import Itinerary from '~/pdf/primitives/itinerary';
import { contentStyle, pageStyle } from '~/pdf/styles';
import { yearNotesLink, yearOverviewLink } from '~/pdf/templates/calendar/links';
import type { CalendarPageProps } from '~/pdf/templates/calendar/types';
import { splitItemsByPages } from '~/pdf/templates/calendar/utils';

class YearNotesPage extends React.Component<CalendarPageProps> {
  theme = getColorTheme(this.props.config.colorTheme);
  styles = StyleSheet.create({
    content: contentStyle(this.theme),
    page: pageStyle(this.props.config, this.theme),
    year: {
      flexGrow: 0,
      fontSize: 55,
      fontWeight: 'bold',
      textAlign: 'center',
      color: this.theme.accent,
      textDecoration: 'none',
      justifyContent: 'center',
    },
  });

  render() {
    const { config, date } = this.props;
    const itemsByPage = splitItemsByPages(config.yearNotesItinerary);
    return (
      <>
        <Page id={yearNotesLink(date)} size={getPageSizeInPoints(config)} wrap={false}>
          <View style={this.styles.page}>
            <Link src={'#' + yearOverviewLink()} style={this.styles.year}>
              {date.format('YYYY')}
            </Link>
            <View style={this.styles.content}>
              <Itinerary date={date} items={itemsByPage[0]} lineSettings={config} colorTheme={this.theme} />
            </View>
          </View>
        </Page>
        {itemsByPage.slice(1).map((items, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static pagination, never reordered
          <Page key={index} size={getPageSizeInPoints(config)} wrap={false}>
            <View style={this.styles.page}>
              <Itinerary date={date} items={items} lineSettings={config} colorTheme={this.theme} />
            </View>
          </Page>
        ))}
      </>
    );
  }
}

export default YearNotesPage;
