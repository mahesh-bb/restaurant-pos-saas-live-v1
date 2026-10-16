import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { formatDate, formatTime } from '../utils/dateUtils';
import { FaMoon, FaSun, FaUser } from 'react-icons/fa6';

export default function TopBar({ title, user }) {
  const { theme, toggleTheme } = useTheme();
  const [lang, setLang] = useState('gu');

  return (
    <div className="topbar">
      <h2>{title}</h2>
      <div className="topbar-right">
       <span>{formatDate(new Date())} · {formatTime(new Date())}</span>
        <select value={lang} onChange={e => setLang(e.target.value)}>
          <option value="gu">ગુજરાતી</option>
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
        <button className="theme-toggle" onClick={toggleTheme} title="Toggle dark mode" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {theme === 'light' ? <FaMoon /> : <FaSun color="#f1c40f" />}
        </button>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <FaUser size={14} /> <b>{user?.username}</b>
        </span>
      </div>
    </div>
  );
}