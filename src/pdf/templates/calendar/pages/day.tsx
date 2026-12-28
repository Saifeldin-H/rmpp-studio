import { Page, StyleSheet, View } from '@react-pdf/renderer';
import React from 'react';

import { getColorTheme } from '~/lib/color-themes';
import { getPageSizeInPoints } from '~/lib/device-utils';
import type { ItineraryItem } from '~/lib/itinerary-utils';
import { findByDate, DATE_FORMAT as SPECIAL_DATES_DATE_FORMAT } from '~/lib/special-dates-utils';
import Header from '~/pdf/primitives/header';
import Itinerary from '~/pdf/primitives/itinerary';
import MiniCalendar from '~/pdf/primitives/mini-calendar';
import { contentStyle, pageStyle } from '~/pdf/styles';
import {
  createMiniCalendarLinks,
  dayPageLink,
  monthOverviewLink,
  nextDayPageLink,
  previousDayPageLink,
} from '~/pdf/templates/calendar/links';
import type { CalendarPageProps } from '~/pdf/templates/calendar/types';
import { isInCalendarRange, isRenderedMonth, splitItemsByPages } from '~/pdf/templates/calendar/utils';

class DayPage extends React.Component<CalendarPageProps> {
  theme = getColorTheme(this.props.config.colorTheme);
  links = createMiniCalendarLinks(this.props.config);
  styles = StyleSheet.create({
    content: contentStyle(this.theme),
    page: pageStyle(this.props.config, this.theme),
  });

  renderExtraItems = (items: ItineraryItem[], index: number) => (
    <Page key={index} size={getPageSizeInPoints(this.props.config)} wrap={false}>
      <View style={this.styles.page}>
        <Itinerary date={this.props.date} items={items} lineSettings={this.props.config} colorTheme={this.theme} />
      </View>
    </Page>
  );

  render() {
    const { date, config } = this.props;
    const dayItinerary = config.dayItineraries[date.weekday()];
    if (!dayItinerary?.isEnabled) {
      return null;
    }
    const itemsByPage = splitItemsByPages(dayItinerary.items);

    const specialDateKey = this.props.date.format(SPECIAL_DATES_DATE_FORMAT);
    const specialItems = this.props.config.specialDates.filter(findByDate(specialDateKey));
    return (
      <>
        <Page id={dayPageLink(date, config)} size={getPageSizeInPoints(config)} wrap={false}>
          <View style={this.styles.page}>
            <Header
              isLeftHanded={config.isLeftHanded}
              title={date.format('MMMM')}
              titleLink={'#' + monthOverviewLink(date, config)}
              subtitle={date.format('dddd')}
              number={date.format('DD')}
              previousLink={previousDayPageLink(date, config)}
              nextLink={nextDayPageLink(date, config)}
              colorTheme={this.theme}
              calendar={
                <MiniCalendar
                  date={date}
                  firstDayOfWeek={config.firstDayOfWeek}
                  weekendDays={config.weekendDays}
                  specialDates={config.specialDates}
                  showRetrospectiveColumn={config.isWeekRetrospectiveEnabled}
                  isDateInRange={(d) => isInCalendarRange(d, config)}
                  isMonthRendered={(d) => isRenderedMonth(d, config)}
                  links={this.links}
                  colorTheme={this.theme}
                />
              }
              specialItems={specialItems}
            />
            <View style={this.styles.content}>
              <Itinerary date={date} items={itemsByPage[0]} lineSettings={config} colorTheme={this.theme} />
            </View>
          </View>
        </Page>
        {itemsByPage.slice(1).map(this.renderExtraItems)}
      </>
    );
  }
}

export default DayPage;
