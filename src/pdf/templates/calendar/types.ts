import type { Dayjs } from 'dayjs/esm';

import type { CalendarPdfConfig } from '~/templates/calendar/config';

export interface CalendarPageProps {
  config: CalendarPdfConfig;
  date: Dayjs;
}
