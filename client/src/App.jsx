import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useSession } from './session.jsx';
import { Footer, Header, Status } from './ui.jsx';
import Home from './pages/Home.jsx';
import Services from './pages/Services.jsx';
import Professionals from './pages/Professionals.jsx';
import { OwnProfile, PublicProfile } from './pages/Profile.jsx';
import ManageProfile from './pages/ManageProfile.jsx';
import Design from './pages/Design.jsx';
import MyBooking from './pages/MyBooking.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { ForgotPassword, Login, ResetPassword } from './pages/Login.jsx';
import Register from './pages/Register.jsx';

// Footer heights drawn in the design
const footerHeights = [
  [/^\/$/, 186], [/^\/services/, 179], [/^\/professionals\/?$/, 183], [/designs\//, 207],
  [/^\/my-booking/, 206], [/^\/(login|register|forgot|reset)/, 238], [/./, 211],
];

function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <Header />
      <main><Outlet /></main>
      <Footer height={footerHeights.find(([path]) => path.test(pathname))[1]} />
    </>
  );
}

function Only({ role }) {
  const { user } = useSession();
  const { pathname } = useLocation();
  if (user === undefined) return <Status loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  return user.role === role ? <Outlet /> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="services" element={<Services />} />
        <Route path="professionals" element={<Professionals />} />
        <Route path="professionals/:id" element={<PublicProfile />} />
        <Route path="designs/:id" element={<Design />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route element={<Only role="customer" />}><Route path="my-booking" element={<MyBooking />} /></Route>
        <Route element={<Only role="professional" />}>
          <Route path="profile" element={<OwnProfile />} />
          <Route path="profile/manage" element={<ManageProfile />} />
          <Route path="profile/designs/:id" element={<Design />} />
        </Route>
        <Route element={<Only role="admin" />}>
          <Route path="dashboard" element={<Navigate to="customers" replace />} />
          <Route path="dashboard/:group" element={<Dashboard />} />
        </Route>
        <Route path="*" element={<div className="container page"><h1>Page not found</h1><p className="muted">Use the menu to find what you need.</p></div>} />
      </Route>
    </Routes>
  );
}
