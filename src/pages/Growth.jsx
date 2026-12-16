import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import {
  Rocket, Users, Eye, MousePointerClick, ListChecks, BadgeCheck, Smartphone, RefreshCw, Radio, AlertCircle, Clock, Cookie, Link2, Copy, Check,
} from 'lucide-react';
import Layout from '../components/Layout';
import PersonDrawer from '../components/PersonDrawer';
import api from '../lib/axios';
import { eventLabel, num, pct, timeAgo } from '../lib/growth';

const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days']];
const SITE = 'https://www.lifekithub.com';

export default function Growth() {
  const [days, setDays] = useState(30);
  const [includeTest, setIncludeTest] = useState(false);
  const [data, setData] = useState(null);
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [person, setPerson] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');
    try {
      const r = await api.get('/admin/growth/overview', { params: { days, include_test: includeTest ? 1 : 0 } });
      setData(r.data);
    } catch (e) {
      setErr(e.response?.data?.error || 'Could not load growth data.');
    } finally {
      setLoading(false);
    }
  }, [days, includeTest]);

  const loadLive = useCallback(async () => {
    try { setLive((await api.get('/admin/growth/live')).data.events || []); } catch { /* keep the last list */ }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    loadLive();
    const t = setInterval(() => { if (document.visibilityState === 'visible') loadLive(); }, 60000);
    return () => clearInterval(t);
  }, [loadLive]);

  const t = data?.totals || {};
  const w = data?.web;
  const f = w?.funnel;
  const visitors = Number(t.visitors || 0);
  const signups = Number(t.waitlist || 0) + Number(t.providers || 0);
  const consent = Object.fromEntries((w?.consent || []).map((c) => [c.choice, Number(c.times)]));
  const eng = w?.engagement;

  return (
    <Layout>
      <div className="w-full space-y-5">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FDF0F3] flex items-center justify-center"><Rocket size={20} className="text-[#89273B]" /></div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">Growth</h1>
              <p className="text-sm text-gray-500">Website visitors, where they come from, and who signs up</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-white border border-gray-200 rounded-full p-1">
              {RANGES.map(([d, l]) => (
                <button key={d} onClick={() => setDays(d)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border-0 ${days === d ? 'bg-[#89273B] text-white' : 'bg-transparent text-gray-600 hover:bg-gray-50'}`}>{l}</button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-full px-3 py-2 cursor-pointer">
              <input type="checkbox" checked={includeTest} onChange={(e) => setIncludeTest(e.target.checked)} className="accent-[#89273B]" />
              Include test data
            </label>
            <button onClick={load} className="p-2 bg-white border border-gray-200 rounded-full hover:bg-gray-50" aria-label="Refresh"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></button>
          </div>
        </div>

        {err && <Notice tone="red">{err}</Notice>}
        {data && !data.posthog && <Notice>Website tracking isn't connected on the server yet (POSTHOG_PERSONAL_KEY). Sign-up numbers below still come from our database.</Notice>}
        {w?.errors?.length > 0 && <Notice>Some website numbers couldn't load: {w.errors.join('; ')}</Notice>}

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <Tile icon={Users} label="Website visitors" value={num(t.visitors)} sub={`${num(t.sessions)} visits · ${num(t.pageviews)} page views`} />
          <Tile icon={ListChecks} label="Joined the waitlist" value={num(t.waitlist)} sub={`${num(t.waitlist_all_time)} all time`} />
          <Tile icon={BadgeCheck} label="Provider applications" value={num(t.providers)} sub={`${num(t.providers_all_time)} all time`} />
          <Tile icon={MousePointerClick} label="Visitor → sign-up" value={pct(signups, visitors)} sub={`${num(signups)} of ${num(visitors)} visitors`} />
          <Tile icon={Smartphone} label="New app accounts" value={num(t.app_signups)} sub={`${num(t.app_providers)} as providers`} />
          <Tile icon={Clock} label="Avg. visit" value={eng?.avg_seconds != null ? fmtDur(eng.avg_seconds) : '—'} sub={eng?.sessions ? `${pct(eng.bounced, eng.sessions)} saw one page only` : 'No visits yet'} />
        </div>

        {/* Daily chart */}
        <Card title="Every day" hint="Visitors on the left scale, sign-ups on the right" right={<span className="text-xs text-gray-400">Last {days} days</span>}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.daily || []} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#89273B" stopOpacity={0.25} /><stop offset="100%" stopColor="#89273B" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f1" />
                <XAxis dataKey="day" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis yAxisId="v" allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="s" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: '#d97706' }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #eee', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="v" type="monotone" dataKey="visitors" name="Visitors" stroke="#89273B" fill="url(#gv)" strokeWidth={2} />
                <Area yAxisId="s" type="monotone" dataKey="waitlist" name="Waitlist" stroke="#d97706" fill="transparent" strokeWidth={2} />
                <Area yAxisId="s" type="monotone" dataKey="providers" name="Providers" stroke="#059669" fill="transparent" strokeWidth={2} />
                <Area yAxisId="s" type="monotone" dataKey="app_signups" name="App accounts" stroke="#6366f1" fill="transparent" strokeWidth={2} strokeDasharray="4 3" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* Funnel */}
          <Card title="From visit to sign-up" hint="People who did each step in this period">
            {f ? (
              <div className="space-y-3">
                {[['Visited the website', f.visited], ['Clicked a sign-up button', f.clicked], ['Started a form', f.started], ['Joined or applied', f.finished]].map(([l, v], i, arr) => (
                  <div key={l}>
                    <div className="flex justify-between text-sm mb-1"><span className="text-gray-700">{l}</span><span className="font-semibold text-gray-900">{num(v)} <span className="text-xs text-gray-400 font-normal">{i ? pct(v, arr[0][1]) : ''}</span></span></div>
                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-[#89273B] to-[#c94562]" style={{ width: `${f.visited ? Math.max(2, (v / f.visited) * 100) : 0}%` }} /></div>
                  </div>
                ))}
              </div>
            ) : <Empty />}
          </Card>

          {/* Sign-ups by source (our own records) */}
          <Card title="Which posts bring sign-ups" hint="From the link people used (utm_source / campaign) or the site that sent them">
            {data?.signupSources?.length ? (
              <Table head={['Source', 'Campaign', 'Waitlist', 'Providers']} rows={data.signupSources.slice(0, 12).map((s) => [
                <span key="s" className="font-medium text-gray-800">{prettySource(s.source)} <span className="text-[11px] text-gray-400">{s.channel}</span></span>, s.campaign || '—', num(s.waitlist), num(s.providers)])} />
            ) : <Empty text="No sign-ups in this period yet." />}
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          <Card title="Channels" hint="Visits by type of source">
            <Bars rows={(w?.channels || []).map((c) => [c.name, c.sessions])} />
          </Card>
          <Card title="Traffic sources" hint="Visits by site or campaign link" className="lg:col-span-2">
            {w?.sources?.length ? (
              <Table head={['Source', 'Medium', 'Campaign', 'Visits']} rows={w.sources.slice(0, 12).map((s) => [prettySource(s.source), s.medium || '—', s.campaign || '—', num(s.sessions)])} />
            ) : <Empty />}
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          <Card title="Most viewed pages"><Bars rows={(w?.pages || []).map((p) => [p.path || '/', p.views])} /></Card>
          <Card title="Countries"><Bars rows={(w?.countries || []).map((c) => [c.name, c.visitors])} /></Card>
          <Card title="Cities"><Bars rows={(w?.cities || []).map((c) => [c.name, c.visitors])} /></Card>
          <Card title="Devices"><Bars rows={(w?.devices || []).map((c) => [c.name, c.visitors])} /></Card>
          <Card title="Website language"><Bars rows={(w?.languages || []).map((c) => [({ en: 'English', ka: 'Georgian', ru: 'Russian' })[c.name] || c.name, c.visitors])} /></Card>
          <Card title="Browsers"><Bars rows={(w?.browsers || []).map((c) => [c.name, c.visitors])} /></Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          <Card title="What visitors did" hint="Button clicks and forms" className="lg:col-span-2">
            {w?.actions?.length ? (
              <Table head={['Action', 'Times', 'People']} rows={w.actions.map((a) => [eventLabel(a.event), num(a.times), num(a.people)])} />
            ) : <Empty />}
          </Card>
          <div className="space-y-5">
            <Card title="Cookie banner" right={<Cookie size={16} className="text-gray-400" />}>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="bg-emerald-50 rounded-xl py-3"><div className="text-xl font-bold text-emerald-700">{num(consent.accepted)}</div><div className="text-xs text-emerald-700">accepted</div></div>
                <div className="bg-gray-50 rounded-xl py-3"><div className="text-xl font-bold text-gray-700">{num(consent.declined)}</div><div className="text-xs text-gray-500">declined</div></div>
              </div>
              <p className="text-[11px] text-gray-400 mt-3">Visitors who decline are still counted, without cookies. Each of their visits counts as a new visitor.</p>
            </Card>
            <Card title="Top referrers" hint="Waitlist members whose share link brought others">
              {data?.topReferrers?.length ? <Bars rows={data.topReferrers.map((r) => [r.code, r.count])} /> : <Empty text="No referrals yet." />}
            </Card>
          </div>
        </div>

        <Card title="Latest sign-ups" hint="Who joined, newest first. Click someone to see what they did on the website." right={<Link to="/leads" className="text-xs font-semibold text-[#89273B]">All leads →</Link>}>
          {data?.recent?.length ? (
            <div className="divide-y divide-gray-50 -mx-2">
              {data.recent.map((r) => (
                <button key={`${r.type}${r.id}`} onClick={() => setPerson({ phId: r.ph_id, title: r.name || r.email, subtitle: r.email })} disabled={!r.ph_id}
                  className="w-full text-left flex flex-wrap items-center gap-x-3 gap-y-0.5 px-2 py-2.5 bg-transparent border-0 hover:bg-gray-50 rounded-lg disabled:cursor-default">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${TYPE_TONE[r.type] || 'bg-gray-100 text-gray-600'}`}>{TYPE_LABEL[r.type] || r.type}</span>
                  <span className="text-sm font-medium text-gray-900">{r.name ? `${r.name} · ` : ''}{r.email}</span>
                  {r.detail && <span className="text-xs text-gray-500">{r.detail}</span>}
                  <span className="text-xs text-gray-400 ml-auto">{[srcOf(r), (r.lang || '').toUpperCase(), timeAgo(r.created_at)].filter(Boolean).join(' · ')}</span>
                </button>
              ))}
            </div>
          ) : <Empty text="No sign-ups in this period yet." />}
        </Card>

        <CampaignLinks />

        {/* Live feed */}
        <Card title={<span className="flex items-center gap-2"><Radio size={16} className="text-red-500 animate-pulse" /> Live on the website</span>} hint="Last 48 hours, refreshes every minute. Click a row to see that visitor's whole visit.">
          {live?.length ? (
            <div className="divide-y divide-gray-50 max-h-[420px] overflow-y-auto -mx-2">
              {live.map((e, i) => (
                <button key={`${e.timestamp}${i}`} onClick={() => setPerson({ phId: e.distinct_id, title: e.person?.name || e.person?.email || 'Website visitor', subtitle: e.person ? e.person.email : [e.city, e.country].filter(Boolean).join(', ') })}
                  className="w-full text-left flex items-center gap-3 px-2 py-2 bg-transparent border-0 hover:bg-gray-50 rounded-lg">
                  <span className="text-[11px] text-gray-400 w-16 shrink-0">{timeAgo(e.timestamp)}</span>
                  <span className="text-sm text-gray-800 flex-1 truncate">
                    {e.person && <b className="font-semibold text-[#89273B] mr-1.5">{e.person.name || e.person.email}</b>}
                    {e.event === '$pageview' ? <>Viewed <b className="font-medium">{e.path}</b></> : eventLabel(e.event)}
                  </span>
                  <span className="text-[11px] text-gray-400 shrink-0 hidden sm:inline">{[e.city, e.country].filter(Boolean).join(', ')}{e.device ? ` · ${e.device}` : ''}{e.lang ? ` · ${e.lang.toUpperCase()}` : ''}</span>
                </button>
              ))}
            </div>
          ) : <Empty text={live ? 'Nobody on the website in the last 48 hours.' : 'Loading…'} />}
        </Card>

        <p className="text-xs text-gray-400">
          Team visits are left out: open <code className="bg-gray-100 px-1 rounded">{SITE}/?lk_internal=1</code> once on each of your own phones and laptops. People: <Link to="/leads" className="text-[#89273B] underline">Leads</Link> · <Link to="/users" className="text-[#89273B] underline">User Monitor</Link>.
        </p>
      </div>

      {person && <PersonDrawer {...person} onClose={() => setPerson(null)} />}
    </Layout>
  );
}

