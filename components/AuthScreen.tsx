import React, { useState } from 'react';
import { User } from '../types';
import { authService } from '../services/authService';
import { Button } from './Button';
import { BrainCircuit, Lock, User as UserIcon, ArrowRight } from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess: (user: User) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!username || !password) {
      setError('请输入用户名和密码');
      return;
    }

    setLoading(true);
    try {
      let user: User;
      if (isRegistering) {
        user = await authService.register(username, password);
      } else {
        user = await authService.login(username, password);
      }
      onLoginSuccess(user);
    } catch (err: any) {
      setError(err.message || "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] fade-in w-full max-w-md mx-auto px-4">
      <div className="p-4 bg-indigo-50 rounded-full text-indigo-600 mb-6 shadow-inner">
        <BrainCircuit size={48} strokeWidth={1.5} />
      </div>

      <h2 className="text-2xl font-bold text-slate-800 mb-2">
        {isRegistering ? '创建你的职场档案' : '欢迎回到认知地平线'}
      </h2>
      <p className="text-slate-500 mb-8 text-center text-sm">
        {isRegistering ? '开启你的专属认知评估之旅' : '登录以继续你的脑力挑战'}
      </p>

      <div className="w-full bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider ml-1">用户名</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                placeholder="请输入用户名"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider ml-1">密码</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                placeholder="请输入密码"
              />
            </div>
          </div>

          {error && (
            <div className="text-rose-500 text-sm bg-rose-50 p-2 rounded-lg text-center animate-pulse">
              {error}
            </div>
          )}

          <Button 
            type="submit" 
            fullWidth 
            disabled={loading}
            className="mt-4 flex items-center justify-center gap-2"
          >
            {loading ? '处理中...' : (isRegistering ? '注册并登录' : '立即登录')}
            {!loading && <ArrowRight size={18} />}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError('');
            }}
            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
          >
            {isRegistering ? '已有账号？去登录' : '没有账号？创建新账号'}
          </button>
        </div>
      </div>
    </div>
  );
};