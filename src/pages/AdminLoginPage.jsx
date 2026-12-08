import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, ArrowRight, AlertCircle, ShieldCheck, MapPin, Eye, EyeOff, KeyRound, ExternalLink } from 'lucide-react';
import Cafe67Logo from '../components/Cafe67Logo';
import { api } from '../api';
import { hydratePersistentAuth, removePersistentToken, setPersistentToken } from '../utils/persistentAuth';

const CAFE67_MAPS_URL = 'https://maps.app.goo.gl/9vEo7HJGRPPqERF29';

export default function AdminLoginPage({ embedded = false, onLoginSuccess }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    hydratePersistentAuth().then(async ({ adminToken }) => {
      if (cancelled || !adminToken) return;
      try {
        const res = await api.verifyAdminSession(adminToken);
        if (cancelled) return;
        if (res && res.valid === false) {
          await removePersistentToken('qr_admin_token');
          return;
        }
        if (res?.kitchenToken) {
          await setPersistentToken('qr_kitchen_token', res.kitchenToken);
        }
        if (onLoginSuccess) onLoginSuccess(adminToken);
        else navigate('/admin');
      } catch {
        if (!cancelled) {
          if (onLoginSuccess) onLoginSuccess(adminToken);
          else navigate('/admin');
        }
      }
    });
    return () => { cancelled = true; };
  }, [navigate, onLoginSuccess]);

  const [isResetMode, setIsResetMode] = useState(false);
  const [resetAuthType, setResetAuthType] = useState('current'); // 'current' | 'pin'
  const [resetAuthInput, setResetAuthInput] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');
  const [resetStatus, setResetStatus] = useState({ error: '', success: '', loading: false });

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await api.adminLogin(username, password);
      await setPersistentToken('qr_admin_token', res.token);
      if (res?.kitchenToken) {
        await setPersistentToken('qr_kitchen_token', res.kitchenToken);
      }
      if (onLoginSuccess) {
        onLoginSuccess(res.token);
      } else {
        navigate('/admin');
      }
    } catch (err) {
      setError(err.message || 'Invalid manager credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetAdminPassword = async (e) => {
    e.preventDefault();
    setResetStatus({ error: '', success: '', loading: true });

    if (resetNewPass.trim().length < 4) {
      setResetStatus({ error: 'New admin password must be at least 4 characters.', success: '', loading: false });
      return;
    }
    if (resetNewPass !== resetConfirmPass) {
      setResetStatus({ error: 'Passwords do not match.', success: '', loading: false });
      return;
    }

    try {
      const payload = resetAuthType === 'current'
        ? { currentPassword: resetAuthInput, newPassword: resetNewPass.trim() }
        : { recoveryPin: resetAuthInput, newPassword: resetNewPass.trim() };

      const res = await api.resetAdminPassword(payload);
      setResetStatus({ error: '', success: res.message || 'Admin password updated!', loading: false });
      setPassword(resetNewPass.trim());
      setResetAuthInput('');
      setResetNewPass('');
      setResetConfirmPass('');

      setTimeout(() => {
        setIsResetMode(false);
        setResetStatus({ error: '', success: '', loading: false });
      }, 1400);
    } catch (err) {
      setResetStatus({ error: err.message || 'Failed to reset admin password', success: '', loading: false });
    }
  };

  return (
    <div className={`${embedded ? 'min-h-[75vh] py-6 pb-24' : 'min-h-screen p-4'} claude-canvas text-[#2B1E16] flex flex-col items-center justify-center px-4 relative overflow-hidden font-sans`}>
      <div className="w-full max-w-md relative z-10">
        {/* Main Editorial Card */}
        <div className="claude-card p-7 sm:p-8 rounded-3xl relative overflow-hidden">
          {/* Top Jungle Green & Terracotta Accent Line */}
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#2D5A27] via-[#E09F3E] to-[#D96B43]" />

          {/* Logo & Header */}
          <div className="flex flex-col items-center text-center mb-6 pt-1">
            <Cafe67Logo size="lg" showWordmark={false} />
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#2B1E16] mt-3 tracking-tight">
              Jungle <span className="text-[#D96B43]">Cafe 67</span>
            </h1>
            <span className="mt-2 text-[11px] font-bold tracking-wider uppercase text-[#2D5A27] bg-[#EAF3E6] border border-[#BDD4B5] px-3 py-1 rounded-full">
              Manager &amp; Cashier Portal
            </span>
            <p className="text-xs text-[#5C564E] mt-2.5 max-w-xs leading-relaxed">
              {isResetMode
                ? 'Reset your Admin Portal password directly within this workspace'
                : 'Sign in to manage live table orders, billing receipts, menu items, QR standees & UPI settings.'}
            </p>
          </div>

          {!isResetMode ? (
            <>
              {error && (
                <div className="p-3 mb-5 bg-[#FCEEEC] border border-[#F2C7C1] rounded-2xl text-xs text-[#B9382C] font-medium flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#B9382C]" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#8A8277] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#DCE4D3] rounded-xl text-xs sm:text-sm text-[#2B1E16] placeholder-[#8A8277] outline-none focus:border-[#2D5A27] focus:ring-2 focus:ring-[#2D5A27]/15 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                    Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8A8277] absolute left-3.5 top-3" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      autoFocus
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full pl-10 pr-10 py-2.5 bg-white border border-[#DCE4D3] rounded-xl text-xs sm:text-sm text-[#2B1E16] placeholder-[#8A8277] outline-none focus:border-[#2D5A27] focus:ring-2 focus:ring-[#2D5A27]/15 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-2.5 text-[#8A8277] hover:text-[#2B1E16] cursor-pointer"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 bg-[#2D5A27] hover:bg-[#23471E] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span>Signing in...</span>
                    ) : (
                      <>
                        <span>Enter Manager Portal</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>

                <div className="pt-1 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsResetMode(true);
                      setResetStatus({ error: '', success: '', loading: false });
                    }}
                    className="font-semibold text-[#D96B43] hover:text-[#C25832] flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Reset Password</span>
                  </button>

                  <Link
                    to="/customer-menu?tableNumber=1"
                    className="font-semibold text-[#2D5A27] hover:underline"
                  >
                    View Customer Menu &rarr;
                  </Link>
                </div>
              </form>
            </>
          ) : (
            <form onSubmit={handleResetAdminPassword} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#EEF3E7] rounded-xl border border-[#DCE4D3]">
                <button
                  type="button"
                  onClick={() => {
                    setResetAuthType('current');
                    setResetAuthInput('');
                  }}
                  className={`py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    resetAuthType === 'current' ? 'bg-[#2D5A27] text-white' : 'text-[#5C564E] hover:text-[#2B1E16]'
                  }`}
                >
                  Current Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetAuthType('pin');
                    setResetAuthInput('');
                  }}
                  className={`py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    resetAuthType === 'pin' ? 'bg-[#2D5A27] text-white' : 'text-[#5C564E] hover:text-[#2B1E16]'
                  }`}
                >
                  Recovery PIN
                </button>
              </div>

              {resetStatus.error && (
                <div className="p-2.5 bg-[#FCEEEC] border border-[#F2C7C1] rounded-xl text-xs text-[#B9382C] font-medium">
                  {resetStatus.error}
                </div>
              )}
              {resetStatus.success && (
                <div className="p-2.5 bg-[#EAF3E6] border border-[#BDD4B5] rounded-xl text-xs text-[#2D5A27] font-medium">
                  {resetStatus.success}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-[#5C564E] mb-1">
                  {resetAuthType === 'current' ? 'Current Admin Password' : 'Manager Recovery PIN'}
                </label>
                <input
                  type="password"
                  required
                  value={resetAuthInput}
                  onChange={(e) => setResetAuthInput(e.target.value)}
                  placeholder={resetAuthType === 'current' ? 'Enter current admin password' : 'Enter 4-digit recovery PIN'}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#DCE4D3] rounded-xl text-xs text-[#2B1E16] outline-none focus:border-[#2D5A27]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5C564E] mb-1">
                  New Admin Password (min 4 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="Enter new admin password"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#DCE4D3] rounded-xl text-xs text-[#2B1E16] outline-none focus:border-[#2D5A27]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#5C564E] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={resetConfirmPass}
                  onChange={(e) => setResetConfirmPass(e.target.value)}
                  placeholder="Re-enter new admin password"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#DCE4D3] rounded-xl text-xs text-[#2B1E16] outline-none focus:border-[#2D5A27]"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsResetMode(false);
                    setResetStatus({ error: '', success: '', loading: false });
                  }}
                  className="flex-1 py-2.5 text-xs font-bold text-[#5C564E] bg-[#EEF3E7] hover:bg-[#DCEBD7] rounded-xl border border-[#DCE4D3] cursor-pointer"
                >
                  Back to Login
                </button>
                <button
                  type="submit"
                  disabled={resetStatus.loading}
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-[#2D5A27] hover:bg-[#23471E] rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {resetStatus.loading ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}

          {/* Security Footer */}
          <div className="mt-6 pt-4 border-t border-[#E6ECE0] flex items-center justify-center text-xs text-[#5C564E]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#2D5A27]" />
              <span>Authorized Admin Access Only</span>
            </span>
          </div>
        </div>

        {/* Footer Restaurant Info */}
        <div className="mt-5 text-center text-xs text-[#5C564E] space-y-1">
          <p className="font-editorial font-semibold text-[#2B1E16] text-sm">Jungle Cafe 67</p>
          <a
            href={CAFE67_MAPS_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 text-[11px] text-[#2D5A27] hover:underline font-medium"
          >
            <MapPin className="w-3 h-3 text-[#D96B43] shrink-0" />
            <span>Eachanari, Coimbatore South, Tamil Nadu 641021</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
