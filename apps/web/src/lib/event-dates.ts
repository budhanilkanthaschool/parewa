export const EVENT_TIME_ZONE = "Asia/Kathmandu";

const eventDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: EVENT_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function eventDayKey(date: Date) {
  const { year, month, day } = Object.fromEntries(
    eventDayFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return `${year}-${month}-${day}`;
}
