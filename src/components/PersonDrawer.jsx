import React, { useEffect, useState } from 'react';
import {
  X, Globe, MousePointerClick, FileText, UserPlus, Store, CalendarCheck, Star, LifeBuoy, Repeat, Flag, Users, Activity, ShieldCheck, Loader2, MapPin, Smartphone,
} from 'lucide-react';
import api from '../lib/axios';
import { eventLabel, fmtDateTime, timeAgo } from '../lib/growth';

const KIND_ICON = {
  account: UserPlus, provider: ShieldCheck, active: Activity, website: Globe, listing: Store, booking: CalendarCheck,
  review: Star, support: LifeBuoy, swap: Repeat, report: Flag, group: Users,
};

const webIcon = (event) => {
  if (event === '$pageview') return Globe;
  if (event === '$autocapture') return MousePointerClick;
  if (/form|waitlist|provider_application|questionnaire/.test(event)) return FileText;
  return Activity;
};

/**
 * Side panel with everything one person did.
 *   userId → app activity from our database (+ website visits linked through their forms)
 *   phId   → one website visitor's journey from PostHog (for leads without an account)
 */
export default function PersonDrawer({ userId, phId, title, subtitle, onClose }) {
  const [app, setApp] = useState(null);
  const [web, setWeb] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState(userId ? 'app' : 'web');

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let ids = phId ? [phId] : [];
        if (userId) {
          const r = await api.get(`/admin/growth/users/${userId}/timeline`);
          if (!live) return;
          setApp(r.data);
          ids = [...new Set([...ids, ...(r.data.ph_ids || [])])];
        }
        if (ids.length) {
          const all = await Promise.all(ids.map((id) => api.get('/admin/growth/journey', { params: { ph_id: id } }).then((r) => r.data.events || []).catch(() => [])));
          if (live) setWeb(all.flat().sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp))));
        } else if (live) setWeb([]);
      } catch (e) {
        if (live) setErr(e.response?.data?.error || 'Could not load this person.');
      }
    })();
    return () => { live = false; };
  }, [userId, phId]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const p = app?.profile;
  const first = web?.length ? web[web.length - 1] : null;
  const loading = (userId && !app && !err) || (web === null && !err);

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      <aside className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-xl bg-white shadow-2xl flex flex-col" role="dialog" aria-label="Person activity">
        <header className="p-5 border-b border-gray-100 flex items-start gap-3">
          <div className="w-11 h-11 rounded-full bg-[#FDF0F3] text-[#89273B] font-bold flex items-center justify-center shrink-0 overflow-hidden">
            {p?.profile_picture_url ? <img src={p.profile_picture_url} alt="" className="w-full h-full object-cover" /> : (title || '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-gray-900 truncate">{p?.full_name || title || 'Visitor'}</h3>
            <p className="text-xs text-gray-500 truncate">{p?.email || subtitle}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {p && <Chip>{p.is_service_provider ? 'Provider' : 'Customer'}</Chip>}
              {p?.is_test && <Chip tone="amber">Test</Chip>}
              {p?.status && p.status !== 'active' && <Chip tone="red">{p.status}</Chip>}
              {p?.country && <Chip>{p.country}</Chip>}
              {p?.signup_platform && <Chip>{p.signup_platform}</Chip>}
              {first?.city && <Chip><MapPin size={11} className="inline -mt-0.5" /> {first.city}{first.country ? `, ${first.country}` : ''}</Chip>}
              {first?.device && <Chip><Smartphone size={11} className="inline -mt-0.5" /> {first.device} · {first.browser}</Chip>}
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-transparent border-0 hover:bg-gray-100 rounded-full" aria-label="Close"><X size={18} /></button>
        </header>

        {app?.counts && (
          <div className="grid grid-cols-4 gap-px bg-gray-100 border-b border-gray-100 text-center">
            {[['Listings', app.counts.listings], ['Booked', app.counts.bookings_made], ['Received', app.counts.bookings_received], ['Reviews', app.counts.reviews]].map(([k, v]) => (
              <div key={k} className="bg-white py-3"><div className="text-lg font-bold text-gray-900">{v}</div><div className="text-[11px] text-gray-500">{k}</div></div>
            ))}
          </div>
        )}

        {userId && (
          <div className="flex gap-1 px-5 pt-4">
            {[['app', `In the app (${app?.timeline?.length ?? '…'})`], ['web', `On the website (${web?.length ?? '…'})`]].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border-0 ${tab === k ? 'bg-[#89273B] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{l}</button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {err && <p className="text-sm text-red-600">{err}</p>}
          {loading && <p className="text-sm text-gray-500 flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Loading…</p>}

          {tab === 'app' && app && (
            <Timeline items={app.timeline.map((t) => ({ key: `${t.at}${t.title}`, at: t.at, Icon: KIND_ICON[t.kind] || Activity, title: t.title, detail: t.detail }))} empty="No activity yet." />
          )}
          {tab === 'web' && web && (
            <Timeline
              items={web.map((e, i) => ({
                key: `${e.timestamp}${i}`,
                at: e.timestamp,
                Icon: webIcon(e.event),
                title: e.event === '$autocapture' ? `Clicked ${e.clicked ? `"${String(e.clicked).slice(0, 60)}"` : 'something'}` : eventLabel(e.event),
                detail: [e.path, e.utm_source && `from ${e.utm_source}${e.utm_campaign ? ` · ${e.utm_campaign}` : ''}`, !e.utm_source && e.referrer && e.referrer !== '$direct' && `from ${e.referrer}`].filter(Boolean).join(' · '),
              }))}
              empty={phId || app?.ph_ids?.length ? 'No website visits recorded for this visitor yet.' : 'This person has no linked website visit (they signed up before tracking started, or in the app).'}
            />
          )}
        </div>
      </aside>
    </>
  );
}

const Chip = ({ children, tone }) => (
  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${tone === 'amber' ? 'bg-amber-100 text-amber-800' : tone === 'red' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>{children}</span>
);

function Timeline({ items, empty }) {
  if (!items.length) return <p className="text-sm text-gray-500">{empty}</p>;
  return (
    <ol className="relative border-l border-gray-200 ml-3 space-y-4">
      {items.map(({ key, at, Icon: icon, title, detail }) => (
        <li key={key} className="ml-5">
          <span className="absolute -left-3 w-6 h-6 rounded-full bg-[#FDF0F3] text-[#89273B] flex items-center justify-center ring-4 ring-white">{React.createElement(icon, { size: 12 })}</span>
          <p className="text-sm font-medium text-gray-900">{title}</p>
          {detail && <p className="text-xs text-gray-500 break-words">{detail}</p>}
          <p className="text-[11px] text-gray-400" title={fmtDateTime(at)}>{timeAgo(at)} · {fmtDateTime(at)}</p>
        </li>
      ))}
    </ol>
  );
}
