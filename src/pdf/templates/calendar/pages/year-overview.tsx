import { Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { Dayjs } from 'dayjs/esm';
import React from 'react';

import { type ColorTheme, getColorTheme } from '~/lib/color-themes';
import { getPageSizeInPoints } from '~/lib/device-utils';
import MiniCalendar, { HIGHLIGHT_NONE, MINI_CALENDAR_WIDTH } from '~/pdf/primitives/mini-calendar';
import { type Style, sidebarPadding } from '~/pdf/styles';
import { createMiniCalendarLinks, yearNotesLink, yearOverviewLink } from '~/pdf/templates/calendar/links';
import { getAvailableWidth, isInCalendarRange, isRenderedMonth } from '~/pdf/templates/calendar/utils';
import { type CalendarPdfConfig, getQuarterLabel } from '~/templates/calendar/config';

const PAGE_VERTICAL_MARGIN = 5;
const ROW_GAP = 1;

interface YearOverviewPageProps {
  config: CalendarPdfConfig;
  endDate: Dayjs;
  startDate: Dayjs;
}

function createStyles(config: CalendarPdfConfig, columns: number, theme: ColorTheme) {
  const calendarMargin = (getAvailableWidth(config) - columns * MINI_CALENDAR_WIDTH) / (columns * 2);
  const { paddingTop, paddingBottom, ...horizontalPadding } = sidebarPadding(config);
  return StyleSheet.create({
    page: {
      ...horizontalPadding,
      paddingTop: paddingTop + PAGE_VERTICAL_MARGIN,
      paddingBottom: paddingBottom + PAGE_VERTICAL_MARGIN,
      color: theme.text,
      backgroundColor: '#FFFFFF',
    },
    year: {
      fontSize: 48,
      fontWeight: 'bold',
      textAlign: 'center',
      color: theme.accent,
      textDecoration: 'none',
      justifyContent: 'center',
    },
    titleRange: {
      flexDirection: 'row',
      justifyContent: 'center',
    },
    yearRange: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.accent,
      textDecoration: 'none',
      textTransform: 'capitalize',
    },
    quarterSubtitle: {
      fontSize: 14,
      color: theme.textMuted,
      textAlign: 'center',
      marginTop: 2,
      marginBottom: 10,
    },
    separator: {
      padding: '0 6',
    },
    calendarsRow: {
      flexDirection: 'row',
      justifyContent: 'flex-start',
      marginBottom: ROW_GAP,
    },
    calendar: {
      marginLeft: calendarMargin,
      marginRight: calendarMargin,
    },
  });
}

class YearOverviewPage extends React.Component<YearOverviewPageProps> {
  theme = getColorTheme(this.props.config.colorTheme);
  links = createMiniCalendarLinks(this.props.config);
  columns = Math.max(1, Math.floor(getAvailableWidth(this.props.config) / MINI_CALENDAR_WIDTH));
  styles = createStyles(this.props.config, this.columns, this.theme);

  renderCalendars() {
    const { startDate, endDate, config } = this.props;
    const rows: React.ReactElement[] = [];
    let currentDate = startDate;
    while (currentDate.isBefore(endDate)) {
      const calendars: React.ReactElement[] = [];
      const rowKey = currentDate.unix();
      while (calendars.length < this.columns && currentDate.isBefore(endDate)) {
        calendars.push(
          <View key={currentDate.unix()} style={this.styles.calendar}>
            <MiniCalendar
              date={currentDate}
              firstDayOfWeek={config.firstDayOfWeek}
              weekendDays={config.weekendDays}
              specialDates={config.specialDates}
              showRetrospectiveColumn={config.isWeekRetrospectiveEnabled}
              highlightMode={HIGHLIGHT_NONE}
              showArrows={false}
              isDateInRange={(d) => isInCalendarRange(d, config)}
              isMonthRendered={(d) => isRenderedMonth(d, config)}
              links={this.links}
              colorTheme={this.theme}
            />
          </View>,
        );
        currentDate = currentDate.add(1, 'month');
      }

      rows.push(
        <View key={rowKey} style={this.styles.calendarsRow} wrap={false}>
          {calendars}
        </View>,
      );
    }

    return rows;
  }

  isFullYear() {
    const { startDate, endDate } = this.props;
    const lastMonth = endDate.subtract(1, 'month');
    return startDate.month() === 0 && lastMonth.month() === 11 && startDate.year() === lastMonth.year();
  }

  renderTitlePart(title: string, date: Dayjs, style: Style) {
    if (!this.props.config.isYearNotesEnabled) {
      return <Text style={style}>{title}</Text>;
    }

    return (
      <Link src={'#' + yearNotesLink(date)} style={style}>
        {title}
      </Link>
    );
  }

  renderTitle() {
    const { startDate, endDate, config } = this.props;
    if (this.isFullYear()) {
      return this.renderTitlePart(startDate.format('YYYY'), startDate, this.styles.year);
    }

    const lastMonth = endDate.subtract(1, 'month');
    const quarterLabel = getQuarterLabel(config.year, config.month, config.monthCount);
    if (quarterLabel) {
      return (
        <View>
          {this.renderTitlePart(quarterLabel, startDate, this.styles.year)}
          <Text style={this.styles.quarterSubtitle}>
            {startDate.format('MMMM')} – {lastMonth.format('MMMM')}
          </Text>
        </View>
      );
    }

    return (
      <View style={this.styles.titleRange}>
        {this.renderTitlePart(startDate.format('MMMM YYYY'), startDate, this.styles.yearRange)}
        <Text style={[this.styles.yearRange, this.styles.separator]}>-</Text>
        {this.renderTitlePart(lastMonth.format('MMMM YYYY'), lastMonth, this.styles.yearRange)}
      </View>
    );
  }

  render() {
    const { config } = this.props;
    return (
      <Page size={getPageSizeInPoints(config)} style={this.styles.page}>
        <View id={yearOverviewLink()}>{this.renderTitle()}</View>
        {this.renderCalendars()}
      </Page>
    );
  }
}

export default YearOverviewPage;
