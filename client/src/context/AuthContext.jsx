import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  clearTokens,
  getSelectedCompanyId,
  getTokens,
  setSelectedCompanyId,
  setTokens,
} from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [activeCompany, setActiveCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);

  const addAlert = useCallback((text, type = 'success') => {
    const id = `${Date.now()}_${Math.random()}`;
    setAlerts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 5500);
  }, []);

  const dismissAlert = useCallback((id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const loadSession = useCallback(async () => {
    const { access } = getTokens();
    if (!access) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const [me, comps] = await Promise.all([
        apiRequest('/api/accounts/me'),
        apiRequest('/api/tenants/companies'),
      ]);
      setUser(me);
      setCompanies(comps);

      const savedId = getSelectedCompanyId();
      const matched =
        comps.find((c) => c._id === savedId) ||
        (me.company ? comps.find((c) => c._id === me.company._id) : null) ||
        comps[0] ||
        null;
      setActiveCompany(matched);
      if (matched) setSelectedCompanyId(matched._id);
    } catch {
      clearTokens();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = async (username, password) => {
    const data = await apiRequest('/api/accounts/login', {
      method: 'POST',
      auth: false,
      body: { username, password },
    });
    setTokens(data.tokens.access, data.tokens.refresh);
    await loadSession();
    return data.user;
  };

  const register = async (payload) => {
    return apiRequest('/api/accounts/register', {
      method: 'POST',
      auth: false,
      body: payload,
    });
  };

  const logout = () => {
    clearTokens();
    setSelectedCompanyId('');
    setUser(null);
    setActiveCompany(null);
    addAlert('You have been logged out successfully.', 'info');
  };

  const switchCompany = (compId) => {
    const found = companies.find((c) => c._id === compId);
    if (found) {
      setSelectedCompanyId(found._id);
      setActiveCompany(found);
      window.location.reload();
    }
  };

  const role = user?.role || '';
  const isSuper = Boolean(user?.is_superuser || role === 'SAAS_SUPER_ADMIN');
  const isAdmin = isSuper || role === 'COMPANY_ADMIN';
  const isHrOrAdmin = isAdmin || role === 'HR_MANAGER';
  const isSupervisorOrAdmin = isHrOrAdmin || role === 'SITE_SUPERVISOR';
  const isPayrollMaker = isAdmin || role === 'PAYROLL_MAKER';
  const isPayrollApprover = isAdmin || role === 'PAYROLL_APPROVER';
  const isAuditor = isAdmin || role === 'AUDITOR';
  const isEmployeeOnly = role === 'EMPLOYEE' && !isSuper;
  const isNonEmployee = Boolean(user) && !isEmployeeOnly;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        companies,
        activeCompany,
        loading,
        alerts,
        addAlert,
        dismissAlert,
        isAuthenticated: Boolean(user),
        isSuper,
        isAdmin,
        isHrOrAdmin,
        isSupervisorOrAdmin,
        isPayrollMaker,
        isPayrollApprover,
        isAuditor,
        isEmployeeOnly,
        isNonEmployee,
        login,
        register,
        logout,
        switchCompany,
        reloadSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
