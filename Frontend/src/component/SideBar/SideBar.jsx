import { signOut } from 'firebase/auth';
import { auth } from '../../utils/firebase';
import './SideBar.css';
import ArticleIcon from '@mui/icons-material/Article';
import DashboardIcon from '@mui/icons-material/Dashboard';
import HistoryIcon from '@mui/icons-material/History';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import LogoutIcon from '@mui/icons-material/Logout';
import { NavLink, useNavigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../../utils/AuthContext';

const SideBar = () => {
  const navigate = useNavigate();
  const { userInfo, logoutUser } = useContext(AuthContext);

  const handleLogout = () => {
    signOut(auth).catch(() => console.error('Firebase sign-out failed'));
    logoutUser();
    navigate('/');
  };

  return (
    <nav className="workspace-nav" aria-label="Main navigation">
      <div className="workspace-brand">
        <ArticleIcon sx={{ fontSize: 30 }} />
        <span>ResumeScore <b>AI</b></span>
      </div>

      <div className="workspace-links">
        <NavLink to="/dashboard">
          <DashboardIcon sx={{ fontSize: 22 }} />
          <div>Dashboard</div>
        </NavLink>

        <NavLink to="/history">
          <HistoryIcon sx={{ fontSize: 22 }} />
          <div>History</div>
        </NavLink>

        {userInfo?.role === 'admin' && (
          <NavLink to="/admin">
            <SupervisorAccountIcon sx={{ fontSize: 22 }} />
            <div>Admin Hub</div>
          </NavLink>
        )}

        <button onClick={handleLogout} type="button">
          <LogoutIcon sx={{ fontSize: 22 }} />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default SideBar;
