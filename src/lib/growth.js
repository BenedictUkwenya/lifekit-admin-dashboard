// Shared helpers for the Growth, Leads and User Monitor pages.

// Website events (provider-web track() names) in plain words.
const EVENTS = {
  $pageview: 'Viewed a page',
  $pageleave: 'Left a page',
  $autocapture: 'Clicked',
  $rageclick: 'Rage-clicked',
  hero_cta: 'Clicked the hero button',
  nav_cta: 'Clicked "Get Early Access" (menu)',
  dock_cta: 'Clicked the floating bar',
  dock_toggle: 'Opened/closed the floating bar',
  footer_cta: 'Clicked a footer button',
  provider_cta: 'Clicked "Become a provider"',
  partner_cta: 'Clicked "Partner with us"',
  form_started: 'Started filling a form',
  waitlist_submitted: 'Joined the waitlist',
  waitlist_already: 'Tried to join again (already on the list)',
  referral_signup: 'Signed up through a friend\'s link',
  referral_shared: 'Shared their referral link',
  questionnaire_completed: 'Answered the waitlist questions',
  questionnaire_skipped: 'Skipped the waitlist questions',
  provider_application: 'Applied as a Founding Provider',
  contact_sent: 'Sent a contact message',
  service_requested: 'Requested a service',
  country_requested: 'Asked for LifeKit in their city',
  category_clicked: 'Opened a category',
  search_performed: 'Searched',
  no_results: 'Searched with no results',
  guide_viewed: 'Read a guide',
  gracy_demo: 'Played with the Gracy demo',
  theme_toggle: 'Switched light/dark mode',
  cookie_consent: 'Answered the cookie banner',
};
export const eventLabel = (e) => EVENTS[e] || String(e || '').replace(/^\$/, '').replace(/_/g, ' ');

export const fmtDateTime = (v) => (v ? new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtDate = (v) => (v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

export function timeAgo(v) {
  if (!v) return '';
  const s = Math.round((Date.now() - new Date(v).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(v);
}

export const pct = (a, b) => (b ? `${Math.round((a / b) * 1000) / 10}%` : '—');
export const num = (v) => Number(v || 0).toLocaleString();

/** Downloads rows as a CSV file. */
export function downloadCsv(name, rows, cols) {
  const esc = (v) => {
    const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.map((c) => c.label).join(','), ...rows.map((r) => cols.map((c) => esc(c.get(r))).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([String.fromCharCode(0xfeff) + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
