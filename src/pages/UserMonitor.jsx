import React, { useEffect, useMemo, useState } from 'react';
import Layout from '../components/Layout';
import api from '../lib/axios';
import { Users, Ban, PauseCircle, AlertTriangle, X, Crown, Activity, FlaskConical, Search } from 'lucide-react';
import PersonDrawer from '../components/PersonDrawer';
import { timeAgo } from '../lib/growth';
import PlanGrantModal from '../components/PlanGrantModal';
import PlanBadge from '../components/PlanBadge';
import { useLocation } from 'react-router-dom';

const UserMonitor = () => {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [warnUser, setWarnUser] = useState(null);
  const [warningMessage, setWarningMessage] = useState('');
  const [planUser, setPlanUser] = useState(null);
  const [activityUser, setActivityUser] = useState(null);
  const [showTest, setShowTest] = useState(false);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const location = useLocation();
  const focusedUserId = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('focus');
  }, [location.search]);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/admin/users/all');
      setUsers(res.data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (!focusedUserId) return;
    const row = document.getElementById(`user-row-${focusedUserId}`);
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusedUserId, users]);

  const handleStatusUpdate = async (userId, status) => {
    const confirmed = window.confirm(`Set user status to ${status}?`);
    if (!confirmed) return;
    try {
      await api.put(`/admin/users/${userId}/status`, { status });
      await fetchUsers();
    } catch {
      alert('Failed to update status.');
    }
  };

  const toggleTest = async (user) => {
    try {
      const { data } = await api.patch(`/admin/growth/users/${user.id}`, { is_test: !user.is_test });
      setUsers((list) => list.map((u) => (u.id === user.id ? { ...u, is_test: data.is_test } : u)));
    } catch (e) {
      alert(e.response?.data?.error || 'Could not change this account.');
    }
  };

  // Real people by default; test, demo and team accounts only when asked.
  const real = useMemo(() => users.filter((u) => !u.is_test), [users]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (showTest ? users : real).filter((u) => (
      (kind === 'all' || (kind === 'providers' ? u.is_service_provider : !u.is_service_provider))
      && (!s || [u.full_name, u.email, u.username, u.phone_number, u.country].join(' ').toLowerCase().includes(s))
    ));
  }, [users, real, showTest, q, kind]);
  const weekAgo = Date.now() - 7 * 86400000;
  const stats = [
    ['Real people', real.length],
    ['Providers', real.filter((u) => u.is_service_provider).length],
    ['Active in 7 days', real.filter((u) => u.last_active_at && new Date(u.last_active_at).getTime() > weekAgo).length],
    ['Joined in 7 days', real.filter((u) => new Date(u.created_at).getTime() > weekAgo).length],
    ['Test / team (hidden)', users.length - real.length],
  ];

  const handleSendWarning = async () => {
    if (!warnUser) return;
    if (!warningMessage.trim()) {
      alert('Please enter a warning message.');
      return;
    }
    try {
      await api.post('/admin/notifications/send', {
        user_id: warnUser.id,
        message: warningMessage.trim(),
        title: 'Warning from Admin'
      });
      setWarnUser(null);
      setWarningMessage('');
    } catch {
      alert('Failed to send warning.');
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-700';
      case 'suspended':
        return 'bg-yellow-100 text-yellow-700';
      case 'blocked':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <Layout>
      <div className="w-full">
        <div className="mb-4 lg:mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FDF0F3] flex items-center justify-center">
            <Users size={20} className="text-[#89273B]" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">User Monitor</h1>
            <p className="text-sm text-gray-500">Everyone with an app account: what they did, access and warnings</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4 lg:mb-6">
          {stats.map(([k, v]) => (
            <div key={k} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <div className="text-xs text-gray-500 font-medium">{k}</div>
              <div className="text-2xl font-bold text-gray-900 mt-1">{v}</div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl lg:rounded-3xl p-4 lg:p-8 shadow-sm border border-gray-100 w-full">
          <div className="flex flex-wrap items-center gap-2 mb-6">
            <h3 className="text-lg lg:text-xl font-bold text-gray-800 mr-auto">{showTest ? 'All accounts' : 'Real people'}</h3>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone…" className="pl-8 pr-3 py-2 border border-gray-200 rounded-full text-sm w-56 focus:outline-none focus:border-[#89273B]" />
            </div>
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-full text-sm bg-white">
              <option value="all">Everyone</option>
              <option value="providers">Providers</option>
              <option value="customers">Customers</option>
            </select>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-600 border border-gray-200 rounded-full px-3 py-2 cursor-pointer">
              <input type="checkbox" checked={showTest} onChange={(e) => setShowTest(e.target.checked)} className="accent-[#89273B]" /> Show test accounts
            </label>
            <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full">{shown.length} shown</span>
          </div>

          {isLoading ? (
            <div className="text-gray-500 text-sm">Loading...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="text-left text-gray-500 text-xs sm:text-sm border-b border-gray-100">
                    <th className="pb-3 lg:pb-4 font-medium pl-2 sm:pl-4">Name</th>
                    <th className="pb-3 lg:pb-4 font-medium hidden sm:table-cell">Email</th>
                    <th className="pb-3 lg:pb-4 font-medium hidden md:table-cell">Role</th>
                    <th className="pb-3 lg:pb-4 font-medium hidden lg:table-cell">Plan</th>
                    <th className="pb-3 lg:pb-4 font-medium">Status</th>
                    <th className="pb-3 lg:pb-4 font-medium text-right pr-2 sm:pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-xs sm:text-sm">
                  {shown.map((user) => (
                    <tr
                      key={user.id}
                      id={`user-row-${user.id}`}
                      className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                        focusedUserId === user.id ? 'bg-[#FDF0F3]' : ''
                      } ${user.is_test ? 'opacity-60' : ''}`}
                    >
                      <td className="py-3 lg:py-4 pl-2 sm:pl-4 font-medium text-gray-900">
                        <button onClick={() => setActivityUser(user)} className="text-left font-medium bg-transparent border-0 p-0 shadow-none hover:text-[#89273B] hover:underline">{user.full_name || 'Unknown'}</button>
                        {user.is_test && <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold align-middle">Test</span>}
                        <div className="text-[11px] text-gray-400 font-normal">
                          Joined {timeAgo(user.created_at)}{user.last_active_at ? ` · active ${timeAgo(user.last_active_at)}` : ''}
                        </div>
                      </td>
                      <td className="py-3 lg:py-4 text-gray-600 hidden sm:table-cell">
                        {user.email || '—'}
                      </td>
                      <td className="py-3 lg:py-4 text-gray-600 hidden md:table-cell">
                        {user.role || 'user'}
                      </td>
                      <td className="py-3 lg:py-4 hidden lg:table-cell">
                        <PlanBadge user={user} />
                      </td>
                      <td className="py-3 lg:py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusStyle(user.status)}`}>
                          {(user.status || 'unknown').toString().charAt(0).toUpperCase() + (user.status || 'unknown').toString().slice(1)}
                        </span>
                      </td>
                      <td className="py-3 lg:py-4 pr-2 sm:pr-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setActivityUser(user)}
                            className="inline-flex items-center gap-2 px-3 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors"
                          >
                            <Activity size={14} />
                            Activity
                          </button>
                          <button
                            onClick={() => toggleTest(user)}
                            title={user.is_test ? 'Count this account as a real person again' : 'Hide this account from the numbers (test, demo or team)'}
                            className={`inline-flex items-center gap-2 px-3 py-2 border rounded-lg text-xs font-semibold transition-colors ${user.is_test ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                          >
                            <FlaskConical size={14} />
                            {user.is_test ? 'Test' : 'Real'}
                          </button>
                          <button
                            onClick={() => setPlanUser(user)}
                            className="inline-flex items-center gap-2 px-3 py-2 border border-emerald-200 text-emerald-700 rounded-lg text-xs font-semibold hover:bg-emerald-50 transition-colors"
                          >
                            <Crown size={14} />
                            Plan
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(user.id, 'blocked')}
                            className="inline-flex items-center gap-2 px-3 py-2 border border-red-200 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-50 transition-colors"
                          >
                            <Ban size={14} />
                            Block
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(user.id, 'suspended')}
                            className="inline-flex items-center gap-2 px-3 py-2 border border-yellow-200 text-yellow-700 rounded-lg text-xs font-semibold hover:bg-yellow-50 transition-colors"
                          >
                            <PauseCircle size={14} />
                            Suspend
                          </button>
                          <button
                            onClick={() => {
                              setWarnUser(user);
                              setWarningMessage('');
                            }}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-[#89273B] text-white rounded-lg text-xs font-semibold hover:bg-[#722030] transition-colors"
                          >
                            <AlertTriangle size={14} />
                            Warn
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {shown.length === 0 && (
                    <tr>
                      <td colSpan="6" className="text-center py-6 lg:py-8 text-gray-500 text-xs lg:text-sm">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {activityUser && (
        <PersonDrawer userId={activityUser.id} title={activityUser.full_name} subtitle={activityUser.email} onClose={() => setActivityUser(null)} />
      )}

      {planUser && (
        <PlanGrantModal
          user={planUser}
          onClose={() => setPlanUser(null)}
          onSaved={async () => { setPlanUser(null); await fetchUsers(); }}
        />
      )}

      {warnUser && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setWarnUser(null)}></div>
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">Send Warning</h3>
                  <p className="text-xs text-gray-500">To {warnUser.full_name || warnUser.email}</p>
                </div>
                <button onClick={() => setWarnUser(null)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={18} />
                </button>
              </div>
              <textarea
                className="w-full mt-2 p-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#89273B]"
                rows="4"
                placeholder="Write your warning message..."
                value={warningMessage}
                onChange={(e) => setWarningMessage(e.target.value)}
              ></textarea>
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setWarnUser(null)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-lg font-semibold text-sm hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendWarning}
                  className="flex-1 py-2.5 bg-[#89273B] text-white rounded-lg font-semibold text-sm hover:bg-[#722030] transition-colors shadow-lg shadow-red-900/20"
                >
                  Send Warning
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
};

export default UserMonitor;

