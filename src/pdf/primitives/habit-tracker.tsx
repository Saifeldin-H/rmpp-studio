import { Link, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { Dayjs } from 'dayjs/esm';
import React from 'react';

import type { ColorTheme } from '~/lib/color-themes';
import { getWeekendDays } from '~/lib/date';
import type { Identified } from '~/lib/id-utils';
import type { Style } from '~/pdf/styles';

const DAYS_IN_LONGEST_MONTH = 31;
const MAX_HABIT_SQUARE_WIDTH = 13;
const MIN_HABIT_SQUARE_WIDTH = 4;
const MIN_HABIT_COLUMN_WIDTH = 40;
const MAX_HABIT_COLUMN_WIDTH = 150;

export interface HabitItem extends Identified {
  value: string;
}

export interface HabitTrackerProps {
  date: Dayjs;
  habits: HabitItem[];
  firstDayOfWeek: number;
  weekendDays: number[];
  availableWidth: number;
  title: string;
  getDayLink?: (day: Dayjs) => string;
  colorTheme?: ColorTheme;
}

function createStyles(availableWidth: number, colorTheme?: ColorTheme) {
  const habitSquareWidth = Math.max(
    MIN_HABIT_SQUARE_WIDTH,
    Math.min(MAX_HABIT_SQUARE_WIDTH, Math.floor((availableWidth - MIN_HABIT_COLUMN_WIDTH) / DAYS_IN_LONGEST_MONTH)),
  );
  const borderSubtle = colorTheme?.borderSubtle ?? '#AAA';
  const text = colorTheme?.text ?? 'black';
  const accentSoft = colorTheme?.accentSoft ?? '#EEE';

  return StyleSheet.create({
    habitsTable: {
      flexGrow: 0,
      flexDirection: 'column',
      fontSize: 8,
    },
    habitsHeader: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    habitsTitle: {
      fontWeight: 'normal',
      color: colorTheme?.accent ?? text,
    },
    habitLabel: {
      textAlign: 'center',
      maxLines: 1,
      textOverflow: 'ellipsis',
      paddingHorizontal: 1,
      color: text,
    },
    habitDay: {
      fontSize: 8,
      flexDirection: 'column',
      borderRight: `1 solid ${borderSubtle}`,
      borderBottom: `1 solid ${borderSubtle}`,
      justifyContent: 'center',
      alignItems: 'center',
      textAlign: 'center',
      textDecoration: 'none',
      color: text,
      width: habitSquareWidth,
      height: habitSquareWidth,
      flexGrow: 0,
      flexShrink: 0,
    },
    habitDayDate: {
      fontWeight: 'bold',
      position: 'relative',
      top: -1,
    },
    habitDayOfWeek: {
      fontSize: 6,
      textAlign: 'center',
      position: 'relative',
      top: -1,
    },
    habitRow: {
      flexDirection: 'row',
    },
    habitContainer: {
      justifyContent: 'center',
      height: habitSquareWidth,
      borderRight: `1 solid ${borderSubtle}`,
      borderBottom: `1 solid ${borderSubtle}`,
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: MIN_HABIT_COLUMN_WIDTH,
      maxWidth: MAX_HABIT_COLUMN_WIDTH,
      fontWeight: 'bold',
    },
    habitSquare: {
      height: habitSquareWidth,
      width: habitSquareWidth,
      flexGrow: 0,
      flexShrink: 0,
      borderRight: `1 solid ${borderSubtle}`,
      borderBottom: `1 solid ${borderSubtle}`,
      textDecoration: 'none',
    },
    weekendDay: {
      backgroundColor: accentSoft,
    },
  });
}

class HabitTracker extends React.PureComponent<HabitTrackerProps> {
  styles = createStyles(this.props.availableWidth, this.props.colorTheme);

  renderDay(day: Dayjs) {
    const link = this.props.getDayLink?.(day);
    const content = (
      <>
        <Text style={this.styles.habitDayDate}>{day.format('D')}</Text>
        <Text style={this.styles.habitDayOfWeek}>{day.format('dd')}</Text>
      </>
    );

    if (link) {
      return (
        <Link key={day.unix()} src={'#' + link} style={this.styles.habitDay}>
          {content}
        </Link>
      );
    }

    return (
      <View key={day.unix()} style={this.styles.habitDay}>
        {content}
      </View>
    );
  }

  renderHabitsHeader() {
    const { date, title } = this.props;
    let currentDate = date.startOf('month');
    const endOfMonth = date.endOf('month');
    const days: React.ReactElement[] = [];
    while (currentDate.isBefore(endOfMonth)) {
      days.push(this.renderDay(currentDate));
      currentDate = currentDate.add(1, 'day');
    }

    return (
      <View style={this.styles.habitsHeader}>
        <View style={this.styles.habitContainer}>
          <Text style={[this.styles.habitLabel, this.styles.habitsTitle]}>{title}</Text>
        </View>
        {days}
      </View>
    );
  }

  renderHabitSquares() {
    const { firstDayOfWeek, weekendDays: configuredWeekends, getDayLink } = this.props;
    const weekendDays = getWeekendDays(configuredWeekends, firstDayOfWeek);
    let currentDate = this.props.date.startOf('month');
    const endOfMonth = this.props.date.endOf('month');
    const squares: React.ReactElement[] = [];
    while (currentDate.isBefore(endOfMonth)) {
      const styles: Style[] = [this.styles.habitSquare];
      if (weekendDays.includes(currentDate.day())) {
        styles.push(this.styles.weekendDay);
      }
      const link = getDayLink?.(currentDate);
      if (link) {
        squares.push(<Link key={currentDate.date()} style={styles} src={'#' + link} />);
      } else {
        squares.push(<View key={currentDate.date()} style={styles} />);
      }
      currentDate = currentDate.add(1, 'day');
    }

    return squares;
  }

  renderHabit = ({ id, value }: HabitItem) => {
    return (
      <View key={id} style={this.styles.habitRow}>
        <View style={this.styles.habitContainer}>
          <Text style={this.styles.habitLabel}>{value}</Text>
        </View>
        {this.renderHabitSquares()}
      </View>
    );
  };

  render() {
    const { habits } = this.props;
    if (habits.length === 0) {
      return null;
    }

    return (
      <View style={this.styles.habitsTable}>
        {this.renderHabitsHeader()}
        {habits.map(this.renderHabit)}
      </View>
    );
  }
}

export default HabitTracker;
