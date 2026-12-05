// Click & Collect pickup slots, worked out in the store's own time zone so a
// customer's computer clock or time zone can't offer a slot that has passed.

export const STORE_TIME_ZONE = 'Pacific/Auckland';

// Orders need this many minutes' notice before the pickup time.
export const LEAD_MINUTES = 30;

export const COLLECTION_TIMES = [
  '8:00 AM', '8:30 AM', '9:00 AM', '9:30 AM',
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM',
  '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM',
  '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
];

// The store's current date ('YYYY-MM-DD') and minutes since midnight.
export function storeNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: STORE_TIME_ZONE,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// '1:30 PM' -> 810
export function slotMinutes(label) {
  const [, h, m, period] = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(label);
  return (Number(h) % 12 + (period === 'PM' ? 12 : 0)) * 60 + Number(m);
}

// The times still open on a date. No date yet: all of them.
export function availableTimes(date, now = storeNow()) {
  if (!date || date > now.date) return COLLECTION_TIMES;
  if (date < now.date) return [];
  return COLLECTION_TIMES.filter((t) => slotMinutes(t) >= now.minutes + LEAD_MINUTES);
}

export function isSlotAvailable(date, time, now = storeNow()) {
  return Boolean(date && time) && availableTimes(date, now).includes(time);
}
