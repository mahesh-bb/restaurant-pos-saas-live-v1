import { useState } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import Footer from './Footer';
import { useAuth } from '../context/AuthContext';

export default function Layout({ title, children }) {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="app-layout">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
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