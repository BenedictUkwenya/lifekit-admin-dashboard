import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Layout';
import api from '../lib/axios';
import { format, isFuture, isPast } from 'date-fns';
import { Search, Clock, CheckCircle, Calendar, AlertTriangle, Download } from 'lucide-react';

const Transactions = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [overdueJobs, setOverdueJobs] = useState(0);
  const [totals, setTotals] = useState(null);
  const [nudgeLoadingById, setNudgeLoadingById] = useState({});
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('All'); // 'All', 'Completed', 'Upcoming'
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchBookings();
  }, []);

  // --- 1. FILTER LOGIC ---
  useEffect(() => {
    let result = bookings;

    // A. Filter by Tab
    if (statusFilter === 'Completed') {
      result = result.filter(b => b.status === 'completed' || b.status === 'active'); 
    } else if (statusFilter === 'Upcoming') {
      // Logic: Status is 'confirmed' OR 'pending' AND date is in future
      result = result.filter(b => 
        (b.status === 'booked' || b.status === 'requested') && 
        isFuture(new Date(b.scheduled_time || b.created_at))
      );
    }

    // B. Filter by Search (Service Provider Name)
    if (searchTerm) {
      const lowerTerm = searchTerm.toLowerCase();
      result = result.filter(b => 
        b.services?.profiles?.full_name?.toLowerCase().includes(lowerTerm) ||
        b.services?.title?.toLowerCase().includes(lowerTerm)
      );
    }

    setFilteredBookings(result);
  }, [bookings, statusFilter, searchTerm]);

  const fetchBookings = async () => {
    try {
      const res = await api.get('/admin/bookings/all');
      const payload = Array.isArray(res.data)
        ? { bookings: res.data, stats: {} }
        : (res.data || {});
      const bookingRows = payload.bookings || [];
      const computedOverdueJobs = bookingRows.filter(isBookingOverdue).length;

      setBookings(bookingRows);
      setFilteredBookings(bookingRows);
      setOverdueJobs(payload.stats?.overdue_jobs ?? computedOverdueJobs);
      setTotals(payload.totals || null);
    } catch (error) {
      console.error("Failed to load bookings", error);
    } finally {
      setLoading(false);
    }
  };

  const handleNudge = async (bookingId) => {
    setNudgeLoadingById((prev) => ({ ...prev, [bookingId]: true }));
    try {
      await api.post(`/admin/bookings/${bookingId}/nudge`);
      window.alert('High-priority nudge sent to client and provider.');
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Failed to send nudge.';
      window.alert(message);
    } finally {
      setNudgeLoadingById((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  return (
    <Layout>
      <div className="mb-6 lg:mb-8">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-800 mb-4 lg:mb-6">Track Bookings</h1>

        {/* --- HEADER: FILTERS & SEARCH --- */}
        {/* Where the money goes (payments brief step 4) */}
        {totals && (
          <div className="mb-4 lg:mb-6 bg-white rounded-2xl border border-gray-100 shadow-sm p-4 lg:p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-700">Money (bookings shown below)</p>
              <button
                onClick={() => exportCsv(filteredBookings)}
                className="flex items-center gap-1 text-xs font-semibold text-[#89273B] px-3 py-1.5 rounded-full bg-[#F9EAEB] hover:bg-pink-100"
              >
                <Download size={14} /> Export CSV
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                ['Captured', totals.captured],
                ['LifeKit fees (5%)', totals.service_fee],
                ['Flitt fees', totals.flitt_fee],
                ['Provider shares', totals.provider_share],
                ['LifeKit net', totals.lifekit_net],
              ].map(([label, v]) => (
                <div key={label} className="rounded-xl bg-gray-50 px-3 py-2">
                  <p className="text-[11px] text-gray-500 font-medium">{label}</p>
                  <p className="text-base font-bold text-gray-900">{gel(v)}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-gray-400">Flitt fees are estimated (2% Georgian / 2.5% foreign cards) until Flitt reports its own figure. Held money is not counted until it is captured.</p>
          </div>
        )}

        <div className="mb-4 lg:mb-6">
          <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-4 lg:p-5 max-w-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-red-500 uppercase tracking-wide">Overdue Jobs</p>
                <p className="text-2xl lg:text-3xl font-bold text-red-600 mt-1">{overdueJobs}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <AlertTriangle className="text-red-500" size={20} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 lg:gap-4">
          
          {/* Tabs */}
          <div className="flex gap-2 lg:gap-4 overflow-x-auto w-full sm:w-auto">
            {['All', 'Completed', 'Upcoming'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`flex items-center gap-1 lg:gap-2 px-4 lg:px-6 py-2 lg:py-2.5 rounded-full font-medium text-xs lg:text-sm transition-all whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-[#89273B] text-white shadow-lg shadow-red-900/20'
                    : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {tab === 'All' && <div className="w-2 h-2 rounded-full bg-white/50" />}
                {tab === 'Completed' && <CheckCircle size={14} />}
                {tab === 'Upcoming' && <Clock size={14} />}
                {tab}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:flex-1 lg:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 size-4 lg:size-5" />
            <input 
              type="text" 
              placeholder="Search..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 lg:pl-12 pr-4 py-2 lg:py-3 bg-white rounded-full text-xs lg:text-sm border border-gray-100 shadow-sm focus:outline-none focus:border-[#89273B] focus:ring-1 focus:ring-[#89273B]" 
            />
          </div>
        </div>
      </div>

      {/* --- CONTENT: BOOKING CARDS --- */}
      {loading ? (
        <div className="flex justify-center p-10 text-gray-500">Loading bookings...</div>
      ) : filteredBookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Calendar size={64} className="mb-4 opacity-20" />
          <p>No bookings found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onNudge={handleNudge}
              isNudging={!!nudgeLoadingById[booking.id]}
            />
          ))}
        </div>
      )}
    </Layout>
  );
};

// --- INDIVIDUAL CARD COMPONENT ---
const BookingCard = ({ booking, onNudge, isNudging }) => {
  const [expanded, setExpanded] = useState(true);

  // 1. Extract Data
  const provider = booking.services?.profiles;
  const service = booking.services;
  const date = new Date(booking.scheduled_time || booking.created_at);
  const isDatePast = isPast(date); // Check if date is in the past
  const isOverdue = isBookingOverdue(booking);
  const m = booking.money;
  
  // 2. Logic: Status Badge
  // Default State
  let statusBadge = { label: 'Upcoming', bg: 'bg-blue-50', text: 'text-blue-600' };

  if (booking.status === 'completed') {
    statusBadge = { label: 'Completed', bg: 'bg-green-50', text: 'text-green-600' };
  } 
  else if (['cancelled', 'late_cancelled'].includes(booking.status)) {
    statusBadge = { label: booking.status === 'late_cancelled' ? 'Late cancelled' : 'Cancelled', bg: 'bg-red-50', text: 'text-red-600' };
  }
  else if (booking.status === 'refunded') {
    statusBadge = { label: 'Refunded', bg: 'bg-gray-100', text: 'text-gray-600' };
  }
  else if (booking.status === 'awaiting_confirmation') {
    statusBadge = { label: 'Awaiting confirmation', bg: 'bg-amber-50', text: 'text-amber-600' };
  }
  // LOGIC FIX HERE:
  else if (isDatePast) {
    if (booking.status === 'booked') {
      statusBadge = { label: 'Overdue', bg: 'bg-red-50', text: 'text-red-600' };
    } else if (booking.status === 'requested') {
      // Requested + past = the provider never answered.
      statusBadge = { label: 'Expired', bg: 'bg-gray-100', text: 'text-gray-500' };
    }
  }

  // 3. Logic: Calculate Qty (Hours) based on Price
  // If Total is 200 and Hourly Rate is 50, then Qty is 4.
  const hourlyRate = service?.price || 50; // Fallback to avoid div by zero
  const calculatedHours = Math.max(1, Math.round(booking.total_price / hourlyRate));

  return (
    <div className={`bg-white rounded-xl lg:rounded-[2rem] p-4 lg:p-6 shadow-sm border flex flex-col transition-transform hover:scale-[1.01] ${isOverdue ? 'border-red-200 bg-red-50/30' : 'border-gray-100'}`}>
      
      {/* Header: Provider Info & Status */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-3 lg:mb-4">
        <div className="flex gap-2 lg:gap-3 min-w-0">
          {/* Avatar */}
          <div className="w-10 lg:w-12 h-10 lg:h-12 rounded-lg lg:rounded-2xl bg-[#2C5F68] overflow-hidden shrink-0"> 
             {provider?.profile_picture_url && (
               <img src={provider.profile_picture_url} className="w-full h-full object-cover" alt="Provider"/>
             )}
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-gray-900 text-sm lg:text-base truncate">{provider?.full_name || 'Unknown'}</h3>
            <p className="text-xs text-gray-500">{booking.status === 'requested' ? 'Requested' : 'Finished'}</p>
          </div>
        </div>
        
        {/* Status Badge */}
        <span className={`px-2 py-0.5 lg:px-3 lg:py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusBadge.bg} ${statusBadge.text} shrink-0`}>
          {statusBadge.label}
        </span>
      </div>

      {/* Date Row */}
      <div className="flex justify-between items-center text-xs lg:text-sm text-gray-600 mb-3 lg:mb-6 pb-3 lg:pb-4 border-b border-gray-50">
        <span className="truncate">{format(date, 'EEE. MMM d')}</span>
        <span className="whitespace-nowrap ml-2">{calculatedHours}h</span>
      </div>

      {/* Services Table (Collapsible) */}
      {expanded && (
        <div className="mb-4 lg:mb-6 animate-in fade-in duration-300">
          <table className="w-full text-xs lg:text-sm">
            <thead>
              <tr className="text-gray-400 font-medium text-xs">
                <td className="pb-2">Services</td>
                <td className="pb-2 text-center">Qty</td>
                <td className="pb-2 text-right">Time</td>
              </tr>
            </thead>
            <tbody className="text-gray-700 font-medium">
              <tr className={isOverdue ? 'bg-red-50' : ''}>
                <td className="py-2 truncate">
                  <div className="flex items-center gap-2">
                    <span className="truncate">{service?.title || 'General Service'}</span>
                    {isOverdue && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-600">
                        Overdue
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2 text-center">{calculatedHours}</td>
                <td className="py-2 text-right whitespace-nowrap">{format(date, 'h:mm a')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Total & Footer */}
      <div className="mt-auto">
        <div className="flex justify-between items-center mb-4 lg:mb-6 text-sm lg:text-base">
          <span className="text-gray-500 font-medium">Total</span>
          <span className="text-lg lg:text-xl font-bold text-gray-900">{gel(m?.total ?? booking.total_price)}</span>
        </div>

        {/* Money breakdown for this booking */}
        {expanded && m && (
          <div className="mb-4 rounded-xl bg-gray-50 p-3 text-xs space-y-1">
            {[
              ['Service price', gel(m.service_price)],
              ['LifeKit fee', gel(m.service_fee)],
              ...(m.payment_method === 'card'
                ? [
                    ['Captured', m.captured == null ? 'Held on card' : gel(m.captured)],
                    [`Flitt fee${m.flitt_fee_estimated ? ' (est.)' : ''}${m.card_origin && m.card_origin !== 'unknown' ? ` · ${m.card_origin === 'foreign' ? 'foreign card' : 'Georgian card'}` : ''}`, gel(m.flitt_fee)],
                    ...(m.refunded > 0 ? [['Refunded', gel(m.refunded)]] : []),
                  ]
                : [['Paid', 'Directly to provider']]),
              ['Provider share', gel(m.provider_share)],
              ...(m.payment_method === 'card' && m.captured != null ? [['LifeKit net', gel(m.lifekit_net)]] : []),
              ...(m.flitt_reference ? [['Flitt ref', m.flitt_payment_id ? `${m.flitt_reference} · ${m.flitt_payment_id}` : m.flitt_reference]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <span className="text-gray-500">{k}</span>
                <span className="font-semibold text-gray-800 text-right">{v}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 lg:gap-3">
          <button 
            onClick={() => setExpanded(!expanded)}
            className="flex-1 py-2 lg:py-3 rounded-lg lg:rounded-xl bg-[#F9EAEB] text-[#89273B] font-semibold text-xs lg:text-sm hover:bg-pink-100 transition-colors"
          >
            {expanded ? 'Less' : 'Details'}
          </button>
          <button className="flex-1 py-2 lg:py-3 rounded-lg lg:rounded-xl bg-[#89273B] text-white font-semibold text-xs lg:text-sm hover:bg-[#722030] transition-colors shadow-lg shadow-red-900/20">
            Track
          </button>
        </div>
        {isOverdue && (
          <button
            onClick={() => onNudge?.(booking.id)}
            disabled={isNudging}
            className="mt-3 w-full py-2 lg:py-3 rounded-lg lg:rounded-xl bg-red-600 text-white font-semibold text-xs lg:text-sm hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isNudging ? 'Sending Nudge...' : 'Nudge'}
          </button>
        )}
      </div>

    </div>
  );
};

const gel = (v) => `${(Number(v) || 0).toFixed(2)} ₾`;

/** Every booking's money as a spreadsheet (for accounting / Flitt reconciliation). */
const exportCsv = (rows) => {
  const head = ['Date', 'Booking', 'Service', 'Provider', 'Status', 'Payment', 'Service price', 'LifeKit fee', 'Total',
    'Captured', 'Refunded', 'Card', 'Flitt fee', 'Flitt fee estimated', 'Provider share', 'LifeKit net', 'Flitt order', 'Flitt payment id'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((b) => {
    const m = b.money || {};
    return [
      b.created_at?.slice(0, 10), b.id, b.services?.title, b.services?.profiles?.full_name, b.status, m.payment_method,
      m.service_price, m.service_fee, m.total, m.captured ?? '', m.refunded, m.card_origin ?? '', m.flitt_fee,
      m.flitt_fee_estimated ? 'yes' : 'no', m.provider_share, m.lifekit_net, m.flitt_reference ?? '', m.flitt_payment_id ?? '',
    ].map(q).join(',');
  });
  const blob = new Blob([[head.map(q).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lifekit-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
};

const isBookingOverdue = (booking) => {
  if (booking?.is_overdue === true) return true;
  if (booking?.status !== 'booked') return false;
  const schedule = booking?.scheduled_time || booking?.created_at;
  if (!schedule) return false;
  return isPast(new Date(schedule));
};

export default Transactions;

