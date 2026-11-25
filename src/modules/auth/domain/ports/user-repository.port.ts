export interface AuthUserData{
    // data needed to login
    id: string;
    email: string;
    passwordHash: string;
    role: 'viewer' | 'editor' | 'verifier' | 'admin' ;
    isActive: boolean;
}

export interface UserRepositoryPort {
    // search by email
  findByEmail(email: string): Promise<AuthUserData | null>;
}
