export type ThemeMode = 'light' | 'dark' | 'dark-grey';

export interface AdminRole {
  slug: string;
  name: string;
}

export interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  status: 'invited' | 'active' | 'disabled';
  mustChangePassword: boolean;
  roles: AdminRole[];
  permissions: string[];
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string>;
  };
  requestId?: string;
}

export interface ApiSuccessBody<T> {
  success: true;
  data: T;
  requestId?: string;
}
