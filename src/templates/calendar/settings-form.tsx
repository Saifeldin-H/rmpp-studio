import dayjs from 'dayjs/esm';
import i18n from 'i18next';
import Accordion from 'react-bootstrap/Accordion';
import { useTranslation } from 'react-i18next';

import CalendarSettings from '~/configuration-form/calendar-settings';
import DayItineraries from '~/configuration-form/day-itineraries';
import ItemsList from '~/configuration-form/items-list';
import ItineraryAccordionItem from '~/configuration-form/itinerary-accordion-item';
import SpecialDates from '~/configuration-form/special-dates';
import ToggleSection from '~/configuration-form/toggle-section';
import type { DayItineraryHandlers, FieldChangeHandler, ListHandlers } from '~/configuration-form/types';
import type { Identified } from '~/lib/id-utils';
import type { ItineraryItem } from '~/lib/itinerary-utils';
import { addItem, cloneItems, moveItem, removeItem, updateItem } from '~/lib/list-utils';
import type { SpecialDate } from '~/lib/special-dates-utils';
import {
  byDayOfWeek,
  type CalendarData,
  type CalendarListField,
  type DayItinerary,
  type ListItem,
} from '~/templates/calendar/config';
import type { TemplateSettingsFormProps } from '~/templates/types';

function createListHandlers<T extends Identified>(onUpdate: (updater: (items: T[]) => T[]) => void): ListHandlers<T> {
  return {
    onAdd: (item) => onUpdate((items) => addItem(items, item)),
    onChange: (id, changes) => onUpdate((items) => updateItem(items, id, changes)),
    onMove: (oldId, newId) => onUpdate((items) => moveItem(items, oldId, newId)),
    onRemove: (id) => onUpdate((items) => removeItem(items, id)),
  };
}

