import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { authAPI } from '../services/auth';
import { socketService } from '../services/socket';

interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
  status: string;
  lastLoginAt?: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: User }
  | { type: 'AUTH_ERROR'; payload: string }
  | { type: 'AUTH_LOGOUT' }
  | { type: 'CLEAR_ERROR' };

const initialState: AuthState = {
  user: null,
  loading: false,
  error: null,
  isAuthenticated: false,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, loading: true, error: null };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        loading: false,
        user: action.payload,
        isAuthenticated: true,
        error: null,
      };
    case 'AUTH_ERROR':
      return {
        ...state,
        loading: false,
        error: action.payload,
        user: null,
        isAuthenticated: false,
      };
    case 'AUTH_LOGOUT':
      return {
        ...initialState,
      };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

interface AuthContextType {
  state: AuthState;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const getRolePermissions = (roles: string[]): string[] => {
    const rolePermissions: Record<string, string[]> = {
      Admin: [
        'users:read', 'users:write', 'users:delete',
        'grc:read', 'grc:write', 'grc:delete',
        'siem:read', 'siem:write', 'siem:ack',
        'edr:read', 'edr:write', 'edr:act',
        'vuln:read', 'vuln:write', 'vuln:delete',
        'privacy:read', 'privacy:write', 'privacy:delete',
        'audit:read', 'audit:export',
        'dashboard:read', 'dashboard:export',
        'integrations:read', 'integrations:write'
      ],
      Analyst: [
        'grc:read', 'grc:write',
        'siem:read', 'siem:ack',
        'edr:read', 'edr:act',
        'vuln:read', 'vuln:write',
        'privacy:read', 'privacy:write',
        'audit:read',
        'dashboard:read'
      ],
      Auditor: [
        'grc:read',
        'siem:read',
        'edr:read',
        'vuln:read',
        'privacy:read',
        'audit:read', 'audit:export',
        'dashboard:read', 'dashboard:export'
      ]
    };

    const permissions = new Set<string>();
    roles.forEach(role => {
      const rolePerms = rolePermissions[role] || [];
      rolePerms.forEach(perm => permissions.add(perm));
    });

    return Array.from(permissions);
  };

  const hasPermission = (permission: string): boolean => {
    if (!state.user) return false;
    const userPermissions = getRolePermissions(state.user.roles);
    return userPermissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!state.user) return false;
    const userPermissions = getRolePermissions(state.user.roles);
    return permissions.some(permission => userPermissions.includes(permission));
  };

  const login = async (email: string, password: string): Promise<void> => {
    dispatch({ type: 'AUTH_START' });
    try {
      const response = await authAPI.login({ email, password });
      
      // Store tokens
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);
      
      // Connect to WebSocket
      socketService.connect(response.accessToken);
      
      dispatch({ type: 'AUTH_SUCCESS', payload: response.user });
    } catch (error: any) {
      const message = error.message || 'Login failed';
      dispatch({ type: 'AUTH_ERROR', payload: message });
      throw error;
    }
  };

  const logout = (): void => {
    // Remove tokens
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    
    // Disconnect WebSocket
    socketService.disconnect();
    
    // Call logout API
    authAPI.logout().catch(() => {
      // Ignore errors on logout
    });
    
    dispatch({ type: 'AUTH_LOGOUT' });
  };

  const clearError = (): void => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  // Check for existing authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        return;
      }

      dispatch({ type: 'AUTH_START' });
      try {
        const response = await authAPI.getMe();
        
        // Connect to WebSocket
        socketService.connect(token);
        
        dispatch({ type: 'AUTH_SUCCESS', payload: response.user });
      } catch (error) {
        // Token might be expired, try refresh
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          try {
            const refreshResponse = await authAPI.refreshToken(refreshToken);
            localStorage.setItem('accessToken', refreshResponse.accessToken);
            localStorage.setItem('refreshToken', refreshResponse.refreshToken);
            
            // Get user info with new token
            const userResponse = await authAPI.getMe();
            
            // Connect to WebSocket
            socketService.connect(refreshResponse.accessToken);
            
            dispatch({ type: 'AUTH_SUCCESS', payload: userResponse.user });
          } catch (refreshError) {
            // Refresh failed, clear tokens
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            dispatch({ type: 'AUTH_LOGOUT' });
          }
        } else {
          localStorage.removeItem('accessToken');
          dispatch({ type: 'AUTH_LOGOUT' });
        }
      }
    };

    checkAuth();
  }, []);

  const value: AuthContextType = {
    state,
    login,
    logout,
    clearError,
    hasPermission,
    hasAnyPermission,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};