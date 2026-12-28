import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { Dayjs } from 'dayjs/esm';
import React from 'react';
import { type WithTranslation, withTranslation } from 'react-i18next';

import type { ColorTheme } from '~/lib/color-themes';
import { getWeekdays, getWeekendDays, getWeekNumber } from '~/lib/date';
import {
  findByDate,
  isEvent,
  isHoliday,
  DATE_FORMAT as SPECIAL_DATES_DATE_FORMAT,
  type SpecialDate,
} from '~/lib/special-dates-utils';
import type { Style } from '~/pdf/styles';

export const MINI_CALENDAR_WIDTH = 145;

export const HIGHLIGHT_WEEK = 'HIGHLIGHT_WEEK';
export const HIGHLIGHT_DAY = 'HIGHLIGHT_DAY';
export const HIGHLIGHT_NONE = 'HIGHLIGHT_NONE';

export type HighlightMode = typeof HIGHLIGHT_WEEK | typeof HIGHLIGHT_DAY | typeof HIGHLIGHT_NONE;

export interface MiniCalendarLinks {
  day?: (date: Dayjs) => string;
  month?: (date: Dayjs) => string;
  year?: () => string;
  week?: (weekStart: Dayjs) => string;
  retrospective?: (weekStart: Dayjs) => string;
}

export interface MiniCalendarProps extends WithTranslation<'pdf'> {
  date: Dayjs;
  firstDayOfWeek: number;
  weekendDays: number[];
  highlightMode: HighlightMode;
  showArrows: boolean;
  showRetrospectiveColumn: boolean;
  specialDates: SpecialDate[];
  isDateInRange?: (date: Dayjs) => boolean;
  isMonthRendered?: (date: Dayjs) => boolean;
  links?: MiniCalendarLinks;
  colorTheme?: ColorTheme;
}

function createStyles(colorTheme?: ColorTheme) {
  const text = colorTheme?.text ?? 'black';
  const textMuted = colorTheme?.textMuted ?? '#999';
  const accent = colorTheme?.accent ?? '#888';
  const accentSoft = colorTheme?.accentSoft ?? '#CCC';
  const border = colorTheme?.border ?? 'black';
  const borderSubtle = colorTheme?.borderSubtle ?? '#AAA';

  return StyleSheet.create({
    body: {
      fontSize: 10,
      width: MINI_CALENDAR_WIDTH,
    },
    week: {
      display: 'flex',
      flexDirection: 'row',
    },
    currentWeek: {
      backgroundColor: accentSoft,
    },
    day: {
      flexGrow: 1,
      flexShrink: 1,
      width: 14,
      textDecoration: 'none',
      color: text,
      fontWeight: 'normal',
      textAlign: 'center',
      padding: 2,
    },
    header: {
      flexDirection: 'row',
    },
    monthArrow: {
      flexBasis: 20,
      flexGrow: 0,
      textAlign: 'center',
      padding: '2 5',
      textDecoration: 'none',
      color: textMuted,
      fontSize: 12,
      fontWeight: 'bold',
    },
    hiddenArrow: {
      opacity: 0,
    },
    monthName: {
      textTransform: 'uppercase',
      padding: '2 5',
      textDecoration: 'none',
      color: accent,
      fontSize: 12,
      fontWeight: 'bold',
    },
    pushLeft: {
      marginLeft: 'auto',
    },
    pushRight: {
      marginRight: 'auto',
    },
    currentDay: {
      backgroundColor: accentSoft,
    },
    weekendDay: {
      fontWeight: 1000,
    },
    eventDay: {
      padding: 1,
      border: `1px solid ${accent}`,
    },
    unlinkedEventDay: {
      paddingTop: 2,
      paddingBottom: 0,
    },
    otherMonthDay: {
      color: borderSubtle,
    },
    noPageDay: {
      color: borderSubtle,
      fontStyle: 'italic',
    },
    weekNumber: {
      color: textMuted,
      padding: 1,
      borderRight: `1 solid ${border}`,
      fontSize: 10,
      justifyContent: 'center',
      width: 20,
    },
    weekRetrospective: {
      color: textMuted,
      padding: 1,
      borderLeft: `1 solid ${border}`,
      paddingTop: 2,
    },
    weekdayName: {
      fontWeight: 'bold',
      color: accent,
      padding: 1,
      borderBottom: `1 solid ${border}`,
      fontSize: 9,
    },
  });
}

class MiniCalendar extends React.Component<MiniCalendarProps> {
  static defaultProps: Pick<
    MiniCalendarProps,
    'highlightMode' | 'showArrows' | 'showRetrospectiveColumn' | 'specialDates'
  > = {
    highlightMode: HIGHLIGHT_DAY,
    showArrows: true,
    showRetrospectiveColumn: false,
    specialDates: [],
  };

  styles = createStyles(this.props.colorTheme);

  renderMonthArrow(date: Dayjs, symbol: string, pushStyle: Style) {
    const { monthArrow, hiddenArrow } = this.styles;
    const { showArrows, isMonthRendered, links } = this.props;
    const canRender = !isMonthRendered || isMonthRendered(date);
    const link = showArrows && canRender && links?.month ? links.month(date) : '';
    if (!link) {
      return <Text style={[monthArrow, pushStyle, hiddenArrow]}>{symbol}</Text>;
    }

    return (
      <Link src={'#' + link} style={[monthArrow, pushStyle]}>
        {symbol}
      </Link>
    );
  }

