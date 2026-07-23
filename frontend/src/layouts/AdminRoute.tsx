import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

export const AdminRoute = () => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return null;

  if (user && user.role === 'admin') {
    return <Outlet />;
  }

  // Redirect non-admins to the dashboard
  return <Navigate to="/" replace />;
};
