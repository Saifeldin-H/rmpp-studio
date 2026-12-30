import { Document, StyleSheet } from '@react-pdf/renderer';
import type { Dayjs } from 'dayjs/esm';
import React from 'react';

import { NOTO_SANS_CJK } from '~/pdf/lib/fonts';
import DayPage from '~/pdf/templates/calendar/pages/day';
import MonthOverviewPage from '~/pdf/templates/calendar/pages/month-overview';
import WeekOverviewPage from '~/pdf/templates/calendar/pages/week-overview';
import WeekRetrospectivePage from '~/pdf/templates/calendar/pages/week-retrospective';
import YearNotesPage from '~/pdf/templates/calendar/pages/year-notes';
import YearOverviewPage from '~/pdf/templates/calendar/pages/year-overview';
import { getCalendarStartDate, getRenderedMonthCount } from '~/pdf/templates/calendar/utils';
import { type CalendarData, type CalendarPdfConfig, toCalendarPdfConfig } from '~/templates/calendar/config';
import type { PdfDocumentProps } from '~/templates/types';

class CalendarPdfDocument extends React.Component<PdfDocumentProps<CalendarData>> {
  getConfig(): CalendarPdfConfig {
    return toCalendarPdfConfig(this.props.base, this.props.data, this.props.isPreview);
  }

  renderWeek(startOfWeek: Dayjs, endDate: Dayjs, config: CalendarPdfConfig, isSingleMonth: boolean) {
    const weekPages: React.ReactElement[] = [];
    let currentDate = startOfWeek.clone();
    const endOfWeek = startOfWeek.add(1, 'weeks');
    while (currentDate.isBefore(endOfWeek)) {
      if (
        config.isYearNotesEnabled &&
        currentDate.month() === 0 &&
        currentDate.date() === 1 &&
        currentDate.year() > config.year &&
        currentDate.isBefore(endDate)
      ) {
        weekPages.push(<YearNotesPage key={'year-notes-' + currentDate.year()} date={currentDate} config={config} />);
      }
      if (
        !isSingleMonth &&
        config.isMonthOverviewEnabled &&
        currentDate.date() === 1 &&
        currentDate.isBefore(endDate)
      ) {
        weekPages.push(
          <MonthOverviewPage key={'month-overview-' + currentDate.unix()} date={currentDate} config={config} />,
        );
      }
      const key = 'day-' + currentDate.unix();
      weekPages.push(<DayPage key={key} date={currentDate} config={config} />);
      currentDate = currentDate.add(1, 'days');
    }
    return (
      <React.Fragment key={'week-' + startOfWeek.unix()}>
        {config.isWeekOverviewEnabled && <WeekOverviewPage date={startOfWeek} config={config} />}
        {weekPages}
        {config.isWeekRetrospectiveEnabled && <WeekRetrospectivePage date={startOfWeek} config={config} />}
      </React.Fragment>
    );
  }

  renderCalendar(config: CalendarPdfConfig) {
    const { year, monthCount } = config;
    const isSingleMonth = monthCount === 1;
    const pageList: React.ReactElement[] = [];
    let currentDate = getCalendarStartDate(config);
    const endDate = currentDate.add(monthCount, 'months');
    const renderedEndDate = currentDate.add(getRenderedMonthCount(config), 'months');

    if (isSingleMonth) {
      if (config.isMonthOverviewEnabled) {
        pageList.push(
          <MonthOverviewPage key={'month-overview-' + currentDate.unix()} date={currentDate} config={config} />,
        );
      }
    } else {
      pageList.push(
        <YearOverviewPage key={'year-overview-' + year} startDate={currentDate} endDate={endDate} config={config} />,
      );
      if (config.isYearNotesEnabled) {
        pageList.push(<YearNotesPage key={'year-notes-' + year} date={currentDate} config={config} />);
      }
    }

    currentDate = currentDate.startOf('week');
    while (currentDate.isBefore(renderedEndDate)) {
      pageList.push(this.renderWeek(currentDate, renderedEndDate, config, isSingleMonth));
      currentDate = currentDate.add(1, 'weeks');
    }

    return pageList;
  }

  render() {
    const config = this.getConfig();
    const styles = StyleSheet.create({
      document: {
        fontFamily: [config.fontFamily, NOTO_SANS_CJK],
      },
    });
    return <Document style={styles.document}>{this.renderCalendar(config)}</Document>;
  }
}

export default CalendarPdfDocument;