function CalendarSettingsForm({ data, onChange }: TemplateSettingsFormProps<CalendarData>) {
  const { t } = useTranslation('app');

  const updateList = <F extends CalendarListField>(field: F) =>
    createListHandlers<CalendarData[F][number]>((updater) =>
      onChange((prev) => ({
        ...prev,
        [field]: updater(prev[field]),
      })),
    );

  const listHandlers = {
    habits: updateList('habits') as ListHandlers<ListItem>,
    todos: updateList('todos') as ListHandlers<ListItem>,
    yearNotesItinerary: updateList('yearNotesItinerary') as ListHandlers<ItineraryItem>,
    monthItinerary: updateList('monthItinerary') as ListHandlers<ItineraryItem>,
    weekRetrospectiveItinerary: updateList('weekRetrospectiveItinerary') as ListHandlers<ItineraryItem>,
    specialDates: updateList('specialDates') as ListHandlers<SpecialDate>,
  };

  const updateDayItinerary = (index: number, updater: (day: DayItinerary) => DayItinerary) => {
    onChange((prev) => ({
      ...prev,
      dayItineraries: prev.dayItineraries.map((day, dayIndex) => (dayIndex === index ? updater(day) : day)),
    }));
  };

  const copyDayItinerary = (sourceIndex: number) => {
    onChange((prev) => {
      const source = prev.dayItineraries[sourceIndex];
      if (!source) {
        return prev;
      }
      return {
        ...prev,
        dayItineraries: prev.dayItineraries.map((day, index) =>
          index === sourceIndex ? day : { ...day, isEnabled: source.isEnabled, items: cloneItems(source.items) },
        ),
      };
    });
  };

  const dayItineraryHandlers: DayItineraryHandlers[] = [...Array(7).keys()].map((index) => ({
    ...createListHandlers<ItineraryItem>((updater) =>
      updateDayItinerary(index, (day) => ({ ...day, items: updater(day.items) })),
    ),
    onCopy: () => copyDayItinerary(index),
    onToggle: (isEnabled) => updateDayItinerary(index, (day) => ({ ...day, isEnabled })),
  }));

  const handleFieldChange: FieldChangeHandler = (event) => {
    const targetId = event.target.id as keyof CalendarData;
    let value: unknown =
      event.target.type !== 'checkbox' ? event.target.value : (event.target as HTMLInputElement).checked;
    if (event.target.type === 'number' || event.target.dataset.type === 'number') {
      value = Number(value);
    }

    if (targetId === 'firstDayOfWeek') {
      const newFirstDayOfWeek = value as number;
      dayjs.updateLocale(i18n.language, { weekStart: newFirstDayOfWeek });
      onChange((prev) => {
        const newIndex = prev.dayItineraries.findIndex(byDayOfWeek(newFirstDayOfWeek));
        const reordered =
          newIndex === -1
            ? prev.dayItineraries
            : [...prev.dayItineraries.slice(newIndex), ...prev.dayItineraries.slice(0, newIndex)];
        return {
          ...prev,
          firstDayOfWeek: newFirstDayOfWeek,
          dayItineraries: reordered,
        };
      });
      return;
    }

    onChange((prev) => ({
      ...prev,
      [targetId]: value,
    }));
  };

  const handleWeekendChange = (dayOfWeek: number, checked: boolean) => {
    onChange((prev) => {
      const next = [...prev.weekendDays];
      const idx = next.indexOf(dayOfWeek);
      if (checked && idx === -1) {
        next.push(dayOfWeek);
      } else if (!checked && idx !== -1) {
        next.splice(idx, 1);
      }
      return { ...prev, weekendDays: next };
    });
  };

  return (
    <>
      <Accordion.Item eventKey="calendar-settings">
        <Accordion.Header>{t('configuration.calendar.dates.title')}</Accordion.Header>
        <Accordion.Body>
          <CalendarSettings
            year={data.year}
            month={data.month}
            firstDayOfWeek={data.firstDayOfWeek}
            monthCount={data.monthCount}
            weekendDays={data.weekendDays}
            onChange={handleFieldChange}
            onWeekendChange={handleWeekendChange}
          />
        </Accordion.Body>
      </Accordion.Item>
      <SpecialDates
        year={data.year}
        month={data.month}
        monthCount={data.monthCount}
        items={data.specialDates}
        onAdd={listHandlers.specialDates.onAdd}
        onRemove={listHandlers.specialDates.onRemove}
      />
      <ToggleSection
        id="isYearNotesEnabled"
        title={t('configuration.year.notes.title')}
        description={t('configuration.year.notes.description')}
        toggledOn={data.isYearNotesEnabled}
        onToggle={(isYearNotesEnabled) => onChange((prev) => ({ ...prev, isYearNotesEnabled }))}
        defaultActiveKey="yearNotesItinerary"
      >
        <ItineraryAccordionItem
          eventKey="yearNotesItinerary"
          title={t('configuration.year.notes.itinerary.title')}
          itinerary={data.yearNotesItinerary}
          {...listHandlers.yearNotesItinerary}
        />
      </ToggleSection>
      <ToggleSection
        id="isMonthOverviewEnabled"
        title={t('configuration.month.title')}
        description={t('configuration.month.description')}
        toggledOn={data.isMonthOverviewEnabled}
        onToggle={(isMonthOverviewEnabled) => onChange((prev) => ({ ...prev, isMonthOverviewEnabled }))}
        defaultActiveKey="habits"
      >
        <ItemsList
          eventKey="habits"
          title={t('configuration.month.habits.title')}
          items={data.habits}
          {...listHandlers.habits}
        />
        <ItineraryAccordionItem
          eventKey="monthItinerary"
          title={t('configuration.month.itinerary.title')}
          itinerary={data.monthItinerary}
          {...listHandlers.monthItinerary}
        />
      </ToggleSection>
      <ToggleSection
        id="isWeekOverviewEnabled"
        title={t('configuration.week.title')}
        description={t('configuration.week.description')}
        toggledOn={data.isWeekOverviewEnabled}
        onToggle={(isWeekOverviewEnabled) => onChange((prev) => ({ ...prev, isWeekOverviewEnabled }))}
        defaultActiveKey="todos"
      >
        <ItemsList
          eventKey="todos"
          title={t('configuration.week.todos.title')}
          items={data.todos}
          {...listHandlers.todos}
        />
      </ToggleSection>
      <DayItineraries
        firstDayOfWeek={data.firstDayOfWeek}
        dayItineraries={data.dayItineraries}
        handlers={dayItineraryHandlers}
      />
      <ToggleSection
        id="isWeekRetrospectiveEnabled"
        title={t('configuration.week.retrospective.title')}
        description={t('configuration.week.retrospective.description')}
        toggledOn={data.isWeekRetrospectiveEnabled}
        onToggle={(isWeekRetrospectiveEnabled) => onChange((prev) => ({ ...prev, isWeekRetrospectiveEnabled }))}
        defaultActiveKey="weekRetrospectiveItinerary"
      >
        <ItineraryAccordionItem
          eventKey="weekRetrospectiveItinerary"
          title={t('configuration.week.retrospective.itinerary.title')}
          itinerary={data.weekRetrospectiveItinerary}
          {...listHandlers.weekRetrospectiveItinerary}
        />
      </ToggleSection>
    </>
  );
}

export default CalendarSettingsForm;
