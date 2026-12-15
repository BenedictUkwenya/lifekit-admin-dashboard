import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Banknote, Download, Send, RefreshCw, Landmark, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../lib/axios';
import { QueuePage, Panel, Card, Empty, Pill, Btn } from '../components/Queue';
import { useQueue, act, gel, day } from '../lib/queue';

// Brief task 11. Each business morning the backend builds a batch from
// yesterday's completed card bookings and (plan A) sends it to TBC through the
// BIS Transfers API; Grace approves it in TBC internet banking and LifeKit
// checks which transfers went through. Plan B (bulk CSV + "mark as sent")
// stays as a backup when TBC is not connected.

const BATCH_TONE = { ready: 'blue', submitted: 'amber', sent: 'green', partly_failed: 'red', failed: 'red' };
const PAYOUT_TONE = { ready: 'blue', held: 'amber', submitted: 'amber', sent: 'green', failed: 'red' };

const Payouts = () => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const { data, loading, reload } = useQueue('/admin/payouts');
  const batches = data?.batches || [];
  const held = data?.held || [];
  const failed = data?.failed || [];
  const bank = data?.bank || {};

  const build = async () => {
    setBusy(true);
    const r = await act(() => api.post('/admin/payouts/build'), reload, t('queues.failed'));
    if (r?.data && !r.data.batch_id && !r.data.already_built) alert(t('queues.nothingToPay'));
    setBusy(false);
  };

  const check = async () => {
    setBusy(true);
    const r = await act(() => api.post('/admin/payouts/check'), reload, t('queues.failed'));
    if (r?.data && !r.data.skipped) {
      alert(t('queues.checked', { paid: r.data.paid || 0, failed: r.data.failed || 0, pending: r.data.pending || 0 }));
    }
    setBusy(false);
  };

  const submit = async (b, n) => {
    if (!window.confirm(t('queues.confirmSendTbc', { n, total: gel(b.total_amount) }))) return;
    setBusy(true);
    const r = await act(() => api.post(`/admin/payouts/${b.id}/submit`), reload, t('queues.failed'));
    if (r?.data?.ok) alert(t('queues.sentToTbc'));
    setBusy(false);
  };

  const retry = async (p) => {
    setBusy(true);
    const r = await act(() => api.post(`/admin/payouts/payout/${p.id}/retry`), reload, t('queues.failed'));
    if (r?.data?.ok) alert(t('queues.retried'));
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

  const payoutLabel = (p) => {
    if (p.status === 'held') return t(`queues.hold_${p.hold_reason}`, p.hold_reason);
    return t(`queues.payout_${p.status}`, p.status);
  };

  return (
    <QueuePage
      icon={Banknote}
      title={t('queues.payoutsTitle')}
      subtitle={t('queues.payoutsSub')}
      actions={(
        <div className="flex gap-2">
          {bank.connected && (
            <Btn tone="ghost" disabled={busy} onClick={check}><Landmark size={14} className="inline mr-1" />{t('queues.checkTbc')}</Btn>
          )}
          <Btn tone="ghost" disabled={busy} onClick={build}><RefreshCw size={14} className="inline mr-1" />{t('queues.buildNow')}</Btn>
        </div>
      )}
    >
      {/* Bank connection */}
      <div className="mb-4 flex items-center gap-2 flex-wrap text-sm">
        <Pill tone={bank.connected ? (bank.test ? 'amber' : 'green') : 'gray'}>
          <Landmark size={12} />
          {bank.connected ? (bank.test ? t('queues.bankConnectedTest') : t('queues.bankConnectedLive')) : t('queues.bankNotConnected')}
        </Pill>
        {bank.connected && bank.debit_account && (
          <span className="text-gray-500">{t('queues.bankFrom', { account: bank.debit_account })}</span>
        )}
      </div>

      {failed.length > 0 && (
        <div className="mb-4">
          <Panel>
            <h2 className="font-bold text-red-700 mb-1 flex items-center gap-2"><AlertTriangle size={16} />{t('queues.failedTitle')}</h2>
            <p className="text-xs text-gray-500 mb-2">{t('queues.failedSub')}</p>
            <div className="flex flex-col gap-1 text-sm">
              {failed.map((p) => (
                <div key={p.id} className="flex items-center gap-3 border-t border-gray-100 py-2 flex-wrap">
                  <span className="font-semibold text-gray-800 min-w-[140px]">{p.holder_name || p.provider?.full_name || p.provider?.email}</span>
                  <span className="font-mono text-xs text-gray-500">{p.iban || '—'}</span>
                  <span className="font-semibold">{gel(p.amount)}</span>
                  <span className="text-red-600 text-xs flex-1">{p.bank_error || p.bank_status}</span>
                  {p.retry_count > 0 && <Pill>{t('queues.attempts', { n: p.retry_count + 1 })}</Pill>}
                  {bank.connected && (
                    <Btn tone="ghost" disabled={busy} onClick={() => retry(p)}><RotateCcw size={13} className="inline mr-1" />{t('queues.retry')}</Btn>
                  )}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}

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
              const canSend = bank.connected && !b.bank_batch_id && ready.length > 0;
              return (
                <Card key={b.id}>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-gray-800">{day(b.payout_date)}</h3>
                    <Pill tone={BATCH_TONE[b.status] || 'gray'}>{t(`queues.batch_${b.status}`, b.status)}</Pill>
                    {b.bank_status && <Pill tone="gray">{t('queues.bankStatus', { status: b.bank_status })}</Pill>}
                    <span className="text-sm text-gray-500">{t('queues.payoutCount', { n: b.payouts.length })} · {gel(b.total_amount)}</span>
                    <div className="flex-1" />
                    {canSend && (
                      <Btn disabled={busy} onClick={() => submit(b, ready.length)}><Send size={14} className="inline mr-1" />{t('queues.sendToTbc')}</Btn>
                    )}
                    {!b.bank_batch_id && ready.length > 0 && (
                      <>
                        <Btn tone="ghost" onClick={() => download(b)}><Download size={14} className="inline mr-1" />{t('queues.bulkFile')}</Btn>
                        {!bank.connected && (
                          <Btn disabled={busy} onClick={() => markSent(b)}><Send size={14} className="inline mr-1" />{t('queues.markSent')}</Btn>
                        )}
                      </>
                    )}
                  </div>
                  {b.bank_error && <p className="text-xs text-red-600 mt-1">{b.bank_error}</p>}
                  <table className="w-full text-sm">
                    <tbody>
                      {b.payouts.map((p) => (
                        <tr key={p.id} className="border-t border-gray-100">
                          <td className="py-2 pr-3 font-semibold text-gray-800">{p.holder_name || p.provider?.full_name || '—'}</td>
                          <td className="py-2 pr-3 font-mono text-xs text-gray-600">{p.iban || '—'}</td>
                          <td className="py-2 pr-3 text-gray-500">{t('queues.bookingsN', { n: p.booking_ids?.length || 0 })}</td>
                          <td className="py-2 pr-3 text-right font-semibold">{gel(p.amount)}</td>
                          <td className="py-2 text-right whitespace-nowrap">
                            {p.bank_movement_id && (
                              <span className="text-green-600 text-xs mr-2 inline-flex items-center gap-1" title={p.bank_movement_id}>
                                <CheckCircle2 size={12} />{t('queues.inStatement')}
                              </span>
                            )}
                            <Pill tone={PAYOUT_TONE[p.status] || 'gray'}>{payoutLabel(p)}</Pill>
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
        <p className="text-xs text-gray-400 mt-4">{bank.connected ? t('queues.bulkNoteTbc') : t('queues.bulkNote')}</p>
      </Panel>
    </QueuePage>
  );
};

export default Payouts;
