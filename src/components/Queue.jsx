import React from 'react';
import Layout from './Layout';

// Shared pieces for Grace's review queues (brief task 10): header, tabs,
// card and empty/loading states. Data helpers are in lib/queue.js.

export function QueuePage({ icon, title, subtitle, actions, children }) {
  const Icon = icon;
  return (
    <Layout>
      <div className="w-full">
        <div className="mb-4 lg:mb-6 flex items-center gap-3 flex-wrap">
          <div className="w-10 h-10 rounded-xl bg-[#FDF0F3] flex items-center justify-center">
            <Icon size={20} className="text-[#89273B]" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">{title}</h1>
            {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
          </div>
          {actions}
        </div>
        {children}
      </div>
    </Layout>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-2 mb-4 flex-wrap">
      {tabs.map(([k, label]) => (
        <button
          key={k}
          onClick={() => onChange(k)}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${value === k ? 'bg-[#89273B] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Panel({ children }) {
  return <div className="bg-white rounded-2xl lg:rounded-3xl p-4 lg:p-8 shadow-sm border border-gray-100 w-full">{children}</div>;
}

export function Card({ children, className = '' }) {
  return <div className={`border border-gray-100 rounded-2xl p-4 lg:p-5 bg-[#FAFAFA] flex flex-col gap-3 ${className}`}>{children}</div>;
}

export function Empty({ loading, empty, loadingText, emptyText, children }) {
  if (loading) return <div className="text-gray-500 text-sm">{loadingText}</div>;
  if (empty) return <div className="text-gray-500 text-sm">{emptyText}</div>;
  return children;
}

export function Pill({ tone = 'gray', children }) {
  const tones = {
    gray: 'bg-gray-100 text-gray-600',
    green: 'bg-green-50 text-green-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-600',
    blue: 'bg-blue-50 text-blue-700',
    brand: 'bg-[#FDF0F3] text-[#89273B]',
  };
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Btn({ tone = 'primary', className = '', ...props }) {
  const tones = {
    primary: 'bg-[#89273B] text-white hover:bg-[#722030]',
    danger: 'border border-red-200 text-red-600 hover:bg-red-50',
    ghost: 'border border-gray-200 text-gray-700 hover:bg-gray-50',
    ok: 'border border-green-300 text-green-700 hover:bg-green-50',
  };
  return <button {...props} className={`px-3 py-2 rounded-xl text-sm font-semibold disabled:opacity-40 ${tones[tone]} ${className}`} />;
}

export function Person({ p, extra }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      {p?.profile_picture_url
        ? <img src={p.profile_picture_url} alt="" className="w-10 h-10 rounded-full object-cover" />
        : <div className="w-10 h-10 rounded-full bg-[#FDF0F3]" />}
      <div className="min-w-0">
        <p className="font-semibold text-gray-800 truncate">{p?.full_name || '—'}</p>
        <p className="text-xs text-gray-500 truncate">{p?.email || ''}{extra ? ` · ${extra}` : ''}</p>
      </div>
    </div>
  );
}