/** Builds tracked links for posts, so each post shows up as its own source. */
function CampaignLinks() {
  const [source, setSource] = useState('instagram');
  const [campaign, setCampaign] = useState('');
  const [page, setPage] = useState('/early-access');
  const [copied, setCopied] = useState(false);
  const slug = (s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const q = new URLSearchParams({ utm_source: slug(source) || 'social', utm_medium: 'social', ...(slug(campaign) && { utm_campaign: slug(campaign) }) });
  const url = `${SITE}${page}?${q}`;
  const copy = async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const field = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#89273B]';
  return (
    <Card title={<span className="flex items-center gap-2"><Link2 size={16} /> Link for a post</span>} hint="Use a different link for each post or ad, then see above which one brings sign-ups.">
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-xs text-gray-500">Where you'll post it
          <select value={source} onChange={(e) => setSource(e.target.value)} className={`${field} mt-1`}>
            {['instagram', 'facebook', 'tiktok', 'telegram', 'whatsapp', 'linkedin', 'youtube', 'x', 'flyer', 'email'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="text-xs text-gray-500">Name of the post or campaign
          <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="e.g. launch-reel" className={`${field} mt-1`} />
        </label>
        <label className="text-xs text-gray-500">Page it opens
          <select value={page} onChange={(e) => setPage(e.target.value)} className={`${field} mt-1`}>
            {[['/early-access', 'Waitlist'], ['/providers', 'For providers'], ['/', 'Home page']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <code className="flex-1 text-xs bg-gray-50 border border-gray-100 rounded-lg px-3 py-2.5 break-all">{url}</code>
        <button onClick={copy} className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#89273B] text-white rounded-lg text-xs font-semibold hover:bg-[#722030]">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy'}</button>
      </div>
    </Card>
  );
}

const TYPE_LABEL = { waitlist: 'Waitlist', provider: 'Provider', contact: 'Message', service: 'Service request', city: 'City request' };
const TYPE_TONE = { waitlist: 'bg-amber-50 text-amber-800', provider: 'bg-emerald-50 text-emerald-700', contact: 'bg-blue-50 text-blue-700' };
const srcOf = (r) => { const a = r.attribution || {}; return [a.utm_source || a.referrer_domain || (r.source && r.source !== 'website' ? r.source : 'direct'), a.utm_campaign].filter(Boolean).join(' / '); };

const fmtDur = (s) => { const v = Math.round(Number(s) || 0); return v < 60 ? `${v}s` : `${Math.floor(v / 60)}m ${v % 60}s`; };
const prettySource = (s) => (!s || s === '$direct' ? 'Direct / typed in' : s.replace(/^www\./, ''));

const Notice = ({ children, tone }) => (
  <div className={`flex items-start gap-2 text-sm rounded-xl px-4 py-3 ${tone === 'red' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}><AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{children}</span></div>
);

function Card({ title, hint, right, children, className = '' }) {
  return (
    <section className={`bg-white rounded-2xl p-5 shadow-sm border border-gray-100 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div><h3 className="font-bold text-gray-800">{title}</h3>{hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}</div>
        {right}
      </div>
      {children}
    </section>
  );
}

function Tile({ icon, label, value, sub }) {
  const Icon = icon;
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
      <div className="flex items-center gap-2 text-gray-500 text-xs font-medium"><Icon size={14} className="text-[#89273B]" />{label}</div>
      <div className="text-2xl font-bold text-gray-900 mt-2">{value}</div>
      <div className="text-[11px] text-gray-400 mt-0.5 truncate" title={sub}>{sub}</div>
    </div>
  );
}

function Bars({ rows }) {
  if (!rows?.length) return <Empty />;
  const max = Math.max(...rows.map((r) => Number(r[1]) || 0), 1);
  return (
    <div className="space-y-2">
      {rows.slice(0, 10).map(([label, v]) => (
        <div key={label} className="relative h-8 rounded-lg overflow-hidden bg-gray-50">
          <div className="absolute inset-y-0 left-0 bg-[#FDF0F3]" style={{ width: `${(Number(v) / max) * 100}%` }} />
          <div className="relative flex items-center justify-between h-full px-3 text-sm"><span className="truncate text-gray-700">{label}</span><span className="font-semibold text-gray-900 ml-2">{num(v)}</span></div>
        </div>
      ))}
    </div>
  );
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-gray-400 border-b border-gray-100">{head.map((h, i) => <th key={h} className={`pb-2 font-medium px-1 ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-gray-50 last:border-0">{r.map((c, j) => <td key={j} className={`py-2 px-1 text-gray-700 ${j ? 'text-right' : ''}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const Empty = ({ text = 'No data yet. It fills in as people visit the website.' }) => <p className="text-sm text-gray-400 py-4 text-center">{text}</p>;