  renderMonthName() {
    const { monthName, pushLeft, pushRight, header } = this.styles;
    const { date, links } = this.props;
    const monthLink = links?.month?.(date);
    const yearLink = links?.year?.();

    return (
      <View style={header}>
        {this.renderMonthArrow(date.subtract(1, 'month'), '<', pushLeft)}
        {monthLink ? (
          <Link src={'#' + monthLink} style={monthName}>
            {date.format('MMM')}
          </Link>
        ) : (
          <Text style={monthName}>{date.format('MMM')}</Text>
        )}
        {yearLink ? (
          <Link src={'#' + yearLink} style={monthName}>
            {date.format('YYYY')}
          </Link>
        ) : (
          <Text style={monthName}>{date.format('YYYY')}</Text>
        )}
        {this.renderMonthArrow(date.add(1, 'month'), '>', pushRight)}
      </View>
    );
  }

  renderWeekdayNames() {
    const { t, firstDayOfWeek, showRetrospectiveColumn } = this.props;
    const { day, week } = this.styles;
    const weekdays = getWeekdays(firstDayOfWeek);
    const daysOfTheWeek = weekdays.map((dayOfTheWeek) => (
      <Text key={dayOfTheWeek.index} style={[day, this.styles.weekdayName]}>
        {dayOfTheWeek.min}
      </Text>
    ));

    return (
      <View style={week}>
        <Text style={[day, this.styles.weekNumber, this.styles.weekdayName, { paddingTop: 1 }]}>
          {t('calendar.header.week-number')}
        </Text>
        {daysOfTheWeek}
        {showRetrospectiveColumn && (
          <Text style={[day, this.styles.weekRetrospective, this.styles.weekdayName, { paddingTop: 1 }]}>
            {t('calendar.header.retrospective')}
          </Text>
        )}
      </View>
    );
  }

  renderMonth() {
    let currentWeek = this.props.date.startOf('month').startOf('week');
    const endDate = this.props.date.endOf('month');
    const weekRows: React.ReactElement[] = [];
    while (currentWeek.isBefore(endDate)) {
      weekRows.push(this.renderWeek(currentWeek));
      currentWeek = currentWeek.add(1, 'week');
    }

    return <>{weekRows}</>;
  }

  renderWeek(week: Dayjs) {
    const {
      t,
      firstDayOfWeek,
      weekendDays: configuredWeekendDays,
      specialDates,
      isDateInRange,
      links,
      showRetrospectiveColumn,
    } = this.props;
    const { day } = this.styles;
    const days: React.ReactElement[] = [];
    const weekendDays = getWeekendDays(configuredWeekendDays, firstDayOfWeek);
    const weekNumber = getWeekNumber(week);

    for (let i = 0; i < 7; i++) {
      const currentDay = week.add(i, 'days');
      const dayStyles: Style[] = [day];

      if (this.props.highlightMode === HIGHLIGHT_DAY && currentDay.isSame(this.props.date, 'day')) {
        dayStyles.push(this.styles.currentDay);
      }

      if (weekendDays.includes(currentDay.day())) {
        dayStyles.push(this.styles.weekendDay);
      }

      if (currentDay.month() !== this.props.date.month()) {
        dayStyles.push(this.styles.otherMonthDay);
      }

      if (isDateInRange && !isDateInRange(currentDay)) {
        dayStyles.push(this.styles.noPageDay);
      }

      const dayLink = links?.day?.(currentDay) ?? '';
      const specialDateKey = currentDay.format(SPECIAL_DATES_DATE_FORMAT);
      const specialDatesToday = specialDates.filter(findByDate(specialDateKey));
      if (specialDatesToday.length > 0) {
        if (specialDatesToday.some(isEvent)) {
          dayStyles.push(this.styles.eventDay);
          if (!dayLink) {
            dayStyles.push(this.styles.unlinkedEventDay);
          }
        }

        if (specialDatesToday.some(isHoliday)) {
          dayStyles.push(this.styles.weekendDay);
        }
      }

      if (dayLink) {
        days.push(
          <Link key={i} src={'#' + dayLink} style={dayStyles}>
            {currentDay.date()}
          </Link>,
        );
      } else {
        days.push(
          <Text key={i} style={dayStyles}>
            {currentDay.date()}
          </Text>,
        );
      }
    }

    const weekStyles: Style[] = [this.styles.week];
    if (this.props.highlightMode === HIGHLIGHT_WEEK && weekNumber === getWeekNumber(this.props.date)) {
      weekStyles.push(this.styles.currentWeek);
    }
    const weekNumberStyles: Style[] = [day, this.styles.weekNumber];
    if (isDateInRange && !isDateInRange(week)) {
      weekNumberStyles.push(this.styles.noPageDay);
    }

    const weekLink = links?.week?.(week) ?? '';
    const retrospectiveLink = links?.retrospective?.(week) ?? '';
    return (
      <View key={weekNumber} style={weekStyles}>
        {weekLink ? (
          <Link src={'#' + weekLink} style={weekNumberStyles}>
            {weekNumber}
          </Link>
        ) : (
          <Text style={weekNumberStyles}>{weekNumber}</Text>
        )}
        {days}
        {showRetrospectiveColumn &&
          (retrospectiveLink ? (
            <Link src={'#' + retrospectiveLink} style={[day, this.styles.weekRetrospective]}>
              {t('calendar.body.retrospective')}
            </Link>
          ) : (
            <Text style={[day, this.styles.weekRetrospective]} />
          ))}
      </View>
    );
  }

  render() {
    return (
      <View style={this.styles.body}>
        {this.renderMonthName()}
        {this.renderWeekdayNames()}
        {this.renderMonth()}
      </View>
    );
  }
}

export default withTranslation('pdf')(MiniCalendar);
