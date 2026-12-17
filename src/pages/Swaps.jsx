import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Layout';
import api from '../lib/axios';
import { Repeat, Search, ArrowRight } from 'lucide-react';

// Every Skill Swap with both people and both sessions, so stuck offers,
// half-done swaps and no-shows are easy to spot.

const STATUSES = ['pending', 'accepted', 'completed', 'partial', 'expired', 'declined', 'cancelled'];

const STATUS_STYLE = {
  pending: 'bg-amber-50 text-amber-700',
  accepted: 'bg-emerald-50 text-emerald-700',
  completed: 'bg-blue-50 text-blue-700',
  partial: 'bg-orange-50 text-orange-700',
  expired: 'bg-gray-100 text-gray-500',
  declined: 'bg-red-50 text-red-600',
  cancelled: 'bg-gray-100 text-gray-500',
};

const SESSION_STYLE = {
  completed: 'text-emerald-600',
  paid_out: 'text-emerald-600',
  disputed: 'text-red-600',
  cancelled: 'text-gray-400 line-through',
  late_cancelled: 'text-gray-400 line-through',
};

const fmt = (iso, lang) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(lang === 'ka' ? 'ka-GE' : lang === 'ru' ? 'ru-RU' : 'en-GB', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tbilisi',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
};

const Person = ({ p }) => (
  <div className="flex items-center gap-2 min-w-0">
    {p?.profile_picture_url ? (
      <img src={p.profile_picture_url} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
    ) : (
      <div className="w-8 h-8 rounded-full bg-[#FDF0F3] text-[#89273B] flex items-center justify-center text-xs font-bold shrink-0">
        {(p?.full_name || '?').slice(0, 1)}
      </div>
    )}
    <div className="min-w-0">
      <p className="text-sm font-semibold text-gray-800 truncate">{p?.full_name || '—'}</p>
      <p className="text-xs text-gray-400 truncate">{p?.email || ''}</p>
    </div>
  </div>
);

const Swaps = () => {
  const { t, i18n } = useTranslation();
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    api.get('/admin/swaps', { params: status ? { status } : {} })
      .then((res) => {
        if (!alive) return;
        setRows(res.data?.swaps || []);
        setCounts(res.data?.counts || {});
      })
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [status]);

  // Switching the filter shows the loader until the new list arrives.
  const pick = (next) => {
    if (next === status) return;
    setLoading(true);
    setError(false);
    setStatus(next);
  };

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((s) => [
      s.proposer?.full_name, s.target_user?.full_name, s.proposer?.email, s.target_user?.email,
      s.proposer_service?.title, s.target_service?.title, s.target_category_name,
    ].some((v) => String(v || '').toLowerCase().includes(needle)));
  }, [rows, q]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const session = (b, giver, svc) => (
    <div className="text-xs">
      <span className="text-gray-500">{giver?.full_name?.split(' ')[0] || '—'}: </span>
      <span className="font-medium text-gray-700">{svc?.title || '—'}</span>
      {b ? (
        <span className={`ml-1 ${SESSION_STYLE[b.status] || 'text-gray-500'}`}>
          · {t(`swaps.session.${b.status}`, b.status)} · {fmt(b.scheduled_time, i18n.language)}
        </span>
      ) : null}
    </div>
  );

  return (
    <Layout>
      <div className="w-full">
        <div className="mb-4 lg:mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FDF0F3] flex items-center justify-center">
            <Repeat size={20} className="text-[#89273B]" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">{t('swaps.title')}</h1>
            <p className="text-sm text-gray-500">{t('swaps.subtitle')}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => pick('')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${status === '' ? 'bg-[#89273B] text-white border-[#89273B]' : 'bg-white text-gray-600 border-gray-200'}`}
          >
            {t('swaps.all')} · {total}
          </button>
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => pick(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${status === s ? 'bg-[#89273B] text-white border-[#89273B]' : 'bg-white text-gray-600 border-gray-200'}`}
            >
              {t(`swaps.status.${s}`)} · {counts[s] || 0}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl lg:rounded-3xl p-4 lg:p-6 shadow-sm border border-gray-100 w-full">
          <div className="relative mb-4 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('swaps.search')}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#89273B]/20"
            />
          </div>

          {loading ? (
            <div className="text-gray-500 text-sm">{t('swaps.loading')}</div>
          ) : error ? (
            <div className="text-red-600 text-sm">{t('swaps.error')}</div>
          ) : visible.length === 0 ? (
            <div className="text-gray-500 text-sm">{t('swaps.empty')}</div>
          ) : (
            <div className="flex flex-col divide-y divide-gray-100">
              {visible.map((s) => (
                <div key={s.id} className="py-4 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr_1.4fr_auto] gap-3 items-center">
                  <Person p={s.proposer} />
                  <ArrowRight size={16} className="text-gray-300 hidden lg:block" />
                  <Person p={s.target_user} />
                  <div className="flex flex-col gap-1 min-w-0">
                    {session(s.booking, s.proposer, s.proposer_service)}
                    {session(s.reverse_booking, s.target_user, s.target_service || (s.target_category_name ? { title: s.target_category_name } : null))}
                    {(s.cancel_reason || s.decline_reason) && (
                      <p className="text-xs text-gray-400 italic truncate">“{s.cancel_reason || s.decline_reason}”</p>
                    )}
                  </div>
                  <div className="flex lg:flex-col items-center lg:items-end gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLE[s.status] || 'bg-gray-100 text-gray-600'}`}>
                      {t(`swaps.status.${s.status}`, s.status)}
                    </span>
                    <span className="text-xs text-gray-400">
                      {s.status === 'pending' && s.expires_at
                        ? t('swaps.expires', { time: fmt(s.expires_at, i18n.language) })
                        : t('swaps.updated', { time: fmt(s.updated_at, i18n.language) })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Swaps;
