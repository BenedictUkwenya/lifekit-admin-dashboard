import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import Activities from './pages/Activities';
import Transactions from './pages/Transactions';
import Analytics from './pages/Analytics'; // This is the new "Deep Analysis" page
import Settings from './pages/Settings';
import Feeds from './pages/Feeds';
import Groups from './pages/Groups';
import Requests from './pages/Requests';
import Growth from './pages/Growth';
import Leads from './pages/Leads';
import UserMonitor from './pages/UserMonitor';
import Support from './pages/Support';
import Disputes from './pages/Disputes';
import Swaps from './pages/Swaps';
import Verifications from './pages/Verifications';
import Listings from './pages/Listings';
import Moderation from './pages/Moderation';
import Payouts from './pages/Payouts';
import { PaymentAlerts, Certificates, Agreements } from './pages/Compliance';

// Protection Wrapper
const PrivateRoute = ({ children }) => {
  // Check for the specific token key your login saves
  const token = localStorage.getItem('admin_token');
  
  if (!token) {
    // Redirect to login if no token
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Route */}
        <Route path="/login" element={<Login />} />

        {/* Protected Routes */}
        <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/events" element={<PrivateRoute><Events /></PrivateRoute>} />
        <Route path="/activities" element={<PrivateRoute><Activities /></PrivateRoute>} />
        <Route path="/transactions" element={<PrivateRoute><Transactions /></PrivateRoute>} />
        <Route path="/analysis" element={<PrivateRoute><Analytics /></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
        <Route path="/feeds" element={<PrivateRoute><Feeds /></PrivateRoute>} />
        <Route path="/groups" element={<PrivateRoute><Groups /></PrivateRoute>} />
        <Route path="/requests" element={<PrivateRoute><Requests /></PrivateRoute>} />
        <Route path="/users" element={<PrivateRoute><UserMonitor /></PrivateRoute>} />
        <Route path="/growth" element={<PrivateRoute><Growth /></PrivateRoute>} />
        <Route path="/leads" element={<PrivateRoute><Leads /></PrivateRoute>} />
        <Route path="/support" element={<PrivateRoute><Support /></PrivateRoute>} />
        <Route path="/disputes" element={<PrivateRoute><Disputes /></PrivateRoute>} />
        <Route path="/swaps" element={<PrivateRoute><Swaps /></PrivateRoute>} />

        <Route path="/verifications" element={<PrivateRoute><Verifications /></PrivateRoute>} />
        <Route path="/listings" element={<PrivateRoute><Listings /></PrivateRoute>} />
        <Route path="/moderation" element={<PrivateRoute><Moderation /></PrivateRoute>} />
        <Route path="/payouts" element={<PrivateRoute><Payouts /></PrivateRoute>} />
        <Route path="/payment-alerts" element={<PrivateRoute><PaymentAlerts /></PrivateRoute>} />
        <Route path="/certificates" element={<PrivateRoute><Certificates /></PrivateRoute>} />
        <Route path="/agreements" element={<PrivateRoute><Agreements /></PrivateRoute>} />
        
        {/* Fallback for unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
