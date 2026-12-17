import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Store, Clock } from 'lucide-react';
import api from '../lib/axios';
import { QueuePage, Tabs, Panel, Card, Empty, Pill, Btn, Person } from '../components/Queue';
import { useQueue, act, gel } from '../lib/queue';
import i18n from '../i18n';

// Brief tasks 9 and 10: new listings and edits to live listings, side by side.

const FIELDS = ['title', 'description', 'price', 'pricing_type', 'category_id', 'location_text', 'service_type', 'image_urls', 'service_options'];

function show(field, value, s) {
  if (value == null || value === '') return '—';
  if (field === 'price') return gel(value);
  if (field === 'category_id') return s?.category_name || s?.service_categories?.name || value;
  if (field === 'image_urls') {
    return (
      <div className="flex gap-1 flex-wrap">
        {(value || []).slice(0, 6).map((u) => <img key={u} src={u} alt="" className="w-14 h-14 rounded-lg object-cover" />)}
      </div>
    );
  }
  if (field === 'service_options') {
    // One line per service: name, price per unit, and the provider's note.
    const unit = (u) => (u === 'hour' || u === 'session' ? ` / ${i18n.t(`queues.unit_${u}`)}` : '');
    return (
      <ul className="space-y-1">
        {(value || []).map((o, i) => (
          <li key={o.id || i}>
            <span className="font-medium">{o.name}</span>
            {o.price != null && o.price !== '' ? <span> · {gel(o.price)}{unit(o.unit)}</span> : null}
            {o.note ? <span className="block text-xs text-gray-500">{o.note}</span> : null}
          </li>
        ))}
      </ul>
    );
  }
  return String(value);
}

const Listings = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState('pending');
  const [busy, setBusy] = useState(null);
  const { data, loading, reload } = useQueue('/admin/listings', { status: tab });
  const rows = data || [];

  const decide = async (s, decision) => {
    let reason;
    if (decision === 'reject') {
      reason = window.prompt(t('queues.rejectPrompt'));
      if (!reason || reason.trim().length < 5) return;
    }
    setBusy(s.id);
    await act(() => api.post(`/admin/listings/${s.id}/decision`, { decision, reason }), reload, t('queues.failed'));
    setBusy(null);
  };

  return (
    <QueuePage icon={Store} title={t('queues.listingsTitle')} subtitle={t('queues.listingsSub')}>
      <Tabs tabs={[['pending', t('queues.tabPending')], ['rejected', t('queues.tabRejected')], ['hidden', t('queues.tabHidden')]]} value={tab} onChange={setTab} />
      <Panel>
        <Empty loading={loading} empty={!rows.length} loadingText={t('queues.loading')} emptyText={t('queues.listingsEmpty')}>
          <div className="flex flex-col gap-4">
            {rows.map((s) => {
              const isEdit = s.kind === 'edit';
              const changed = isEdit ? FIELDS.filter((f) => s.proposed?.[f] !== undefined) : FIELDS;
              return (
                <Card key={s.id}>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Person p={s.profiles} />
                    <div className="flex-1" />
                    <Pill tone={isEdit ? 'blue' : 'brand'}>{isEdit ? t('queues.kindEdit') : t(`queues.kind_${s.kind}`, s.kind)}</Pill>
                    {s.hidden_reason && <Pill tone="gray">{t(`queues.hidden_${s.hidden_reason}`, s.hidden_reason)}</Pill>}
                    {s.working_days_waiting != null && (
                      <Pill tone="amber"><Clock size={12} /> {t('queues.daysWaiting', { n: s.working_days_waiting })}</Pill>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase text-gray-400">
                          <th className="py-1 pr-3 w-32">{t('queues.field')}</th>
                          <th className="py-1 pr-3">{isEdit ? t('queues.liveNow') : t('queues.listing')}</th>
                          {isEdit && <th className="py-1">{t('queues.proposed')}</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {changed.map((f) => (
                          <tr key={f} className="border-t border-gray-100 align-top">
                            <td className="py-2 pr-3 text-gray-500">{t(`queues.f_${f}`, f)}</td>
                            <td className={`py-2 pr-3 ${isEdit ? 'text-gray-500 line-through decoration-red-300' : 'text-gray-800'}`}>{show(f, s[f], s)}</td>
                            {isEdit && <td className="py-2 text-gray-900 bg-green-50/60 rounded">{show(f, s.proposed[f], s.proposed)}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {s.review_reason && <p className="text-sm text-red-600">{t('queues.reason')}: {s.review_reason}</p>}
                  {(s.status === 'pending' || s.pending_changes) && (
                    <div className="grid grid-cols-2 gap-2">
                      <Btn tone="danger" disabled={busy === s.id} onClick={() => decide(s, 'reject')}>{t('queues.reject')}</Btn>
                      <Btn disabled={busy === s.id} onClick={() => decide(s, 'approve')}>{t('queues.approve')}</Btn>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </Empty>
      </Panel>
    </QueuePage>
  );
};

export default Listings;
