import { Page, StyleSheet, View } from '@react-pdf/renderer';
import React from 'react';
import { type WithTranslation, withTranslation } from 'react-i18next';

import { getColorTheme } from '~/lib/color-themes';
import { getWeekNumber } from '~/lib/date';
import { getPageSizeInPoints } from '~/lib/device-utils';
import Header from '~/pdf/primitives/header';
import Itinerary from '~/pdf/primitives/itinerary';
import MiniCalendar, { HIGHLIGHT_WEEK } from '~/pdf/primitives/mini-calendar';
import { contentStyle, pageStyle } from '~/pdf/styles';
import { createMiniCalendarLinks, weekRetrospectiveLink } from '~/pdf/templates/calendar/links';
import type { CalendarPageProps } from '~/pdf/templates/calendar/types';
import { isInCalendarRange, isRenderedMonth, splitItemsByPages } from '~/pdf/templates/calendar/utils';

type WeekRetrospectivePageProps = WithTranslation<'pdf'> & CalendarPageProps;

class WeekRetrospectivePage extends React.Component<WeekRetrospectivePageProps> {
  theme = getColorTheme(this.props.config.colorTheme);
  links = createMiniCalendarLinks(this.props.config);
  styles = StyleSheet.create({
    content: contentStyle(this.theme),
    page: pageStyle(this.props.config, this.theme),
  });

  getNameOfWeek() {
    const { date } = this.props;
    const beginningOfWeek = date.startOf('week').format('DD MMMM');
    const endOfWeek = date.endOf('week').format('DD MMMM');
    return `${beginningOfWeek} - ${endOfWeek}`;
  }

  render() {
    const { t, date, config } = this.props;
    const itemsByPage = splitItemsByPages(config.weekRetrospectiveItinerary);
    return (
      <>
        <Page id={weekRetrospectiveLink(date, config)} size={getPageSizeInPoints(config)} wrap={false}>
          <View style={this.styles.page}>
            <Header
              isLeftHanded={config.isLeftHanded}
              title={t('page.retrospective.title')}
              titleSize={15}
              subtitle={this.getNameOfWeek()}
              subtitleSize={18}
              number={getWeekNumber(date).toString()}
              previousLink={weekRetrospectiveLink(date.subtract(1, 'week'), config)}
              nextLink={weekRetrospectiveLink(date.add(1, 'week'), config)}
              colorTheme={this.theme}
              calendar={
                <MiniCalendar
                  date={date}
                  firstDayOfWeek={config.firstDayOfWeek}
                  weekendDays={config.weekendDays}
                  specialDates={config.specialDates}
                  showRetrospectiveColumn={config.isWeekRetrospectiveEnabled}
                  highlightMode={HIGHLIGHT_WEEK}
                  isDateInRange={(d) => isInCalendarRange(d, config)}
                  isMonthRendered={(d) => isRenderedMonth(d, config)}
                  links={this.links}
                  colorTheme={this.theme}
                />
              }
            />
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

export default withTranslation('pdf')(WeekRetrospectivePage);
