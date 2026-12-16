import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Contact, Search, Download, Footprints, FlaskConical, StickyNote, UserCheck, RefreshCw, Mail } from 'lucide-react';
import Layout from '../components/Layout';
import PersonDrawer from '../components/PersonDrawer';
import api from '../lib/axios';
import { downloadCsv, fmtDateTime, timeAgo } from '../lib/growth';

const TABS = [
  ['waitlist', 'Waitlist'],
  ['provider', 'Founding Providers'],
  ['contact', 'Messages'],
  ['service', 'Service requests'],
  ['city', 'City requests'],
];
const STATUS_TONE = {
  new: 'bg-blue-50 text-blue-700', contacted: 'bg-amber-50 text-amber-800', joined: 'bg-emerald-50 text-emerald-700',
  approved: 'bg-emerald-50 text-emerald-700', handled: 'bg-gray-100 text-gray-600', spam: 'bg-red-50 text-red-600',
};
const LANG = { en: 'English', ka: 'Georgian', ru: 'Russian', ar: 'Arabic', hi: 'Hindi' };

/** One line about what the lead asked for. */
function summary(type, r) {
  if (type === 'waitlist') {
    return [r.user_type, r.place, (r.interests || []).join(', '), r.challenge && `“${r.challenge}”`].filter(Boolean).join(' · ') || 'No answers to the optional questions';
  }
  if (type === 'provider') return [r.category, r.city, r.details?.provider_type, r.details?.website].filter(Boolean).join(' · ');
  if (type === 'contact') return [r.details?.topic, r.message].filter(Boolean).join(': ');
  if (type === 'service') return [r.category, r.city, r.message].filter(Boolean).join(' · ');
  if (type === 'city') return [r.city, r.country, (r.details?.interests || []).join(', ')].filter(Boolean).join(' · ');
  return '';
}

const sourceOf = (r) => {
  const a = r.attribution || {};
  const s = a.utm_source || a.referrer_domain || (r.source && r.source !== 'website' ? r.source : 'Direct');
  return [s, a.utm_campaign].filter(Boolean).join(' · ');
};

