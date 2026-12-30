import { Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import React from 'react';
import { type WithTranslation, withTranslation } from 'react-i18next';

import { type ColorTheme, getColorTheme } from '~/lib/color-themes';
import { getPageSizeInPoints } from '~/lib/device-utils';
import HabitTracker from '~/pdf/primitives/habit-tracker';
import Itinerary from '~/pdf/primitives/itinerary';
import MiniCalendar, { HIGHLIGHT_NONE } from '~/pdf/primitives/mini-calendar';
import { defineStyles, pageStyle } from '~/pdf/styles';
import { createMiniCalendarLinks, dayPageLink, monthOverviewLink } from '~/pdf/templates/calendar/links';
import type { CalendarPageProps } from '~/pdf/templates/calendar/types';
import {
  getAvailableWidth,
  isInCalendarRange,
  isRenderedMonth,
  splitItemsByPages,
} from '~/pdf/templates/calendar/utils';
import type { CalendarPdfConfig } from '~/templates/calendar/config';

type MonthOverviewPageProps = WithTranslation<'pdf'> & CalendarPageProps;

function createStyles(config: CalendarPdfConfig, theme: ColorTheme) {
  const stylesObject = defineStyles({
    content: {
      flex: 1,
      flexGrow: 1,
    },
    header: {
      flexGrow: 0,
      flexDirection: 'row',
      borderBottom: `1 solid ${theme.border}`,
    },
    meta: {
      flexGrow: 1,
      flexDirection: 'column',
      borderRight: `1 solid ${theme.border}`,
      justifyContent: 'center',
    },
    title: {
      textTransform: 'uppercase',
      color: theme.accent,
      padding: '10 5',
      fontSize: config.monthCount === 1 ? 30 : 35,
      fontWeight: 'bold',
      marginLeft: 'auto',
    },
    page: pageStyle(config, theme),
  });

  if (config.isLeftHanded) {
    stylesObject.header.flexDirection = 'row-reverse';

    stylesObject.meta.borderLeft = `1 solid ${theme.border}`;
    stylesObject.meta.borderRight = 'none';

    delete stylesObject.title.marginLeft;
  }

  return StyleSheet.create(stylesObject);
}

class MonthOverviewPage extends React.Component<MonthOverviewPageProps> {
  theme = getColorTheme(this.props.config.colorTheme);
  links = createMiniCalendarLinks(this.props.config);
  styles = createStyles(this.props.config, this.theme);

  render() {
    const { date, config, t } = this.props;
    const itemsByPage = splitItemsByPages(config.monthItinerary);
    return (
      <>
        <Page id={monthOverviewLink(date, config)} size={getPageSizeInPoints(config)} wrap={false}>
          <View style={this.styles.page}>
            <View style={this.styles.header}>
              <View style={this.styles.meta}>
                <Text style={this.styles.title}>{date.format(config.monthCount === 1 ? 'MMMM YYYY' : 'MMMM')}</Text>
              </View>
              <MiniCalendar
                date={date}
                firstDayOfWeek={config.firstDayOfWeek}
                weekendDays={config.weekendDays}
                specialDates={config.specialDates}
                showRetrospectiveColumn={config.isWeekRetrospectiveEnabled}
                highlightMode={HIGHLIGHT_NONE}
                isDateInRange={(d) => isInCalendarRange(d, config)}
                isMonthRendered={(d) => isRenderedMonth(d, config)}
                links={this.links}
                colorTheme={this.theme}
              />
            </View>
            <HabitTracker
              date={date}
              habits={config.habits}
              firstDayOfWeek={config.firstDayOfWeek}
              weekendDays={config.weekendDays}
              availableWidth={getAvailableWidth(config)}
              title={t('page.month.habits.title')}
              getDayLink={(day) => dayPageLink(day, config)}
              colorTheme={this.theme}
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

export default withTranslation('pdf')(MonthOverviewPage);
