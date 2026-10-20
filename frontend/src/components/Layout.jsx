import { useState, useEffect } from 'react';
import { FaBars } from 'react-icons/fa6';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import Footer from './Footer';
import { useAuth } from '../context/AuthContext';

export default function Layout({ title, children }) {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(window.innerWidth <= 1024);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handler = () => {
      setIsMobile(mq.matches);
      if (!mq.matches) setMobileOpen(false);
    };
    handler();
    if (mq.addEventListener) mq.addEventListener('change', handler);
    else mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', handler);
      else mq.removeListener(handler);
    };
  }, []);

  return (
    <div className="app-layout">
      <button className="menu-btn" onClick={() => setMobileOpen(true)} aria-label="Menu">
        <FaBars />
      </button>
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

      <Sidebar
        collapsed={isMobile ? false : collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        closeMobile={() => setMobileOpen(false)}
      />
      <div className="main-content">
        <TopBar title={title} user={user} />
        <div className="content-body">
          {children}
          <Footer />
        </div>
      </div>
    </div>
  );
}