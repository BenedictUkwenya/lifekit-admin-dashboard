import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Calendar, BarChart3, CreditCard,
  MessageSquare, Settings, LogOut, Search, Bell,
  Moon, Menu, X as CloseIcon, PieChart, ClipboardList,
  Users, LifeBuoy, AlertTriangle, BadgeCheck, Store, Flag, Banknote, AlarmClock, ShieldCheck, FileSignature,
  Rocket, Contact, Repeat,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../lib/axios';
import logo from '../assets/logo.png';
import LanguageSwitcher from './LanguageSwitcher';

const SidebarItem = ({ icon: Icon, label, path, badge, onClick }) => {
  const location = useLocation();
  const isActive = location.pathname === path || (path === '/' && location.pathname === '/dashboard');

  return (
    <div
      onClick={onClick}
      className={`flex items-center justify-between px-4 py-3 mb-1 cursor-pointer rounded-xl transition-all duration-200 group ${
        isActive
          ? 'bg-[#89273B] text-white shadow-lg shadow-red-900/10'
          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      <div className="flex items-center gap-3">
        {Icon ? <Icon size={20} className={isActive ? "text-white" : "text-gray-400 group-hover:text-gray-600"} /> : null}
        <span className="font-medium text-sm">{label}</span>
      </div>
      {badge ? (
        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-red-50 text-[#89273B]'}`}>
          {badge}
        </span>
      ) : null}
    </div>
  );
};

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    const userStr = localStorage.getItem('admin_user');
    return userStr ? JSON.parse(userStr).user_metadata || JSON.parse(userStr) : {};
  });

  // How much is waiting in each queue, shown as a badge beside its page.
  // Kept for the session so badges don't flicker between pages; refreshed
  // on every page and each minute.
  const [counts, setCounts] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('admin_counts') || '{}'); } catch { return {}; }
  });
  useEffect(() => {
    let alive = true;
    const load = () => api.get('/admin/overview').then((res) => {
      if (!alive || !res.data) return;
      setCounts(res.data);
      sessionStorage.setItem('admin_counts', JSON.stringify(res.data));
    }).catch(() => {});
    load();
    const timer = setInterval(load, 60000);
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => { alive = false; clearInterval(timer); window.removeEventListener('focus', onFocus); };
  }, []);
  const badge = (n) => (Number(n) > 0 ? (Number(n) > 99 ? '99+' : String(n)) : null);

  useEffect(() => {
    const syncProfile = async () => {
      try {
        const res = await api.get('/users/profile');
        if (res.data && res.data.profile) {
          const freshData = res.data.profile;
          setCurrentUser(freshData);
          const stored = localStorage.getItem('admin_user');
          if (stored) {
            const parsed = JSON.parse(stored);
            const updated = { ...parsed, user_metadata: { ...parsed.user_metadata, ...freshData } };
            localStorage.setItem('admin_user', JSON.stringify(updated));
          }
        }
      } catch {
        console.warn("Could not sync header profile");
      }
    };
    syncProfile();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const handleNavigation = (path) => {
    navigate(path);
    setIsSidebarOpen(false);
  };

  const userName = currentUser?.full_name || t('header.adminUser');
  const profilePic = currentUser?.profile_picture_url
    ? currentUser.profile_picture_url
    : `https://ui-avatars.com/api/?name=${userName}&background=89273B&color=fff`;

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans text-gray-800">

      {/* MOBILE OVERLAY */}
      <div
        className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300 ${
          isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsSidebarOpen(false)}
      />

      <aside
        className={`fixed top-0 left-0 w-64 h-full bg-white border-r border-gray-100 flex flex-col p-6 z-50 transition-transform duration-300 ease-in-out lg:translate-x-0
          ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
        `}
      >
        <div className="flex items-center justify-between mb-6 shrink-0">
          <div className="flex items-center gap-2">
            <img src={logo} alt="LifeKit Logo" className="w-8 h-8" />
            <span className="text-2xl font-bold tracking-tight text-[#89273B]">LifeKit</span>
          </div>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {/* One scrolling menu: every page stays reachable at any zoom or screen height. */}
        <nav className="space-y-1 flex-1 overflow-y-auto -mx-2 px-2 pb-4">
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-3 px-4">{t('nav.menuMain')}</p>
          <SidebarItem icon={LayoutDashboard} label={t('nav.dashboard')} path="/" onClick={() => handleNavigation('/')} />
          <SidebarItem icon={Rocket} label={t('nav.growth')} path="/growth" onClick={() => handleNavigation('/growth')} />
          <SidebarItem icon={Contact} label={t('nav.leads')} path="/leads" onClick={() => handleNavigation('/leads')} />
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-6 mb-3 px-4">{t('nav.menuReview')}</p>
          <SidebarItem icon={Store} label={t('nav.listings')} path="/listings" badge={badge(counts.pending_reviews)} onClick={() => handleNavigation('/listings')} />
          <SidebarItem icon={BadgeCheck} label={t('nav.verifications')} path="/verifications" badge={badge(counts.pending_verifications)} onClick={() => handleNavigation('/verifications')} />
          <SidebarItem icon={Flag} label={t('nav.moderation')} path="/moderation" badge={badge(counts.pending_reports)} onClick={() => handleNavigation('/moderation')} />
          <SidebarItem icon={AlertTriangle} label={t('nav.disputes')} path="/disputes" badge={badge(counts.open_disputes)} onClick={() => handleNavigation('/disputes')} />
          <SidebarItem icon={Repeat} label={t('nav.swaps')} path="/swaps" onClick={() => handleNavigation('/swaps')} />
          <SidebarItem icon={LifeBuoy} label={t('nav.support')} path="/support" badge={badge(counts.open_tickets)} onClick={() => handleNavigation('/support')} />
          <SidebarItem icon={AlarmClock} label={t('nav.paymentAlerts')} path="/payment-alerts" badge={badge(counts.payment_alerts)} onClick={() => handleNavigation('/payment-alerts')} />
          <SidebarItem icon={Banknote} label={t('nav.payouts')} path="/payouts" onClick={() => handleNavigation('/payouts')} />
          <SidebarItem icon={ShieldCheck} label={t('nav.certificates')} path="/certificates" badge={badge(counts.expiring_certificates)} onClick={() => handleNavigation('/certificates')} />
          <SidebarItem icon={FileSignature} label={t('nav.agreements')} path="/agreements" onClick={() => handleNavigation('/agreements')} />
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-6 mb-3 px-4">{t('nav.menuManage')}</p>
          <SidebarItem icon={Users} label={t('nav.userMonitor')} path="/users" onClick={() => handleNavigation('/users')} />
          <SidebarItem icon={Calendar} label={t('nav.events')} path="/events" onClick={() => handleNavigation('/events')} />
          <SidebarItem icon={MessageSquare} label={t('nav.feeds')} path="/feeds" onClick={() => handleNavigation('/feeds')} />
          <SidebarItem icon={Users} label={t('nav.communities')} path="/groups" onClick={() => handleNavigation('/groups')} />
          <SidebarItem icon={ClipboardList} label={t('nav.requests')} path="/requests" badge={badge(counts.pending_category_requests)} onClick={() => handleNavigation('/requests')} />
          <SidebarItem icon={MessageSquare} label={t('nav.feedback')} path="/feedback" onClick={() => handleNavigation('/feedback')} />
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-6 mb-3 px-4">{t('nav.menuInsights')}</p>
          <SidebarItem icon={BarChart3} label={t('nav.activities')} path="/activities" onClick={() => handleNavigation('/activities')} />
          <SidebarItem icon={CreditCard} label={t('nav.transactions')} path="/transactions" onClick={() => handleNavigation('/transactions')} />
          <SidebarItem icon={PieChart} label={t('nav.deepAnalysis')} path="/analysis" onClick={() => handleNavigation('/analysis')} />
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-6 mb-3 px-4">{t('nav.menuAccount')}</p>
          <SidebarItem icon={Settings} label={t('nav.settings')} path="/settings" onClick={() => handleNavigation('/settings')} />
          <SidebarItem icon={LogOut} label={t('nav.logout')} onClick={handleLogout} />
        </nav>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="lg:pl-64 w-full min-h-screen flex flex-col transition-all duration-300">

        {/* HEADER */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-xl font-bold text-gray-800 hidden sm:block">{t('header.adminPanel')}</h1>
          </div>

          <div className="flex items-center gap-4 lg:gap-6">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder={t('header.searchPlaceholder')}
                className="pl-10 pr-4 py-2.5 bg-gray-50 rounded-full text-sm w-64 focus:outline-none focus:ring-2 focus:ring-[#89273B]/20 transition-all border border-transparent focus:border-[#89273B]/10"
              />
            </div>

            <LanguageSwitcher />

            <div className="flex items-center gap-2">
              <button className="p-2.5 rounded-full hover:bg-gray-100 text-gray-500 transition-colors"><Moon size={20} /></button>
              <button className="p-2.5 rounded-full hover:bg-gray-100 text-gray-500 transition-colors relative">
                <Bell size={20} />
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
              </button>
            </div>

            <div className="h-8 w-px bg-gray-200 hidden sm:block"></div>

            <div className="flex items-center gap-3 pl-2">
              <img
                src={profilePic}
                alt={t('header.adminUser')}
                className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm bg-gray-50"
                onError={(e) => { e.target.src = `https://ui-avatars.com/api/?name=${userName}&background=89273B&color=fff`; }}
              />
              <div className="hidden lg:block leading-tight">
                <p className="text-sm font-bold text-gray-800">{userName}</p>
                <p className="text-xs text-gray-500 font-medium">{t('header.superAdmin')}</p>
              </div>
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <div className="p-6 lg:p-8 flex-1 overflow-x-hidden">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
