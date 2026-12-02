import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Flag, Star } from 'lucide-react';
import api from '../lib/axios';
import { QueuePage, Tabs, Panel, Card, Empty, Pill, Btn, Person } from '../components/Queue';
import { useQueue, act, day } from '../lib/queue';

// Brief tasks 9 and 10: reported listings and providers, plus providers
// flagged for a low rating or many reports. Warn, suspend or remove.

const Moderation = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState('pending');
  const [busy, setBusy] = useState(null);
  const { data, loading, reload } = useQueue('/admin/moderation', { status: tab });
  const reports = data?.reports || [];
  const flags = data?.flags || [];

  const run = async (key, action, body) => {
    let note = '';
    if (action === 'warn' || action === 'suspend') {
      note = window.prompt(t(action === 'warn' ? 'queues.warnPrompt' : 'queues.suspendPrompt')) || '';
      if (note.trim().length < 5) return;
    } else if (action === 'remove') {
      const v = window.prompt(t('queues.removePrompt'));
      if (v === null) return;
      note = v;
    } else if (!window.confirm(t(`queues.confirm_${action}`))) {
      return;
    }
    setBusy(key);
    await act(() => api.post('/admin/moderation/action', { action, note, ...body }), reload, t('queues.failed'));
    setBusy(null);
  };

  return (
    <QueuePage icon={Flag} title={t('queues.modTitle')} subtitle={t('queues.modSub', { rating: data?.thresholds?.rating ?? 3.5, reports: data?.thresholds?.reports ?? 3 })}>
      <Tabs tabs={[['pending', t('queues.tabOpen')], ['resolved', t('queues.tabResolved')]]} value={tab} onChange={setTab} />

      {tab === 'pending' && flags.length > 0 && (
        <div className="mb-4">
          <Panel>
            <h2 className="font-bold text-gray-800 mb-3">{t('queues.flagsTitle')}</h2>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {flags.map((p) => (
                <Card key={p.id}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Person p={p} />
                    <div className="flex-1" />
                    {p.low_rating && <Pill tone="amber"><Star size={12} /> {p.rating} ({p.reviews})</Pill>}
                    {p.many_reports && <Pill tone="red"><Flag size={12} /> {t('queues.reportsN', { n: p.reports })}</Pill>}
                    {p.provider_suspended_at && <Pill tone="gray">{t('queues.suspended')}</Pill>}
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Btn tone="ghost" disabled={busy === p.id} onClick={() => run(p.id, 'warn', { user_id: p.id })}>{t('queues.warn')}</Btn>
                    {p.provider_suspended_at
                      ? <Btn tone="ok" disabled={busy === p.id} onClick={() => run(p.id, 'unsuspend', { user_id: p.id })}>{t('queues.unsuspend')}</Btn>
                      : <Btn tone="danger" disabled={busy === p.id} onClick={() => run(p.id, 'suspend', { user_id: p.id })}>{t('queues.suspend')}</Btn>}
                  </div>
                </Card>
              ))}
            </div>
          </Panel>
        </div>
      )}

      <Panel>
        <h2 className="font-bold text-gray-800 mb-3">{t('queues.reportsTitle')}</h2>
        <Empty loading={loading} empty={!reports.length} loadingText={t('queues.loading')} emptyText={t('queues.reportsEmpty')}>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
            {reports.map((r) => (
              <Card key={r.id}>
                <div className="flex items-center gap-2 flex-wrap">
                  <Person p={r.reported} />
                  <div className="flex-1" />
                  <Pill tone={r.service ? 'brand' : 'gray'}>{r.service ? t('queues.listingReport') : t('queues.userReport')}</Pill>
                  {r.action && <Pill tone="green">{t(`queues.outcome_${r.action}`, r.action)}</Pill>}
                </div>
                {r.service && (
                  <div className="flex items-center gap-2 text-sm">
                    {r.service.image_urls?.[0] && <img src={r.service.image_urls[0]} alt="" className="w-10 h-10 rounded-lg object-cover" />}
                    <span className="font-semibold text-gray-800">{r.service.title}</span>
                    <Pill tone="gray">{r.service.status}</Pill>
                  </div>
                )}
                <div className="text-sm text-gray-700">
                  <p><span className="font-semibold">{r.reason}</span>{r.details ? ` — ${r.details}` : ''}</p>
                  <p className="text-xs text-gray-500 mt-1">{t('queues.reportedBy', { name: r.reporter?.full_name || r.reporter?.email || '—' })} · {day(r.created_at)}</p>
                </div>
                {r.status === 'pending' && (
                  <div className="flex gap-2 flex-wrap">
                    <Btn tone="ghost" disabled={busy === r.id} onClick={() => run(r.id, 'dismiss', { report_id: r.id })}>{t('queues.dismiss')}</Btn>
                    <Btn tone="ghost" disabled={busy === r.id} onClick={() => run(r.id, 'warn', { report_id: r.id })}>{t('queues.warn')}</Btn>
                    {r.service && <Btn tone="danger" disabled={busy === r.id} onClick={() => run(r.id, 'remove', { report_id: r.id })}>{t('queues.removeListing')}</Btn>}
                    <Btn tone="danger" disabled={busy === r.id} onClick={() => run(r.id, 'suspend', { report_id: r.id })}>{t('queues.suspend')}</Btn>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </Empty>
      </Panel>
    </QueuePage>
  );
};

export default Moderation;
