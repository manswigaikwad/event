import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

// Guards routes that require organizer role
const OrganizerRoute = ({ children }) => {
  const { token, user } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!user || user.role !== 'organizer') {
    // Send them to the organizer info page
    return <Navigate to="/organize" replace state={{ from: location.pathname, reason: 'not_organizer' }} />;
  }

  return children;
};

export default OrganizerRoute;
