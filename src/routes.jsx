import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireAuth, useAuth } from './auth/AuthProvider.jsx';
import AdminOperations from './pages/AdminOperations.jsx';
import AdminPanel from './pages/AdminPanel.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Lab from './pages/Lab.jsx';
import Login from './pages/Login.jsx';

function LoginRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-off-white text-deep-navy">Loading your session…</div>;
  if (user) return <Navigate to={user.role === 'admin' ? '/admin/panel' : '/student/labs-dashboard'} replace />;
  return <Login />;
}

function NotFound() {
  return <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-off-white text-deep-navy"><h1 className="font-headline text-headline-lg">Page not found</h1><a className="underline text-brand-orange" href="/">Return to sign in</a></main>;
}

export const router = createBrowserRouter([
  { path:'/', element:<Navigate to="/login" replace /> },
  { path:'/login', element:<LoginRoute /> },
  {
    path:'/student', element:<RequireAuth roles={['student']} />, children:[
      { path:'labs-dashboard', element:<Dashboard /> },
      { path:'labs/:labId', element:<Lab /> },
    ],
  },
  {
    path:'/admin', element:<RequireAuth roles={['admin']} />, children:[
      { path:'panel', element:<AdminPanel /> },
      { path:'operations', element:<AdminOperations /> },
    ],
  },
  { path:'*', element:<NotFound /> },
]);

