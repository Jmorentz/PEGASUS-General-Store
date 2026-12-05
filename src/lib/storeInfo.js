export const STORE = {
  name: "Pegasus General Store",
  tagline: "Your local store, supporting local communities.",
  address: "60 Pegasus Main Street, Pegasus 7612, New Zealand",
  addressShort: "60 Pegasus Main Street, Pegasus",
  phone: "+64 3 312 6699",
  phoneHref: "tel:+6433126699",
  email: "hello@pegasusgeneralstore.co.nz",
  hours: [
    { day: "Monday – Friday", time: "7:00 AM – 8:00 PM" },
    { day: "Saturday", time: "7:00 AM – 8:00 PM" },
    { day: "Sunday", time: "8:00 AM – 6:00 PM" },
  ],
  // weekday 0=Sun ... 6=Sat -> [openHour, closeHour] 24h
  openHours: { 0: [8, 18], 1: [7, 20], 2: [7, 20], 3: [7, 20], 4: [7, 20], 5: [7, 20], 6: [7, 20] },
  // 60 Pegasus Main Street, Pegasus 7612 — geocoded, not the previous
  // Flaxton/Rangiora point that put the map pin in the wrong place.
  coords: { lat: -43.31228, lng: 172.69609 },
  // 'auto' (default): status is worked out from openHours. 'open' / 'closed'
  // let an admin override it in the Admin panel, e.g. for a holiday closure.
  statusOverride: 'auto',
  // Set from the Admin "Store" tab. An empty link hides its button.
  social: { facebook: "", instagram: "", tiktok: "" },
  serviceAreas: ["Pegasus", "Ravenswood", "Woodend", "Kaiapoi", "Rangiora", "Waikuku", "Amberley", "Christchurch Northern Suburbs"],
};

export const IMAGES = {
  heroBanner: "/images/hero-banner.png",
  heroInterior: "/images/hero-interior.jpg",
  storefront: "/images/storefront.jpg",
  sourdough: "/images/sourdough.jpg",
  pantry: "/images/pantry.jpg",
  biltong: "/images/biltong.jpg",
  gfBakery: "/images/gf-bakery.jpg",
  readyMeals: "/images/ready-meals.jpg",
};

function fmtHour(h) {
  const hr = Math.floor(h);
  const suffix = hr >= 12 ? "PM" : "AM";
  const hr12 = hr % 12 || 12;
  return `${hr12} ${suffix}`;
}

// The store's own weekday (0=Sun ... 6=Sat) and hour, in New Zealand time,
// so visitors in other time zones see the store's real status.
const WEEKDAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export function storeClock(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-NZ", {
      timeZone: "Pacific/Auckland",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return { day: WEEKDAYS[parts.weekday], hour: Number(parts.hour) + Number(parts.minute) / 60 };
}

function hoursFor(day) {
  return STORE.openHours[day] || [7, 20];
}

export function getStoreStatus(now = new Date()) {
  const { day, hour } = storeClock(now);
  const [open, close] = hoursFor(day);
  // After closing time, the next opening is tomorrow's.
  const nextOpen = hour >= close ? hoursFor((day + 1) % 7)[0] : open;
  if (STORE.statusOverride === 'open') {
    return { open: true, label: "Open now", next: `Closes ${fmtHour(close)}` };
  }
  if (STORE.statusOverride === 'closed') {
    return { open: false, label: "Closed", next: `Opens ${fmtHour(nextOpen)}` };
  }
  const isOpen = hour >= open && hour < close;
  return {
    open: isOpen,
    label: isOpen ? "Open now" : "Closed",
    next: isOpen ? `Closes ${fmtHour(close)}` : `Opens ${fmtHour(nextOpen)}`,
  };
}

// Today's hours row (in NZ), so the hero card never shows Monday–Friday
// hours on a Sunday.
export function getTodayHours(now = new Date()) {
  const { day } = storeClock(now);
  // hours rows are grouped: Mon–Fri, Saturday, Sunday
  const row = day === 0 ? STORE.hours[2] : day === 6 ? STORE.hours[1] : STORE.hours[0];
  return row || STORE.hours[0];
}

// Apply settings saved by the Admin panel. Called at module load for a
// local-storage override, and again after an admin save so the storefront
// in the same session picks the change up without a reload.
export function applyStoreSettings(settings = {}) {
  if (!settings || typeof settings !== 'object') return;
  if (settings.address) STORE.address = settings.address;
  if (settings.addressShort) STORE.addressShort = settings.addressShort;
  if (settings.phone) STORE.phone = settings.phone;
  if (settings.phoneHref) STORE.phoneHref = settings.phoneHref;
  if (settings.email) STORE.email = settings.email;
  if (Array.isArray(settings.hours) && settings.hours.length) STORE.hours = settings.hours;
  if (settings.openHours && typeof settings.openHours === 'object') STORE.openHours = settings.openHours;
  if (settings.coords && Number.isFinite(Number(settings.coords.lat)) && Number.isFinite(Number(settings.coords.lng))) {
    STORE.coords = { lat: Number(settings.coords.lat), lng: Number(settings.coords.lng) };
  }
  if (settings.statusOverride) STORE.statusOverride = settings.statusOverride;
  if (settings.social && typeof settings.social === 'object') {
    STORE.social = {
      facebook: cleanLink(settings.social.facebook),
      instagram: cleanLink(settings.social.instagram),
      tiktok: cleanLink(settings.social.tiktok),
    };
  }
}

// A social link is kept only if it's a full web address.
export function cleanLink(value) {
  const link = String(value || '').trim();
  return /^https:\/\/\S+$/i.test(link) ? link : '';
}

// The social buttons to show: only those with a link.
export function socialLinks() {
  return [
    { key: 'facebook', label: 'Facebook', href: STORE.social.facebook },
    { key: 'instagram', label: 'Instagram', href: STORE.social.instagram },
    { key: 'tiktok', label: 'TikTok', href: STORE.social.tiktok },
  ].filter((item) => item.href);
}

export function readLocalStoreSettings() {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem('pegasus_store_settings');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

applyStoreSettings(readLocalStoreSettings());