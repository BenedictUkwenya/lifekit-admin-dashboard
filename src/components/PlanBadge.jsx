import React from 'react';

const norm = (t) => {
  const v = String(t || 'free').toLowerCase();
  return v === 'business' ? 'pro' : v;
};

/** Small badge for the users table: current plan, marked when it was given. */
export default function PlanBadge({ user }) {
  const tier = norm(user.subscription_tier);
  const lifekitPlus = user.newcomer_tier === 'plus';
  if (tier === 'free' && !lifekitPlus) return <span className="text-xs text-gray-400">Free</span>;
  const given = !!user.granted_tier || !!user.granted_newcomer_tier;
  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      {tier !== 'free' && (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${tier === 'pro' ? 'bg-[#FDF0F3] text-[#89273B]' : 'bg-blue-50 text-blue-700'}`}>
          Helper {tier === 'pro' ? 'Pro' : 'Plus'}
        </span>
      )}
      {tier !== 'pro' && lifekitPlus && (
        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">LifeKit Plus</span>
      )}
      {given && <span className="text-[10px] uppercase tracking-wide text-emerald-700 font-bold">given</span>}
    </span>
  );
}
