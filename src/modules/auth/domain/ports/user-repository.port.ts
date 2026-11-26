
export interface AuthUserData {
  id: string;
  email: string;
  passwordHash: string;
  role: 'viewer' | 'editor' | 'verifier' | 'admin';
  isActive: boolean;
}

export interface UserRepositoryPort {
  // Used during login
  findByEmail(email: string): Promise<AuthUserData | null>;

  // Used during refresh token validation
  findById(id: string): Promise<AuthUserData | null>;
}
