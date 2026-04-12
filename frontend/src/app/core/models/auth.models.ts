export interface User {
  id: string;
  username: string;
  email: string;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface Session {
  token: string;
  user: User;
}

export interface AuthPayload {
  success: boolean;
  message: string;
  token?: string | null;
  user?: User | null;
  error?: string | null;
}
