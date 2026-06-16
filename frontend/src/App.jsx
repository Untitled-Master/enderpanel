import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Servers from './pages/Servers';
import ServerDetail from './pages/ServerDetail';
import ServerConsole from './pages/ServerConsole';
import ServerPlayers from './pages/ServerPlayers';
import ServerSettings from './pages/ServerSettings';
import ServerUsers from './pages/ServerUsers';
import FileManager from './pages/FileManager';
import Backups from './pages/Backups';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="servers" element={<Servers />} />
          <Route path="servers/:id" element={<ServerDetail />} />
          <Route path="servers/:id/console" element={<ServerConsole />} />
          <Route path="servers/:id/players" element={<ServerPlayers />} />
          <Route path="servers/:id/settings" element={<ServerSettings />} />
          <Route path="servers/:id/users" element={<ServerUsers />} />
          <Route path="servers/:id/files" element={<FileManager />} />
          <Route path="servers/:id/backups" element={<Backups />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemeProvider>
  );
}
