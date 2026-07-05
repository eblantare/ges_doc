import { useState, useEffect } from 'react';
import authService from '../services/auth.service';
import { User } from '../types/auth.types';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => authService.isAuthenticated());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    const isAuth = authService.isAuthenticated();
    
    if (currentUser !== user) {
      setUser(currentUser);
    }
    if (isAuth !== isAuthenticated) {
      setIsAuthenticated(isAuth);
    }
    setLoading(false);
  }, []);

  return { user, isAuthenticated, loading };
};