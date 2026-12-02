import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Layout';
import api from '../lib/axios';
import { BadgeCheck, Check, X, Clock, AlertTriangle, FileText, Landmark, FileSignature } from 'lucide-react';
import { Pill } from '../components/Queue';

// Brief tasks 6 and 10: "Providers to verify". Each provider shows the
// checklist, the identity result (name on ID, document, scores) and whether
// the ID name matches the profile name, their documents (skills proof,
// criminal record certificate), payout bank account with the name check and
// proof, and the signed agreement. Grace approves or rejects with a reason.
// Approving the provider also accepts the documents and bank account shown.

const TABS = ['pending', 'payout', 'documents', 'review', 'approved', 'rejected'];
const DOC_TONE = { approved: 'green', rejected: 'red', pending: 'amber' };

const Tick = ({ ok, label }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${ok ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
    {ok ? <Check size={12} /> : <X size={12} />} {label}
  </span>
);

const Verifications = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState('pending');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);

  const load = async (status = tab) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/verifications', { params: { status } });
      setRows(res.data || []);
    } catch (e) {
      console.error(e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const decide = async (row, decision) => {
    let reason;
    if (decision === 'reject') {
      reason = window.prompt(t('verif.rejectPrompt'));
      if (!reason || reason.trim().length < 5) return;
    } else if (!window.confirm(t('verif.approveConfirm', { name: row.full_name || row.email }))) {
      return;
    }
    setBusy(row.id);
    try {
      await api.post(`/admin/verifications/${row.id}/decision`, { decision, reason });
      await load();
    } catch (e) {
      alert(e?.response?.data?.error || t('verif.failed'));
    } finally {
      setBusy(null);
    }
  };

  const reviewItem = async (row, path, decision) => {
    let reason;
    if (decision === 'reject') {
      reason = window.prompt(t('verif.rejectPrompt'));
      if (!reason || reason.trim().length < 5) return;
    }
    setBusy(row.id);
    try {
      await api.post(path, { decision, reason });
      await load();
    } catch (e) {
      alert(e?.response?.data?.error || t('verif.failed'));
    } finally {
      setBusy(null);
    }
  };

  const decideIdentity = async (row, decision) => {
    if (!row.identity?.id) return;
    if (!window.confirm(decision === 'approve' ? t('verif.idApproveConfirm') : t('verif.idRejectConfirm'))) return;
    setBusy(row.id);
    try {
      await api.post(`/admin/identity/${row.identity.id}/decision`, { decision });
      await load();
    } catch (e) {
      alert(e?.response?.data?.error || t('verif.failed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Layout>
      <div className="w-full">
        <div className="mb-4 lg:mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FDF0F3] flex items-center justify-center">
            <BadgeCheck size={20} className="text-[#89273B]" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">{t('verif.title')}</h1>
            <p className="text-sm text-gray-500">{t('verif.subtitle')}</p>
          </div>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {TABS.map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === k ? 'bg-[#89273B] text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
            >
              {t(`verif.tab_${k}`)}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl lg:rounded-3xl p-4 lg:p-8 shadow-sm border border-gray-100 w-full">
          {loading ? (
            <div className="text-gray-500 text-sm">{t('disputes.loading')}</div>
          ) : rows.length === 0 ? (
            <div className="text-gray-500 text-sm">{t('verif.empty')}</div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {rows.map((r) => {
                const idv = r.identity;
                const isBusy = busy === r.id;
                return (
                  <div key={r.id} className="border border-gray-100 rounded-2xl p-4 lg:p-6 bg-[#FAFAFA] flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      {r.profile_picture_url ? (
                        <img src={r.profile_picture_url} alt="" className="w-11 h-11 rounded-full object-cover" />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-[#FDF0F3]" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-800 truncate">{r.full_name || '—'}</p>
                        <p className="text-xs text-gray-500 truncate">{r.email} · {r.verified_phone || t('verif.noPhone')}</p>
                      </div>
                      {r.working_days_waiting != null && (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-full">
                          <Clock size={12} /> {t('verif.waiting', { n: r.working_days_waiting })}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Tick ok={r.email_confirmed} label={t('verif.email')} />
                      <Tick ok={!!r.phone_verified_at} label={t('verif.phone')} />
                      <Tick ok={!!r.age_confirmed_at} label="18+" />
                      <Tick ok={idv?.status === 'approved'} label={t('verif.identity')} />
                      {(r.checks?.provider_steps || []).filter((k) => ['skills', 'certificate', 'agreement', 'payout'].includes(k)).map((k) => (
                        <Tick key={k} ok={r.checks?.steps?.[k]} label={t(`verif.step_${k}`)} />
                      ))}
                    </div>

                    <div className="rounded-xl border border-gray-100 bg-white p-3 text-sm">
                      <p className="text-xs text-gray-500 font-semibold uppercase mb-1">{t('verif.idResult')}</p>
                      {idv ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-700">
                          <span className="text-gray-500">{t('verif.status')}</span><span className="font-semibold">{idv.status} ({idv.didit_status || '—'})</span>
                          <span className="text-gray-500">{t('verif.nameOnId')}</span>
                          <span className={`font-semibold ${r.name_matches_id === false ? 'text-red-600' : ''}`}>
                            {idv.full_name || '—'} {r.name_matches_id === false && <AlertTriangle size={13} className="inline" />}
                          </span>
                          <span className="text-gray-500">{t('verif.document')}</span><span>{idv.document_type || '—'} · {idv.document_number || '—'}</span>
                          <span className="text-gray-500">{t('verif.dob')}</span><span>{idv.date_of_birth || '—'}</span>
                          <span className="text-gray-500">{t('verif.country')}</span><span>{idv.issuing_state || idv.nationality || '—'}</span>
                          <span className="text-gray-500">{t('verif.scores')}</span>
                          <span>{t('verif.liveness')} {idv.liveness_score ?? '—'} · {t('verif.face')} {idv.face_match_score ?? '—'}</span>
                        </div>
                      ) : (
                        <p className="text-gray-500">{t('verif.noId')}</p>
                      )}
                      {Array.isArray(idv?.warnings) && idv.warnings.length > 0 && (
                        <p className="mt-2 text-xs text-amber-700">⚠ {idv.warnings.join(' · ')}</p>
                      )}
                      {idv?.session_id && (
                        <p className="mt-2 text-xs text-gray-400">{t('verif.diditHint')} {idv.session_id.slice(0, 8)}…</p>
                      )}
                    </div>

                    {(r.documents || []).filter((d) => d.kind !== 'payout_proof').length > 0 && (
                      <div className="rounded-xl border border-gray-100 bg-white p-3 text-sm">
                        <p className="text-xs text-gray-500 font-semibold uppercase mb-2">{t('verif.documents')}</p>
                        {(r.documents || []).filter((d) => d.kind !== 'payout_proof').map((d) => (
                          <div key={d.id} className="flex items-center gap-2 py-1.5 border-t border-gray-50 first:border-0 flex-wrap">
                            <FileText size={14} className="text-[#89273B]" />
                            <a href={d.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-gray-800 hover:underline">
                              {t(`verif.doc_${d.kind}`)}{d.note ? ` — ${d.note}` : ''}
                            </a>
                            {d.issued_on && <span className="text-xs text-gray-500">{t('verif.issued')} {d.issued_on} · {t('verif.expires')} {d.expires_on}</span>}
                            <div className="flex-1" />
                            <Pill tone={DOC_TONE[d.status] || 'gray'}>{d.status}</Pill>
                            {d.status === 'pending' && (
                              <>
                                <button disabled={isBusy} onClick={() => reviewItem(r, `/admin/documents/${d.id}/decision`, 'reject')} className="text-xs text-red-600 font-semibold">{t('verif.reject')}</button>
                                <button disabled={isBusy} onClick={() => reviewItem(r, `/admin/documents/${d.id}/decision`, 'approve')} className="text-xs text-green-700 font-semibold">{t('verif.approve')}</button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {r.payout_account && (
                      <div className={`rounded-xl border p-3 text-sm bg-white ${r.payout_account.name_matches_id === false ? 'border-red-200' : 'border-gray-100'}`}>
                        <p className="text-xs text-gray-500 font-semibold uppercase mb-1 flex items-center gap-1"><Landmark size={12} /> {t('verif.bank')}</p>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-700">
                          <span className="text-gray-500">{t('verif.holder')}</span>
                          <span className={`font-semibold ${r.payout_account.name_matches_id === false ? 'text-red-600' : ''}`}>
                            {r.payout_account.holder_name} {r.payout_account.name_matches_id === false && <AlertTriangle size={13} className="inline" />}
                          </span>
                          <span className="text-gray-500">IBAN</span><span className="font-mono text-xs">{r.payout_account.iban}</span>
                          <span className="text-gray-500">{t('verif.status')}</span><span><Pill tone={DOC_TONE[r.payout_account.status] || 'gray'}>{r.payout_account.status}</Pill></span>
                        </div>
                        {r.payout_account.name_matches_id === false && <p className="mt-2 text-xs text-red-600">{t('verif.bankMismatch')}</p>}
                        <div className="flex items-center gap-3 mt-2">
                          {(() => {
                            const proof = (r.documents || []).find((d) => d.id === r.payout_account.proof_document_id);
                            return proof?.url
                              ? <a href={proof.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-[#89273B]">{t('verif.viewProof')}</a>
                              : <span className="text-xs text-gray-400">{t('verif.noProof')}</span>;
                          })()}
                          <div className="flex-1" />
                          {r.payout_account.status === 'pending' && (
                            <>
                              <button disabled={isBusy} onClick={() => reviewItem(r, `/admin/payout-accounts/${r.id}/decision`, 'reject')} className="text-xs text-red-600 font-semibold">{t('verif.reject')}</button>
                              <button disabled={isBusy} onClick={() => reviewItem(r, `/admin/payout-accounts/${r.id}/decision`, 'approve')} className="text-xs text-green-700 font-semibold">{t('verif.approve')}</button>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {r.agreement && (
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <FileSignature size={12} /> {t('verif.signed', { version: r.agreement.version, date: new Date(r.agreement.signed_at).toLocaleDateString(), name: r.agreement.full_name })}
                      </p>
                    )}

                    {r.provider_review_reason && <p className="text-sm text-red-600">{t('verif.reason')}: {r.provider_review_reason}</p>}

                    {idv?.status === 'review' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button disabled={isBusy} onClick={() => decideIdentity(r, 'reject')} className="py-2 border border-red-200 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-50 disabled:opacity-50">
                          {t('verif.idReject')}
                        </button>
                        <button disabled={isBusy} onClick={() => decideIdentity(r, 'approve')} className="py-2 border border-green-300 text-green-700 rounded-xl text-sm font-semibold hover:bg-green-50 disabled:opacity-50">
                          {t('verif.idApprove')}
                        </button>
                      </div>
                    )}

                    {['pending', 'rejected', 'approved'].includes(r.provider_review_status) && (
                      <div className="grid grid-cols-2 gap-2">
                        <button disabled={isBusy || r.provider_review_status === 'rejected'} onClick={() => decide(r, 'reject')} className="py-2.5 border border-red-200 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-50 disabled:opacity-40">
                          {t('verif.reject')}
                        </button>
                        <button disabled={isBusy || r.provider_review_status === 'approved'} onClick={() => decide(r, 'approve')} className="py-2.5 bg-[#89273B] text-white rounded-xl text-sm font-semibold hover:bg-[#722030] disabled:opacity-40">
                          {t('verif.approve')}
                        </button>
                      </div>
                    )}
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

export default Verifications;
