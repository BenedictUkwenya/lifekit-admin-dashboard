import React, { useMemo, useState } from 'react';
import { X, Crown, Sparkles } from 'lucide-react';
import api from '../lib/axios';

// Plans an admin gives by hand. They are kept apart from App Store
// purchases: the user always gets whichever plan is higher, and a store
// renewal or cancellation never lowers a plan given here.

const SIDES = {
  helper: { label: 'Helper plan', tiers: ['free', 'plus', 'pro'], names: { free: 'Free', plus: 'Helper Plus', pro: 'Helper Pro' } },
  newcomer: { label: 'LifeKit Plus', tiers: ['free', 'plus'], names: { free: 'Free', plus: 'LifeKit Plus' } },
};

const PRESETS = [
  { label: '1 month', months: 1 },
  { label: '3 months', months: 3 },
  { label: '1 year', months: 12 },
  { label: 'No end date', months: null },
];

const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'no end date');

const toInputDate = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

const addMonths = (months) => {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return toInputDate(d);
};

const norm = (t) => {
  const v = String(t || 'free').toLowerCase();
  return v === 'business' ? 'pro' : v;
};

const PlanGrantModal = ({ user, onClose, onSaved }) => {
  const [side, setSide] = useState('helper');
  const current = useMemo(() => (side === 'helper'
    ? { tier: norm(user.granted_tier) || 'free', expiry: user.granted_expiry }
    : { tier: user.granted_newcomer_tier || 'free', expiry: user.granted_newcomer_expiry }), [side, user]);
  const [tier, setTier] = useState(current.tier || 'free');
  const [endDate, setEndDate] = useState(current.expiry ? toInputDate(current.expiry) : addMonths(1));
  const [noEnd, setNoEnd] = useState(!!current.tier && current.tier !== 'free' && !current.expiry);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const switchSide = (next) => {
    setSide(next);
    const c = next === 'helper'
      ? { tier: norm(user.granted_tier) || 'free', expiry: user.granted_expiry }
      : { tier: user.granted_newcomer_tier || 'free', expiry: user.granted_newcomer_expiry };
    setTier(c.tier || 'free');
    setEndDate(c.expiry ? toInputDate(c.expiry) : addMonths(1));
    setNoEnd(!!c.tier && c.tier !== 'free' && !c.expiry);
    setError('');
  };

  const save = async () => {
    setError('');
    if (tier !== 'free' && !noEnd && !endDate) {
      setError('Pick an end date, or choose "No end date".');
      return;
    }
    setSaving(true);
    try {
      // End of the chosen day, so "until 31 Jan" includes 31 Jan.
      const expires_at = tier === 'free' || noEnd ? null : new Date(`${endDate}T23:59:59`).toISOString();
      await api.put(`/admin/users/${user.id}/plan`, { side, tier, expires_at });
      await onSaved();
    } catch (e) {
      setError(e?.response?.data?.error || 'Could not update the plan.');
    } finally {
      setSaving(false);
    }
  };

  const conf = SIDES[side];
  const givenNow = current.tier && current.tier !== 'free'
    ? `${conf.names[current.tier]} until ${fmt(current.expiry)}`
    : 'nothing given';

  return (
    <>
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose}></div>
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
        <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-gray-100 p-6">
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Crown size={18} className="text-emerald-700" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">Give a plan</h3>
                <p className="text-xs text-gray-500">To {user.full_name || user.email}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full"><X size={18} /></button>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl mb-4">
            {Object.entries(SIDES).map(([key, s]) => (
              <button
                key={key}
                onClick={() => switchSide(key)}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${side === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-gray-500 mb-2">Given now: <span className="font-semibold text-gray-700">{givenNow}</span></p>

          <label className="block text-xs font-semibold text-gray-600 mb-1">Plan</label>
          <div className="flex gap-2 mb-4">
            {conf.tiers.map((t) => (
              <button
                key={t}
                onClick={() => setTier(t)}
                className={`flex-1 py-2.5 rounded-lg border text-sm font-semibold transition-colors ${
                  tier === t ? 'border-[#89273B] bg-[#FDF0F3] text-[#89273B]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t === 'free' ? 'None' : conf.names[t]}
              </button>
            ))}
          </div>

          {tier !== 'free' && (
            <>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Ends</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      if (p.months == null) setNoEnd(true);
                      else { setNoEnd(false); setEndDate(addMonths(p.months)); }
                    }}
                    className="px-3 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {noEnd ? (
                <p className="text-sm text-gray-700 mb-4">Stays until you remove it.</p>
              ) : (
                <input
                  type="date"
                  value={endDate}
                  min={toInputDate(new Date(Date.now() + 86400000))}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full mb-4 p-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#89273B]"
                />
              )}
            </>
          )}

          <div className="flex items-start gap-2 text-xs text-gray-500 bg-gray-50 rounded-lg p-3 mb-4">
            <Sparkles size={14} className="text-emerald-600 mt-0.5 shrink-0" />
            <span>
              Free for the user. If they also pay through the App Store, they get whichever plan is higher.
              {side === 'helper' && ' Helper Pro includes LifeKit Plus.'}
            </span>
          </div>

          {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-lg font-semibold text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="flex-1 py-2.5 bg-[#89273B] text-white rounded-lg font-semibold text-sm hover:bg-[#722030] disabled:opacity-60 shadow-lg shadow-red-900/20"
            >
              {saving ? 'Saving…' : tier === 'free' ? 'Remove given plan' : 'Give plan'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default PlanGrantModal;
