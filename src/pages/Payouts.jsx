import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banknote, Download, Send, RefreshCw } from 'lucide-react';
import api from '../lib/axios';
import { QueuePage, Panel, Card, Empty, Pill, Btn } from '../components/Queue';
import { useQueue, act, gel, day } from '../lib/queue';

// Brief task 11, plan B: each business morning the backend builds a batch of
// payouts from yesterday's completed card bookings. Download the bulk file,
// upload it to TBC Business Online, approve it there, then mark it sent here.

const Payouts = () => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const { data, loading, reload } = useQueue('/admin/payouts');
  const batches = data?.batches || [];
  const held = data?.held || [];

  const build = async () => {
    setBusy(true);
    const r = await act(() => api.post('/admin/payouts/build'), reload, t('queues.failed'));
    if (r?.data && !r.data.batch_id && !r.data.already_built) alert(t('queues.nothingToPay'));
    setBusy(false);
  };

  const download = async (b) => {
    try {
      const res = await api.get(`/admin/payouts/${b.id}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lifekit-payouts-${b.payout_date}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert(t('queues.failed'));
    }
  };

  const markSent = async (b) => {
    if (!window.confirm(t('queues.confirmSent', { total: gel(b.total_amount) }))) return;
    setBusy(true);
    await act(() => api.post(`/admin/payouts/${b.id}/sent`), reload, t('queues.failed'));
    setBusy(false);
  };

  return (
    <QueuePage
      icon={Banknote}
      title={t('queues.payoutsTitle')}
      subtitle={t('queues.payoutsSub')}
      actions={<Btn tone="ghost" disabled={busy} onClick={build}><RefreshCw size={14} className="inline mr-1" />{t('queues.buildNow')}</Btn>}
    >
      {held.length > 0 && (
        <div className="mb-4">
          <Panel>
            <h2 className="font-bold text-gray-800 mb-2">{t('queues.heldTitle')}</h2>
            <div className="flex flex-col gap-1 text-sm">
              {held.map((p) => (
                <div key={p.id} className="flex items-center gap-3 border-t border-gray-100 py-2">
                  <span className="font-semibold text-gray-800 flex-1">{p.provider?.full_name || p.provider?.email}</span>
                  <span>{gel(p.amount)}</span>
                  <Pill tone="amber">{t(`queues.hold_${p.hold_reason}`, p.hold_reason)}</Pill>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
      <Panel>
        <Empty loading={loading} empty={!batches.length} loadingText={t('queues.loading')} emptyText={t('queues.payoutsEmpty')}>
          <div className="flex flex-col gap-4">
            {batches.map((b) => {
              const ready = b.payouts.filter((p) => p.status === 'ready');
              return (
                <Card key={b.id}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-gray-800">{day(b.payout_date)}</h3>
                    <Pill tone={b.status === 'sent' ? 'green' : 'amber'}>{b.status === 'sent' ? t('queues.sent') : t('queues.waiting')}</Pill>
                    <span className="text-sm text-gray-500">{t('queues.payoutCount', { n: b.payouts.length })} · {gel(b.total_amount)}</span>
                    <div className="flex-1" />
                    {ready.length > 0 && (
                      <>
                        <Btn tone="ghost" onClick={() => download(b)}><Download size={14} className="inline mr-1" />{t('queues.bulkFile')}</Btn>
                        <Btn disabled={busy} onClick={() => markSent(b)}><Send size={14} className="inline mr-1" />{t('queues.markSent')}</Btn>
                      </>
                    )}
                  </div>
                  <table className="w-full text-sm">
                    <tbody>
                      {b.payouts.map((p) => (
                        <tr key={p.id} className="border-t border-gray-100">
                          <td className="py-2 pr-3 font-semibold text-gray-800">{p.holder_name || p.provider?.full_name || '—'}</td>
                          <td className="py-2 pr-3 font-mono text-xs text-gray-600">{p.iban || '—'}</td>
                          <td className="py-2 pr-3 text-gray-500">{t('queues.bookingsN', { n: p.booking_ids?.length || 0 })}</td>
                          <td className="py-2 pr-3 text-right font-semibold">{gel(p.amount)}</td>
                          <td className="py-2 text-right">
                            <Pill tone={p.status === 'sent' ? 'green' : p.status === 'held' ? 'amber' : 'blue'}>
                              {p.status === 'held' ? t(`queues.hold_${p.hold_reason}`, p.hold_reason) : t(`queues.payout_${p.status}`, p.status)}
                            </Pill>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Card>
              );
            })}
          </div>
        </Empty>
        <p className="text-xs text-gray-400 mt-4">{t('queues.bulkNote')}</p>
      </Panel>
    </QueuePage>
  );
};

export default Payouts;
