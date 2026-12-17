import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

export type UserRole =
  | 'super_admin'
  | 'hospital_admin'
  | 'medical'
  | 'disposal_supervisor'
  | 'disposal';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  department?: string;
  hospitalName?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  register: (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    role: UserRole,
    department?: string,
    hospitalId?: string,
    hospitalName?: string,
    otp?: string
  ) => Promise<{ pendingApproval: boolean; message?: string }>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Backend-to-frontend role mapping
const mapUserTypeToRole = (userType: string): UserRole => {
  switch (userType) {
    case 'super_admin':
      return 'super_admin';
    case 'hospital_admin':
      return 'hospital_admin';
    case 'disposal_supervisor':
      return 'disposal_supervisor';
    case 'disposal_staff':
      return 'disposal';
    case 'medical_staff':
    default:
      return 'medical';
  }
};

// Frontend-to-backend mapping
const mapRoleToUserType = (role: UserRole): string => {
  switch (role) {
    case 'super_admin':
      return 'super_admin';
    case 'hospital_admin':
      return 'hospital_admin';
    case 'disposal_supervisor':
      return 'disposal_supervisor';
    case 'disposal':
      return 'disposal_staff';
    case 'medical':
    default:
      return 'medical_staff';
  }
};

export function getDashboardPathForRole(role?: UserRole): string {
  switch (role) {
    case 'super_admin':
      return '/super-admin';
    case 'hospital_admin':
      return '/hospital-admin';
    case 'disposal_supervisor':
      return '/supervisor';
    case 'disposal':
      return '/user2';
    case 'medical':
    default:
      return '/user1';
  }
}

export function getRoleDisplayName(role?: UserRole): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'hospital_admin':
      return 'Hospital Admin';
    case 'disposal_supervisor':
      return 'Disposal Supervisor';
    case 'disposal':
      return 'Disposal Staff';
    case 'medical':
    default:
      return 'Medical Staff';
  }
}

interface AuthProviderProps {
  children: React.ReactNode;
}

const DEMO_ACCOUNTS: Record<string, { password: string; user: User }> = {
  'superadmin@demo.com': {
    password: 'demo1234',
    user: {
      id: 'demo-super-admin-1',
      firstName: 'Vikram',
      lastName: 'Rao',
      email: 'superadmin@demo.com',
      role: 'super_admin',
      department: 'Global Governance',
    },
  },
  'hospitaladmin@demo.com': {
    password: 'demo1234',
    user: {
      id: 'demo-hospital-admin-1',
      firstName: 'Ananya',
      lastName: 'Nair',
      email: 'hospitaladmin@demo.com',
      role: 'hospital_admin',
      department: 'Administration',
      hospitalName: 'City General Hospital',
    },
  },
  'medical@demo.com': {
    password: 'demo1234',
    user: {
      id: 'demo-medical-1',
      firstName: 'Priya',
      lastName: 'Sharma',
      email: 'medical@demo.com',
      role: 'medical',
      department: 'ICU',
      hospitalName: 'City General Hospital',
    },
  },
  'supervisor@demo.com': {
    password: 'demo1234',
    user: {
      id: 'demo-supervisor-1',
      firstName: 'Rohan',
      lastName: 'Desai',
      email: 'supervisor@demo.com',
      role: 'disposal_supervisor',
      department: 'Waste Operations',
    },
  },
  'disposal@demo.com': {
    password: 'demo1234',
    user: {
      id: 'demo-disposal-1',
      firstName: 'Arjun',
      lastName: 'Mehta',
      email: 'disposal@demo.com',
      role: 'disposal',
      department: 'Waste Management',
    },
  },
};

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const demoUserRaw = localStorage.getItem('demoUser');
      if (demoUserRaw) {
        try {
          setUser(JSON.parse(demoUserRaw));
          setLoading(false);
          return;
        } catch {
          localStorage.removeItem('demoUser');
        }
      }

      const token = localStorage.getItem('token');
      if (token && token !== 'demo-token') {
        try {
          const response = await authService.getProfile();
          if (response.success && response.user) {
            const userData = response.user;
            setUser({
              id: userData._id || userData.id,
              firstName: userData.firstName,
              lastName: userData.lastName,
              email: userData.email,
              role: mapUserTypeToRole(userData.userType),
              department: userData.department,
              hospitalName: userData.hospitalName,
            });
          }
        } catch (error) {
          console.error('Failed to fetch user profile:', error);
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string, role: UserRole) => {
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const userType = mapRoleToUserType(role);

      try {
        const response = await authService.login(normalizedEmail, password, userType);

        if (response.success && response.token && response.user) {
          localStorage.removeItem('demoUser');
          localStorage.setItem('token', response.token);

          const userData = response.user;
          const mappedUser: User = {
            id: userData._id || userData.id,
            firstName: userData.firstName,
            lastName: userData.lastName,
            email: userData.email,
            role: mapUserTypeToRole(userData.userType),
            department: userData.department,
            hospitalName: userData.hospitalName,
          };

          setUser(mappedUser);
          return;
        }
        throw new Error('Login failed');
      } catch (apiError: unknown) {
        // Only fall back to offline demo mode when the backend is unreachable (network error / 5xx)
        const axiosErr = apiError as { response?: { status?: number } };
        const isBackendUnreachable = !axiosErr?.response || (axiosErr.response.status !== undefined && axiosErr.response.status >= 500);
        const demoMatch = DEMO_ACCOUNTS[normalizedEmail];
        if (isBackendUnreachable && demoMatch && demoMatch.password === password) {
          if (demoMatch.user.role !== role) {
            throw new Error(
              `This account is registered as ${getRoleDisplayName(demoMatch.user.role)}`
            );
          }
          localStorage.setItem('token', 'demo-token');
          localStorage.setItem('demoUser', JSON.stringify(demoMatch.user));
          setUser(demoMatch.user);
          return;
        }
        throw apiError;
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    role: UserRole,
    department?: string,
    hospitalId?: string,
    hospitalName?: string,
    otp = ''
  ) => {
    setLoading(true);
    try {
      const userType = mapRoleToUserType(role);
      const newUser = {
        email,
        password,
        firstName,
        lastName,
        userType,
        department,
        hospitalId,
        hospitalName,
        otp,
      };

      const response = await authService.register(newUser);

      if (response.success && response.pendingApproval) {
        return { pendingApproval: true, message: response.message };
      }

      if (response.success && response.token && response.user) {
        localStorage.setItem('token', response.token);

        const userData = response.user;
        const mappedUser: User = {
          id: userData._id || userData.id,
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          role: mapUserTypeToRole(userData.userType),
          department: userData.department,
          hospitalName: userData.hospitalName,
        };

        setUser(mappedUser);
        return { pendingApproval: false, message: response.message };
      } else {
        throw new Error('Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('demoUser');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
