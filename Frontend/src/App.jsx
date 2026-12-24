import { lazy, Suspense, useContext, Fragment } from 'react';
import './App.css';
import { AuthContext } from './utils/AuthContext';
const CoachDock = lazy(() => import('./component/Dashboard/CoachDock'));
import SideBar from './component/SideBar/SideBar';
import { Routes, Route, useLocation } from 'react-router-dom';
const Dashboard = lazy(() => import('./component/Dashboard/Dashboard'));
const History = lazy(() => import('./component/History/History'));
const Admin = lazy(() => import('./component/Admin/Admin'));
import Login from './component/Login/Login';

function App() {
  const location = useLocation();
  const isLoginPage = location.pathname === '/';

  const { isLogin } = useContext(AuthContext);
  const Workspace = isLogin && !isLoginPage ? CoachDock : Fragment;
  return (
    <div className="App">
      {!isLoginPage && <SideBar />}
      <Suspense fallback={<p>Loading...</p>}>
      <Workspace>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/history" element={<History />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
      </Workspace>
      </Suspense>
    </div>
  );
}

export default App;