export default function Leads() {
  const [type, setType] = useState('waitlist');
  const [data, setData] = useState({ leads: [], statuses: [] });
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [includeTest, setIncludeTest] = useState(false);
  const [person, setPerson] = useState(null);
  const [noteFor, setNoteFor] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const r = await api.get('/admin/growth/leads', { params: { type, status: status || undefined, include_test: includeTest ? 1 : 0 } });
      setData(r.data);
    } catch (e) {
      setErr(e.response?.data?.error || 'Could not load leads.');
    } finally {
      setLoading(false);
    }
  }, [type, status, includeTest]);
  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return data.leads;
    return data.leads.filter((r) => [r.email, r.name, summary(type, r), sourceOf(r), r.notes].join(' ').toLowerCase().includes(s));
  }, [data.leads, q, type]);

  const patch = async (r, body) => {
    try {
      const res = await api.patch(`/admin/growth/leads/${type}/${r.id}`, body);
      setData((d) => ({ ...d, leads: d.leads.map((x) => (x.id === r.id ? { ...x, ...res.data } : x)).filter((x) => includeTest || !x.is_test) }));
    } catch (e) {
      alert(e.response?.data?.error || 'Could not save.');
    }
  };

  const counts = useMemo(() => {
    const c = {};
    for (const r of data.leads) c[r.status] = (c[r.status] || 0) + 1;
    return c;
  }, [data.leads]);

  const exportCsv = () => downloadCsv(`lifekit-${type}-${new Date().toISOString().slice(0, 10)}.csv`, rows, [
    { label: 'Date', get: (r) => r.created_at },
    { label: 'Email', get: (r) => r.email },
    { label: 'Name', get: (r) => r.name },
    { label: 'Details', get: (r) => summary(type, r) },
    { label: 'Language', get: (r) => r.pref_lang || r.lang },
    { label: 'Source', get: (r) => sourceOf(r) },
    { label: 'Referral code', get: (r) => r.ref_code },
    { label: 'Referred by', get: (r) => r.referred_by },
    { label: 'Status', get: (r) => r.status },
    { label: 'Notes', get: (r) => r.notes },
    { label: 'Has app account', get: (r) => (r.account ? 'yes' : 'no') },
  ]);

  return (
    <Layout>
      <div className="w-full space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDF0F3] flex items-center justify-center"><Contact size={20} className="text-[#89273B]" /></div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">Leads</h1>
              <p className="text-sm text-gray-500">Everyone who signed up or wrote to us from the website</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="p-2 bg-white border border-gray-200 rounded-full hover:bg-gray-50" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></button>
            <button onClick={exportCsv} disabled={!rows.length} className="inline-flex items-center gap-2 px-4 py-2 bg-[#89273B] text-white rounded-full text-xs font-semibold hover:bg-[#722030] disabled:opacity-40"><Download size={14} /> Export CSV</button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto pb-1">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => { setType(k); setStatus(''); }} className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap ${type === k ? 'bg-[#89273B] text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{l}</button>
          ))}
        </div>

        <div className="bg-white rounded-2xl p-4 lg:p-6 shadow-sm border border-gray-100">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email, name, details, source, notes…" className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-full text-sm focus:outline-none focus:border-[#89273B]" />
            </div>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-full text-sm bg-white">
              <option value="">All statuses</option>
              {data.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-600 border border-gray-200 rounded-full px-3 py-2 cursor-pointer">
              <input type="checkbox" checked={includeTest} onChange={(e) => setIncludeTest(e.target.checked)} className="accent-[#89273B]" /> Show test entries
            </label>
            <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full">{rows.length} shown</span>
          </div>
          {!status && data.leads.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {data.statuses.map((s) => <span key={s} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_TONE[s]}`}>{counts[s] || 0} {s}</span>)}
            </div>
          )}

          {err && <p className="text-sm text-red-600 mb-3">{err}</p>}
          {loading ? <p className="text-sm text-gray-500">Loading…</p> : rows.length === 0 ? (
            <p className="text-sm text-gray-400 py-10 text-center">No {TABS.find((x) => x[0] === type)[1].toLowerCase()} yet. They appear here as soon as someone fills in the form on the website.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                    <th className="pb-3 font-medium pl-1">Person</th>
                    <th className="pb-3 font-medium">Details</th>
                    <th className="pb-3 font-medium hidden lg:table-cell">Came from</th>
                    <th className="pb-3 font-medium hidden md:table-cell">When</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right pr-1">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className={`border-b border-gray-50 align-top hover:bg-gray-50 ${r.is_test ? 'opacity-60' : ''}`}>
                      <td className="py-3 pl-1 max-w-[220px]">
                        <div className="font-medium text-gray-900 truncate">{r.name || r.email}</div>
                        {r.name && <div className="text-xs text-gray-500 truncate">{r.email}</div>}
                        <div className="flex flex-wrap gap-1 mt-1">
                          {r.account && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">Has app account</span>}
                          {r.is_test && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">Test</span>}
                          {(r.pref_lang || r.lang) && <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 text-[10px] font-semibold">{LANG[r.pref_lang || r.lang] || r.lang}</span>}
                          {r.referrals > 0 && <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-semibold">Brought {r.referrals}</span>}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-gray-600 max-w-[320px]">
                        <div className="line-clamp-3 break-words">{summary(type, r)}</div>
                        {r.referred_by && <div className="text-[11px] text-purple-600 mt-0.5">Invited with code {r.referred_by}</div>}
                        {r.notes && <div className="text-[11px] text-amber-700 mt-1 flex gap-1"><StickyNote size={11} className="mt-0.5 shrink-0" />{r.notes}</div>}
                      </td>
                      <td className="py-3 text-gray-600 hidden lg:table-cell">{sourceOf(r)}{r.attribution?.landing && <div className="text-[11px] text-gray-400">landed on {r.attribution.landing}</div>}</td>
                      <td className="py-3 text-gray-500 hidden md:table-cell whitespace-nowrap" title={fmtDateTime(r.created_at)}>{timeAgo(r.created_at)}</td>
                      <td className="py-3">
                        <select value={r.status} onChange={(e) => patch(r, { status: e.target.value })} className={`px-2 py-1 rounded-full text-xs font-semibold border-0 cursor-pointer ${STATUS_TONE[r.status] || 'bg-gray-100'}`}>
                          {data.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="py-3 pr-1">
                        <div className="flex justify-end gap-1">
                          <IconBtn title="Email them" onClick={() => { window.location.href = `mailto:${r.email}`; }}><Mail size={15} /></IconBtn>
                          {(r.ph_id || r.account) && (
                            <IconBtn title={r.account ? 'Everything they did' : 'Their website visit'} onClick={() => setPerson(r.account ? { userId: r.account.id, phId: r.ph_id, title: r.name || r.email, subtitle: r.email } : { phId: r.ph_id, title: r.name || r.email, subtitle: r.email })}>
                              {r.account ? <UserCheck size={15} /> : <Footprints size={15} />}
                            </IconBtn>
                          )}
                          <IconBtn title="Notes" onClick={() => setNoteFor({ r, text: r.notes || '' })}><StickyNote size={15} /></IconBtn>
                          <IconBtn title={r.is_test ? 'Mark as real' : 'Mark as test (hide from numbers)'} onClick={() => patch(r, { is_test: !r.is_test })} active={r.is_test}><FlaskConical size={15} /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {person && <PersonDrawer {...person} onClose={() => setPerson(null)} />}

      {noteFor && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setNoteFor(null)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 pointer-events-none">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6 pointer-events-auto">
              <h3 className="font-bold text-gray-800">Notes</h3>
              <p className="text-xs text-gray-500 mb-3">{noteFor.r.name || noteFor.r.email} · only admins see this</p>
              <textarea autoFocus rows={5} value={noteFor.text} onChange={(e) => setNoteFor({ ...noteFor, text: e.target.value })} placeholder="e.g. Called on Monday, interested in tours, follow up after launch" className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#89273B]" />
              <div className="flex gap-3 pt-4">
                <button onClick={() => setNoteFor(null)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-lg font-semibold text-sm hover:bg-gray-50">Cancel</button>
                <button onClick={async () => { await patch(noteFor.r, { notes: noteFor.text }); setNoteFor(null); }} className="flex-1 py-2.5 bg-[#89273B] text-white rounded-lg font-semibold text-sm hover:bg-[#722030]">Save</button>
              </div>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}

const IconBtn = ({ children, title, onClick, active }) => (
  <button title={title} aria-label={title} onClick={onClick} className={`p-2 rounded-lg border transition-colors ${active ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-gray-200 text-gray-500 hover:text-[#89273B] hover:border-[#89273B]/30'}`}>{children}</button>
);
