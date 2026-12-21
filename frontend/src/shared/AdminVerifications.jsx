import { Fragment, useEffect, useState } from 'react';
import { api } from './api';

const LABELS = {
  citizenship: 'Citizenship certificate', registration: 'Business registration', pan: 'PAN certificate',
  bank: 'Bank proof', other: 'Other document', categoryPrimary: 'Category document', categorySecondary: 'Additional category document',
};

export default function AdminVerifications() {
  const [list, setList] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/admin/verifications').then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const view = async (id, key) => {
    const tab = window.open('', '_blank');
    try {
      const res = await fetch(`/api/admin/verifications/${id}/documents/${key}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error();
      tab.location = URL.createObjectURL(await res.blob());
    } catch { tab?.close(); setError('Could not open the document'); }
  };

  const decide = async (id, status) => {
    const note = status === 'rejected' ? prompt('Reason for rejecting (the seller will see this)') ?? '' : '';
    try { await api(`/admin/verifications/${id}`, 'PATCH', { status, note }); load(); }
    catch (e) { setError(e.message); }
  };

  return (<>
    <h2 className="m-0 mb-4 text-[2rem] font-bold text-violet-700">Seller applications</h2>
    {error && <p className="m-0 mb-3 rounded-lg bg-red-50 px-3 py-2 text-red-700">{error}</p>}
    {!list.length && <p className="m-0 opacity-60">Nothing waiting for review.</p>}

    {list.map((v) => {
      const rows = [
        ['Applicant', `${v.user?.name}, ${v.user?.email}`],
        ['Registration no.', v.registrationNumber],
        ['PAN / VAT', `${v.pan} / ${v.vat || 'none'}`],
        ['Address', `${v.address}, ${v.city}`],
        ['Contact', `${v.phone}${v.businessEmail ? `, ${v.businessEmail}` : ''}`],
        ['Agreement accepted', v.agreedAt ? new Date(v.agreedAt).toLocaleString() : 'No'],
        ['Submitted', `${new Date(v.createdAt).toLocaleString()}${v.revisions > 0 ? ` · edited ${v.revisions}×, last on ${new Date(v.updatedAt).toLocaleString()}` : ''}`],
      ];
      return (
        <div key={v._id} className="mb-4 box-border flex flex-col gap-4 rounded-xl border border-solid border-[#e3e0f5] bg-white p-6 shadow-[0_4px_14px_#6d28d914]">
          <h3 className="m-0 text-xl font-bold">
            {v.businessName} <small className="text-sm font-normal capitalize opacity-60">({v.role})</small>
          </h3>

          <dl className="m-0 [display:grid] grid-cols-1 gap-x-3 gap-y-1.5 text-sm sm:grid-cols-[170px_1fr]">
            {rows.map(([key, value]) => (
              <Fragment key={key}>
                <dt className="opacity-60">{key}</dt>
                <dd className="m-0 break-words">{value}</dd>
              </Fragment>
            ))}
          </dl>

          <div className="flex flex-wrap gap-2">
            {v.documents.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => view(v._id, d.key)}
                className="cursor-pointer rounded-md border border-solid border-slate-300 bg-white px-3.5 py-2 text-sm text-[#102a43] hover:bg-slate-50"
              >
                {LABELS[d.key] || d.key}
              </button>
            ))}
            {!v.documents.length && <span className="text-sm opacity-60">No documents (old application, reject it)</span>}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => decide(v._id, 'approved')}
              className="cursor-pointer rounded-md border-0 bg-violet-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-800"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => decide(v._id, 'rejected')}
              className="cursor-pointer rounded-md border border-solid border-red-300 bg-white px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50"
            >
              Reject
            </button>
          </div>
        </div>
      );
    })}
  </>);
}