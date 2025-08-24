// Mock authentication service for demo purposes
// In production, this would connect to the actual backend API

interface LoginRequest {
  email: string;
  password: string;
}

interface LoginResponse {
  message: string;
  user: {
    _id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    status: string;
    lastLoginAt?: string;
  };
  accessToken: string;
  refreshToken: string;
}

interface RefreshTokenResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
}

interface GetMeResponse {
  user: {
    _id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    status: string;
    lastLoginAt?: string;
  };
}

// Demo users for testing
const demoUsers = [
  {
    _id: 'admin-001',
    email: 'admin@gcda.com',
    password: 'admin123',
    firstName: 'System',
    lastName: 'Administrator',
    roles: ['Admin'],
    status: 'active',
    lastLoginAt: new Date().toISOString()
  },
  {
    _id: 'analyst-001',
    email: 'analyst@gcda.com',
    password: 'analyst123',
    firstName: 'Security',
    lastName: 'Analyst',
    roles: ['Analyst'],
    status: 'active',
    lastLoginAt: new Date().toISOString()
  },
  {
    _id: 'auditor-001',
    email: 'auditor@gcda.com',
    password: 'auditor123',
    firstName: 'Compliance',
    lastName: 'Auditor',
    roles: ['Auditor'],
    status: 'active',
    lastLoginAt: new Date().toISOString()
  }
];

// Generate mock JWT tokens
const generateMockToken = (user: any) => {
  const payload = {
    userId: user._id,
    email: user.email,
    roles: user.roles,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (15 * 60) // 15 minutes
  };
  return btoa(JSON.stringify(payload));
};

const generateMockRefreshToken = (user: any) => {
  const payload = {
    userId: user._id,
    type: 'refresh',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
  };
  return btoa(JSON.stringify(payload));
};
export const authAPI = {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const user = demoUsers.find(u => 
      u.email === credentials.email && u.password === credentials.password
    );
    
    if (!user) {
      throw new Error('Invalid email or password');
    }
    
    const { password, ...userWithoutPassword } = user;
    
    return {
      message: 'Login successful',
      user: userWithoutPassword,
      accessToken: generateMockToken(user),
      refreshToken: generateMockRefreshToken(user)
    };
  },

  async logout(): Promise<{ message: string }> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    return { message: 'Logout successful' };
  },

  async refreshToken(refreshToken: string): Promise<RefreshTokenResponse> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    try {
      const payload = JSON.parse(atob(refreshToken));
      const user = demoUsers.find(u => u._id === payload.userId);
      
      if (!user || payload.exp < Math.floor(Date.now() / 1000)) {
        throw new Error('Invalid or expired refresh token');
      }
      
      return {
        message: 'Token refreshed successfully',
        accessToken: generateMockToken(user),
        refreshToken: generateMockRefreshToken(user)
      };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  },

  async getMe(): Promise<GetMeResponse> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const token = localStorage.getItem('accessToken');
    if (!token) {
      throw new Error('No access token found');
    }
    
    try {
      const payload = JSON.parse(atob(token));
      const user = demoUsers.find(u => u._id === payload.userId);
      
      if (!user || payload.exp < Math.floor(Date.now() / 1000)) {
        throw new Error('Token expired');
      }
      
      const { password, ...userWithoutPassword } = user;
      
      return {
        user: userWithoutPassword
      };
    } catch (error) {
      throw new Error('Invalid access token');
    }
  },

  async signup(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    roles?: string[];
  }): Promise<LoginResponse> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Check if user already exists
    const existingUser = demoUsers.find(u => u.email === userData.email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }
    
    const newUser = {
      _id: `user-${Date.now()}`,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      roles: userData.roles || ['Analyst'],
      status: 'active',
      lastLoginAt: new Date().toISOString()
    };
    
    // In a real app, this would be saved to the database
    demoUsers.push({ ...newUser, password: userData.password });
    
    const { password, ...userWithoutPassword } = newUser;
    
    return {
      message: 'User created successfully',
      user: userWithoutPassword,
      accessToken: generateMockToken(newUser),
      refreshToken: generateMockRefreshToken(newUser)
    };
  },
};