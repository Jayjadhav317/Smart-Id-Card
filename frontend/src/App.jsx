import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import IDCards from './pages/IDCards';
import Devices from './pages/Devices';
import LiveTracking from './pages/LiveTracking';
import LocationHistory from './pages/LocationHistory';
import Settings from './pages/Settings';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/id-cards" element={<IDCards />} />
          <Route path="/id-cards/:studentId" element={<IDCards />} />
          <Route path="/devices" element={<Devices />} />
          <Route path="/tracking" element={<LiveTracking />} />
          <Route path="/history" element={<LocationHistory />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
