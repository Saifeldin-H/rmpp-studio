import { Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { Dayjs } from 'dayjs/esm';
import React from 'react';
import { type WithTranslation, withTranslation } from 'react-i18next';

import { getColorTheme } from '~/lib/color-themes';
import { getWeekNumber } from '~/lib/date';
import { getPageSizeInPoints } from '~/lib/device-utils';
import { findByDate, HOLIDAY_DAY_TYPE, DATE_FORMAT as SPECIAL_DATES_DATE_FORMAT } from '~/lib/special-dates-utils';
import Header from '~/pdf/primitives/header';
import MiniCalendar, { HIGHLIGHT_WEEK } from '~/pdf/primitives/mini-calendar';
import { contentStyle, pageStyle } from '~/pdf/styles';
import { createMiniCalendarLinks, dayPageLink, weekOverviewLink } from '~/pdf/templates/calendar/links';
import type { CalendarPageProps } from '~/pdf/templates/calendar/types';
import { isInCalendarRange, isRenderedMonth } from '~/pdf/templates/calendar/utils';

type WeekOverviewPageProps = WithTranslation<'pdf'> & CalendarPageProps;

class WeekOverviewPage extends React.Component<WeekOverviewPageProps> {
  theme = getColorTheme(this.props.config.colorTheme);
  links = createMiniCalendarLinks(this.props.config);
  styles = StyleSheet.create({
    days: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      flexGrow: 1,
      paddingTop: 1,
      paddingLeft: 1,
    },
    day: {
      width: '33.5%',
      height: '33.5%',
      border: `1 solid ${this.theme.border}`,
      flexDirection: 'column',
      marginTop: -1,
      marginLeft: -1,
      padding: 5,
      textDecoration: 'none',
      color: this.theme.text,
    },
    dayDate: {
      flexDirection: 'row',
      flexGrow: 1,
      marginBottom: 2,
    },
    dayOfWeek: {
      fontSize: 12,
      fontWeight: 'bold',
      color: this.theme.accent,
    },
    shortDate: {
      fontSize: 12,
      textTransform: 'uppercase',
      color: this.theme.textMuted,
      marginLeft: 'auto',
    },
    todos: {
      width: '66.6%',
      height: '33.5%',
      flexDirection: 'column',
      padding: 5,
    },
    todo: {
      fontSize: 10,
      color: this.theme.text,
    },
    specialItem: {
      fontSize: 10,
      color: this.theme.text,
    },
    content: contentStyle(this.theme),
    page: pageStyle(this.props.config, this.theme),
  });

  getNameOfWeek() {
    const { date } = this.props;
    const beginningOfWeek = date.startOf('week').format('DD MMMM');
    const endOfWeek = date.endOf('week').format('DD MMMM');
    return `${beginningOfWeek} - ${endOfWeek}`;
  }

  renderDays() {
    const { date } = this.props;
    let currentDate = date.startOf('week');
    const endOfWeek = date.endOf('week');
    const days: React.ReactElement[] = [];
    while (currentDate.isBefore(endOfWeek)) {
      days.push(this.renderDay(currentDate));
      currentDate = currentDate.add(1, 'day');
    }

    days.push(this.renderTodos());

    return days;
  }

  renderDay(day: Dayjs) {
    const { config } = this.props;
    const isEnabled = config.dayItineraries[day.weekday()]?.isEnabled;
    const specialDateKey = day.format(SPECIAL_DATES_DATE_FORMAT);
    const specialItems = config.specialDates.filter(findByDate(specialDateKey));
    const dayContent = (
      <View style={{ flexDirection: 'column' }}>
        <View style={this.styles.dayDate}>
          <Text style={this.styles.dayOfWeek}>{day.format('dddd')}</Text>
          <Text style={this.styles.shortDate}>{day.format('DD MMM')}</Text>
        </View>
        {specialItems.map(({ id, type, value }) => (
          <Text
            key={id}
            style={[this.styles.specialItem, { fontWeight: type === HOLIDAY_DAY_TYPE ? 'bold' : 'normal' }]}
          >
            » {value}
          </Text>
        ))}
      </View>
    );

    if (!isEnabled) {
      return (
        <View key={day.unix()} style={this.styles.day}>
          {dayContent}
        </View>
      );
    }

    return (
      <Link key={day.unix()} style={this.styles.day} src={'#' + dayPageLink(day, config)}>
        {dayContent}
      </Link>
    );
  }

  renderTodos() {
    return (
      <View key={'todos'} style={this.styles.todos}>
        {this.props.config.todos.map(({ id, value }) => (
          <Text key={id} style={this.styles.todo}>
            {value}
          </Text>
        ))}
      </View>
    );
  }

  render() {
    const { t, date, config } = this.props;
    return (
      <Page id={weekOverviewLink(date, config)} size={getPageSizeInPoints(config)} wrap={false}>
        <View style={this.styles.page}>
          <Header
            isLeftHanded={config.isLeftHanded}
            title={t('page.week.title')}
            subtitle={this.getNameOfWeek()}
            number={getWeekNumber(date).toString()}
            previousLink={weekOverviewLink(date.subtract(1, 'week'), config)}
            nextLink={weekOverviewLink(date.add(1, 'week'), config)}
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
          <View style={this.styles.days}>{this.renderDays()}</View>
        </View>
      </Page>
    );
  }
}

export default withTranslation('pdf')(WeekOverviewPage);
