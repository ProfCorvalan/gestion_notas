import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./features/auth/useAuth.js";
import Login from "./features/auth/Login.jsx";
import Register from "./features/auth/Register.jsx";
import Dashboard from "./features/courses/Dashboard.jsx";
import MainLayout from "./layouts/MainLayout.jsx";
import ForgotPassword from "./features/auth/ForgotPassword.jsx";
import ResetPassword from "./features/auth/ResetPassword.jsx";
import CourseDetail from "./features/courses/CourseDetail.jsx";
import StudentHistory from "./features/students/StudentHistory.jsx";
import LoadingState from "./components/LoadingState.jsx";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingState message="Verificando sesión..." />;
  }

  return user ? children : <Navigate to="/login" replace />;
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingState message="Verificando sesión..." />;
  }

  return user ? <Navigate to="/dashboard" replace /> : children;
}

function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />

      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <Register />
          </PublicOnlyRoute>
        }
      />

      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/cursos/:courseId" element={<CourseDetail />} />
        <Route
          path="/alumnos/:studentId/historial"
          element={<StudentHistory />}
        />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
