import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { loginSchema } from '../shared/rules';
import type { ApiResponse, UserDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { PublicLayout } from '../components/layout/PublicLayout';

type LoginFormValues = {
  email: string;
  password: string;
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useToastStore((s) => s.push);
  const [serverError, setServerError] = useState<string | null>(null);

  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const res = await api.post<ApiResponse<{ token: string; user: UserDTO; unreadNotifications?: number }>>(
        '/auth/login',
        values,
      );
      setSession({
        token: res.data.data.token,
        user: res.data.data.user,
        provider: 'local',
        unreadNotifications: res.data.data.unreadNotifications ?? 0,
      });
      pushToast('success', `Welcome back, ${res.data.data.user.fullName}`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Unable to sign in.'));
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 sm:p-8 shadow-sm">
          <div className="mb-7">
            <h1 className="font-display text-2xl font-bold text-[#102B3F] dark:text-white tracking-tight">
              Sign in to PILLION
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
              Access your bookings, published routes, and driver requests.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                />
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] dark:hover:bg-[#149385] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
            New to PILLION?{' '}
            <Link to="/register" className="font-semibold text-[#18A999] hover:text-[#12897C]">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
