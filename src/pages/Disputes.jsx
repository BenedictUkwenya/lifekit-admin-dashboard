import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Layout';
import api from '../lib/axios';
import { AlertTriangle, Clock, Image as ImageIcon } from 'lucide-react';

// Brief task 4 / 10 / 12: both sides' accounts and photos, how many working
// days each dispute has been open, and three outcomes (full refund, full
// payment, partial refund where the admin enters what the customer gets back).

const gel = (n) => `${Number(n || 0).toFixed(2)} ₾`;

const Photos = ({ urls }) =>
  Array.isArray(urls) && urls.length > 0 ? (
    <div className="flex flex-wrap gap-2 mt-2">
      {urls.map((u) => (
        <a key={u} href={u} target="_blank" rel="noreferrer" className="block">
          <img src={u} alt="" className="w-16 h-16 object-cover rounded-lg border border-gray-200 hover:opacity-80" />
        </a>
      ))}
    </div>
  ) : null;

const Side = ({ title, body, photos, tone }) => (
  <div className={`rounded-xl p-3 border ${tone === 'red' ? 'bg-red-50/60 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
    <p className="text-xs text-gray-500 font-semibold uppercase mb-1 flex items-center gap-1">
      {title}
      {Array.isArray(photos) && photos.length > 0 && (
        <span className="inline-flex items-center gap-0.5 text-gray-400 normal-case font-normal">
          · <ImageIcon size={12} /> {photos.length}
        </span>
      )}
    </p>
    <p className="text-sm text-gray-700 whitespace-pre-line">{body}</p>
    <Photos urls={photos} />
  </div>
);

const Disputes = () => {
  const { t } = useTranslation();
  const [disputes, setDisputes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [notes, setNotes] = useState({});

  const fetchDisputes = async () => {
    try {
      const res = await api.get('/admin/disputes');
      setDisputes(res.data || []);
    } catch (error) {
      console.error('Disputes fetch error', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const resolve = async (item, verdict) => {
    const total = Number(item.charged_amount ?? item.bookings?.total_price ?? 0);
    let refund_amount;
    if (verdict === 'partial_refund') {
      const raw = window.prompt(t('disputes.refundAmountPrompt', { total: gel(total) }));
      if (raw == null) return;
      refund_amount = Number(String(raw).replace(',', '.').trim());
      if (!(refund_amount > 0 && refund_amount < total)) {
        alert(t('disputes.badAmount', { total: gel(total) }));
        return;
      }
      if (!window.confirm(t('disputes.partialConfirm', { refund: gel(refund_amount), capture: gel(total - refund_amount) }))) return;
    } else {
      const msg = verdict === 'refund_client' ? t('disputes.confirmRefund', { total: gel(total) }) : t('disputes.confirmPay');
      if (!window.confirm(msg)) return;
    }
    setBusy(item.booking_id);
    try {
      await api.post(`/admin/disputes/${item.booking_id}/resolve`, {
        verdict,
        refund_amount,
        note: notes[item.booking_id] || undefined,
      });
      await fetchDisputes();
    } catch (error) {
      console.error('Resolve dispute error', error);
      alert(error?.response?.data?.error || t('disputes.failed'));
    } finally {
      setBusy(null);
    }
  };

  const reasonLabel = (code) =>
    ({
      not_provided: t('disputes.reasonNotProvided'),
      not_as_described: t('disputes.reasonNotAsDescribed'),
      other: t('disputes.reasons.other'),
      client_no_show: t('disputes.reasonNoShow'),
    })[code];

  return (
    <Layout>
      <div className="w-full">
        <div className="mb-4 lg:mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FDF0F3] flex items-center justify-center">
            <AlertTriangle size={20} className="text-[#89273B]" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">{t('disputes.title')}</h1>
            <p className="text-sm text-gray-500">{t('disputes.subtitleOpen')}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl lg:rounded-3xl p-4 lg:p-8 shadow-sm border border-gray-100 w-full">
          {isLoading ? (
            <div className="text-gray-500 text-sm">{t('disputes.loading')}</div>
          ) : disputes.length === 0 ? (
            <div className="text-gray-500 text-sm">{t('disputes.noDisputes')}</div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {disputes.map((item) => {
                const b = item.bookings || {};
                const isBusy = busy === item.booking_id;
                const reason = reasonLabel(item.reason_code);
                return (
                  <div key={item.booking_id} className="border border-gray-100 rounded-2xl p-4 lg:p-6 bg-[#FAFAFA] flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{b.services?.title || '—'}</p>
                        <p className="text-xs text-gray-400 font-mono">
                          {item.booking_id?.slice(0, 8)}… · {b.client?.full_name || '—'} → {b.provider?.full_name || '—'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-gray-400 uppercase">{t('disputes.charged')}</p>
                        <p className="text-base font-bold text-[#89273B]">{gel(item.charged_amount ?? b.total_price)}</p>
                      </div>
                    </div>

                    <span
                      className={`self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.overdue ? 'bg-red-100 text-red-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      <Clock size={12} />
                      {t('disputes.daysOpen', { n: item.working_days_open ?? 0, target: item.decision_target_days ?? 5 })}
                      {item.overdue ? ` · ${t('disputes.overdue')}` : ''}
                    </span>

                    {(item.opened_by === 'provider' || item.is_swap) && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.opened_by === 'provider' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700">{t('disputes.openedByProvider')}</span>
                        )}
                        {item.is_swap && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">{t('disputes.swapSession')}</span>
                        )}
                      </div>
                    )}
                    {/* The side that opened the report first; the reply is the other side's. */}
                    <Side
                      tone="red"
                      title={`${t(item.opened_by === 'provider' ? 'disputes.providerSide' : 'disputes.customerSide')}${reason ? ` · ${reason}` : ''}`}
                      body={item.description || item.reason || t('disputes.noReason')}
                      photos={item.photos}
                    />
                    <Side
                      title={t(item.opened_by === 'provider' ? 'disputes.customerSide' : 'disputes.providerSide')}
                      body={item.provider_response || t(item.opened_by === 'provider' ? 'disputes.noCustomerReply' : 'disputes.noProviderReply')}
                      photos={item.provider_photos}
                    />

                    <textarea
                      rows={2}
                      value={notes[item.booking_id] || ''}
                      onChange={(e) => setNotes({ ...notes, [item.booking_id]: e.target.value })}
                      placeholder={t('disputes.resolutionNotes')}
                      className="w-full text-sm border border-gray-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-[#89273B]/20"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        disabled={isBusy}
                        onClick={() => resolve(item, 'refund_client')}
                        className="py-2.5 border border-red-200 text-red-600 rounded-xl text-xs sm:text-sm font-semibold hover:bg-red-50 disabled:opacity-50"
                      >
                        {t('disputes.fullRefund')}
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => resolve(item, 'partial_refund')}
                        className="py-2.5 border border-gray-300 text-gray-700 rounded-xl text-xs sm:text-sm font-semibold hover:bg-gray-100 disabled:opacity-50"
                      >
                        {t('disputes.partialRefund')}
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => resolve(item, 'pay_provider')}
                        className="py-2.5 bg-[#89273B] text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-[#722030] disabled:opacity-50"
                      >
                        {t('disputes.payProvider')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Disputes;
