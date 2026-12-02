import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlarmClock, ShieldCheck, FileSignature, Download, FileText } from 'lucide-react';
import api from '../lib/axios';
import { QueuePage, Panel, Empty, Pill, Btn } from '../components/Queue';
import { useQueue, gel, day, openSigned } from '../lib/queue';

// Brief task 10: three small read-mostly queues.

export const PaymentAlerts = () => {
  const { t } = useTranslation();
  const { data, loading } = useQueue('/admin/payment-alerts');
  const rows = data?.bookings || [];
  return (
    <QueuePage icon={AlarmClock} title={t('queues.alertsTitle')} subtitle={t('queues.alertsSub', { day: data?.alert_day ?? 27, days: data?.validity_days ?? 30 })}>
      <Panel>
        <Empty loading={loading} empty={!rows.length} loadingText={t('queues.loading')} emptyText={t('queues.alertsEmpty')}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-gray-400">
                <th className="py-1">{t('queues.booking')}</th><th>{t('queues.client')}</th><th>{t('queues.provider')}</th>
                <th>{t('queues.status')}</th><th className="text-right">{t('queues.amount')}</th><th className="text-right">{t('queues.holdDay')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-t border-gray-100">
                  <td className="py-2 pr-3 font-semibold text-gray-800">{b.services?.title || b.id.slice(0, 8)}</td>
                  <td className="pr-3">{b.client?.full_name || b.client?.email}</td>
                  <td className="pr-3">{b.provider?.full_name || b.provider?.email}</td>
                  <td className="pr-3"><Pill tone="blue">{b.status}</Pill></td>
                  <td className="pr-3 text-right">{gel(b.total_amount)}</td>
                  <td className="text-right"><Pill tone={b.days_left <= 1 ? 'red' : 'amber'}>{t('queues.dayOf', { n: b.hold_day, left: b.days_left })}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Empty>
      </Panel>
    </QueuePage>
  );
};

export const Certificates = () => {
  const { t } = useTranslation();
  const { data, loading } = useQueue('/admin/certificates');
  const rows = (data || []).filter((r) => r.state !== 'valid');
  const valid = (data || []).length - rows.length;
  return (
    <QueuePage icon={ShieldCheck} title={t('queues.certsTitle')} subtitle={t('queues.certsSub', { n: valid })}>
      <Panel>
        <Empty loading={loading} empty={!rows.length} loadingText={t('queues.loading')} emptyText={t('queues.certsEmpty')}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-gray-400">
                <th className="py-1">{t('queues.provider')}</th><th>{t('queues.issued')}</th><th>{t('queues.expires')}</th>
                <th>{t('queues.status')}</th><th>{t('queues.reminded')}</th><th />
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t border-gray-100">
                  <td className="py-2 pr-3 font-semibold text-gray-800">{c.profiles?.full_name || c.profiles?.email}</td>
                  <td className="pr-3">{day(c.issued_on)}</td>
                  <td className="pr-3">{day(c.expires_on)}</td>
                  <td className="pr-3"><Pill tone={c.state === 'expired' ? 'red' : 'amber'}>{t(`queues.cert_${c.state}`)}</Pill></td>
                  <td className="pr-3">{c.reminder_sent_at ? day(c.reminder_sent_at) : '—'}</td>
                  <td className="text-right">{c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-[#89273B] font-semibold">{t('queues.view')}</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Empty>
      </Panel>
    </QueuePage>
  );
};

export const Agreements = () => {
  const { t } = useTranslation();
  const { data, loading } = useQueue('/admin/agreements');
  const [exporting, setExporting] = useState(false);
  const rows = data || [];

  const exportAll = async () => {
    setExporting(true);
    try {
      const res = await api.post('/admin/agreements/export');
      if (res.data?.url) window.open(res.data.url, '_blank', 'noopener');
    } catch (e) {
      alert(e?.response?.data?.error || t('queues.failed'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <QueuePage
      icon={FileSignature}
      title={t('queues.agreementsTitle')}
      subtitle={t('queues.agreementsSub', { n: rows.length })}
      actions={<Btn disabled={exporting || !rows.length} onClick={exportAll}><Download size={14} className="inline mr-1" />{exporting ? t('queues.preparing') : t('queues.downloadZip')}</Btn>}
    >
      <Panel>
        <Empty loading={loading} empty={!rows.length} loadingText={t('queues.loading')} emptyText={t('queues.agreementsEmpty')}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-gray-400">
                <th className="py-1">{t('queues.name')}</th><th>{t('queues.idNumber')}</th><th>{t('queues.version')}</th><th>{t('queues.signedAt')}</th><th />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-t border-gray-100">
                  <td className="py-2 pr-3"><p className="font-semibold text-gray-800">{a.full_name}</p><p className="text-xs text-gray-500">{a.profiles?.email}</p></td>
                  <td className="pr-3 font-mono text-xs">{a.id_number || '—'}</td>
                  <td className="pr-3">v{a.version}</td>
                  <td className="pr-3">{new Date(a.signed_at).toLocaleString()}</td>
                  <td className="text-right">
                    <button onClick={() => openSigned(`/admin/agreements/${a.id}/pdf`, t('queues.failed'))} className="text-[#89273B] font-semibold inline-flex items-center gap-1">
                      <FileText size={14} /> PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Empty>
      </Panel>
    </QueuePage>
  );
};
