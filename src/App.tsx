import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/lib/auth';
import { LandingPage } from '@/pages/LandingPage';
import { StudentAuthPage, AdminAuthPage } from '@/pages/AuthPages';
import { StudentDashboard } from '@/pages/StudentDashboard';
import { SubmitComplaint } from '@/pages/SubmitComplaint';
import { MyComplaints } from '@/pages/MyComplaints';
import { ComplaintDetail } from '@/pages/ComplaintDetail';
import { AdminDashboard } from '@/pages/AdminDashboard';
import { ComplaintManagement } from '@/pages/ComplaintManagement';
import { Analytics } from '@/pages/Analytics';
import { ProtectedRoute } from '@/components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/student/login" element={<StudentAuthPage mode="login" />} />
          <Route path="/student/register" element={<StudentAuthPage mode="register" />} />
          <Route path="/admin/login" element={<AdminAuthPage mode="login" />} />

          {/* Student */}
          <Route path="/student/dashboard" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
          <Route path="/student/submit" element={<ProtectedRoute role="student"><SubmitComplaint /></ProtectedRoute>} />
          <Route path="/student/complaints" element={<ProtectedRoute role="student"><MyComplaints /></ProtectedRoute>} />
          <Route path="/student/complaints/:id" element={<ProtectedRoute role="student"><ComplaintDetail role="student" /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin/dashboard" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/complaints" element={<ProtectedRoute role="admin"><ComplaintManagement /></ProtectedRoute>} />
          <Route path="/admin/complaints/:id" element={<ProtectedRoute role="admin"><ComplaintDetail role="admin" /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute role="admin"><Analytics /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<LandingPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
