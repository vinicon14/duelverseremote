import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAccountType } from '@/hooks/useAccountType';
import { useAdmin } from '@/hooks/useAdmin';
import { Loader2 } from 'lucide-react';

interface ProRouteGuardProps {
  children: React.ReactNode;
}

export const ProRouteGuard = ({ children }: ProRouteGuardProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isPro, loading } = useAccountType();
  const { isAdmin, loading: adminLoading } = useAdmin();
  const canAccess = isPro || isAdmin;

  useEffect(() => {
    if (loading || adminLoading) return;

    if (!canAccess) {
      // User is not PRO, redirect to regular home
      console.log('Acesso NEGADO à rota PRO - usuário não é PRO');
      navigate('/', { replace: true });
    }
  }, [canAccess, loading, adminLoading, navigate]);

  if (loading || adminLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!canAccess) {
    return null;
  }

  return <>{children}</>;
};
