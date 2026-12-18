import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { LandingShell } from '../components/LandingShell';
import { AuthModal } from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user, loading } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  if (!loading && user?.hasCompletedOnboarding) {
    return <Navigate to="/bookings" replace />;
  }

  return (
    <LandingShell onOpenAuth={() => setAuthOpen(true)} blurred={authOpen}>
      <AuthModal onClose={() => setAuthOpen(false)} />
    </LandingShell>
  );
}
