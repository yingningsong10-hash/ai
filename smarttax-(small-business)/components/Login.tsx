import React, { useState } from 'react';
import { User as UserIcon, Lock, ArrowRight, Sparkles, Hexagon, ShieldCheck } from 'lucide-react';
import { COMPANY_NAME } from '../constants';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username || !password) {
        setError("请输入账号和密码");
        return;
    }

    if (username.length < 3) {
        setError("账号长度至少需要3个字符");
        return;
    }

    if (isRegistering && password !== confirmPassword) {
        setError("两次输入的密码不一致");
        return;
    }
    
    setIsLoading(true);

    // Simulate network delay for UX
    setTimeout(() => {
      try {
        const storedUsersStr = localStorage.getItem('smarttax_users');
        const users: User[] = storedUsersStr ? JSON.parse(storedUsersStr) : [];

        if (isRegistering) {
            // REGISTRATION LOGIC
            const existingUser = users.find(u => u.username === username);
            if (existingUser) {
                setError("该账号已被注册，请直接登录");
                setIsLoading(false);
                return;
            }

            const newUser: User = {
                username,
                password, // Note: In production, hash this!
                createdAt: Date.now()
            };

            users.push(newUser);
            localStorage.setItem('smarttax_users', JSON.stringify(users));
            
            // Auto login after register
            onLogin(newUser);
        } else {
            // LOGIN LOGIC
            const user = users.find(u => u.username === username && u.password === password);
            
            if (user) {
                onLogin(user);
            } else {
                setError("账号或密码错误，请重试");
                setIsLoading(false);
            }
        }
      } catch (err) {
        setError("系统错误，请清除浏览器缓存重试");
        setIsLoading(false);
      }
    }, 1000);
  };

  const toggleMode = () => {
      setIsRegistering(!isRegistering);
      setError(null);
      setPassword('');
      setConfirmPassword('');
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center relative overflow-hidden font-sans">
      <style>{`
        @keyframes grid-move {
          0% { transform: perspective(500px) rotateX(60deg) translateY(0); }
          100% { transform: perspective(500px) rotateX(60deg) translateY(40px); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.3; }
          50% { transform: translateY(-20px) scale(1.2); opacity: 0.6; }
        }
        .tech-grid {
          position: absolute;
          bottom: -30%;
          left: -50%;
          width: 200%;
          height: 100%;
          background-image: 
            linear-gradient(to right, rgba(59, 130, 246, 0.1) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(59, 130, 246, 0.1) 1px, transparent 1px);
          background-size: 40px 40px;
          animation: grid-move 3s linear infinite;
          mask-image: linear-gradient(to top, black, transparent 80%);
          z-index: 0;
        }
        .scan-line {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: linear-gradient(to bottom, transparent 50%, rgba(0, 0, 0, 0.3) 50%);
          background-size: 100% 4px;
          pointer-events: none;
          z-index: 5;
          opacity: 0.2;
        }
      `}</style>

      {/* Dynamic Background */}
      {/* 1. Moving Grid Floor */}
      <div className="tech-grid"></div>

      {/* 2. Ambient Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full bg-blue-600/10 blur-[120px] animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[100px] animate-pulse" style={{ animationDuration: '10s', animationDelay: '1s' }} />
      
      {/* 3. Floating Particles */}
      {[...Array(6)].map((_, i) => (
        <div 
            key={i}
            className="absolute rounded-full bg-blue-400 blur-sm"
            style={{
                width: Math.random() * 6 + 2 + 'px',
                height: Math.random() * 6 + 2 + 'px',
                top: Math.random() * 100 + '%',
                left: Math.random() * 100 + '%',
                animation: `float ${Math.random() * 5 + 3}s ease-in-out infinite`,
                animationDelay: `${Math.random() * 2}s`
            }}
        />
      ))}

      {/* 4. Scanline Overlay */}
      <div className="scan-line"></div>
      
      {/* Login Card */}
      <div className="w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl relative z-10 mx-4 ring-1 ring-white/5 overflow-hidden">
        {/* Decorative top border line */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-70"></div>

        <div className="text-center mb-8 relative">
          <div className="flex justify-center mb-6">
            <div className="relative">
                <div className="absolute inset-0 bg-blue-500 blur-xl opacity-30 rounded-full animate-pulse"></div>
                <div className="relative p-4 bg-slate-900 rounded-xl border border-slate-700 shadow-lg group hover:border-blue-500/50 transition-all duration-500">
                    <Hexagon className="w-10 h-10 text-blue-500 group-hover:rotate-180 transition-transform duration-700 ease-out" strokeWidth={1.5} />
                </div>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-wider mb-2">{COMPANY_NAME}</h1>
          <p className="text-slate-400 text-sm font-light tracking-widest uppercase">
              {isRegistering ? 'Create Account' : 'SmartTax Intelligent System'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center animate-fade-in">
                  {error}
              </div>
          )}

          <div className="space-y-2 group">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider ml-1 group-focus-within:text-blue-400 transition-colors">
                账号 / Username
            </label>
            <div className="relative">
              <UserIcon className="absolute left-4 top-3.5 w-5 h-5 text-slate-500 group-focus-within:text-blue-400 transition-colors duration-300" />
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all duration-300"
                placeholder="Enter username"
              />
            </div>
          </div>

          <div className="space-y-2 group">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider ml-1 group-focus-within:text-blue-400 transition-colors">
                密码 / Password
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-3.5 w-5 h-5 text-slate-500 group-focus-within:text-blue-400 transition-colors duration-300" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all duration-300"
                placeholder="Enter password"
              />
            </div>
          </div>

          {/* Confirm Password Field for Registration */}
          <div className={`space-y-2 group overflow-hidden transition-all duration-300 ease-in-out ${isRegistering ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0'}`}>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider ml-1 group-focus-within:text-blue-400 transition-colors">
                确认密码 / Confirm
            </label>
            <div className="relative">
              <ShieldCheck className="absolute left-4 top-3.5 w-5 h-5 text-slate-500 group-focus-within:text-blue-400 transition-colors duration-300" />
              <input 
                type="password" 
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-slate-950/50 border border-slate-800 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500/50 transition-all duration-300"
                placeholder="Repeat password"
              />
            </div>
          </div>

          <div className="pt-2">
            <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-900/30 transition-all transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed border border-blue-500/30"
            >
                {isLoading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                <>
                    {isRegistering ? '立即注册' : '登录系统'} 
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
                )}
            </button>
          </div>
        </form>

        <div className="mt-8 text-center">
            <p className="text-slate-500 text-sm mb-4">
                {isRegistering ? '已有账号? ' : '还没有账号? '}
                <button 
                    onClick={toggleMode}
                    className="text-blue-400 hover:text-blue-300 font-medium ml-1 transition-colors outline-none focus:underline"
                >
                    {isRegistering ? '直接登录' : '立即注册'}
                </button>
            </p>
            
            <div className="flex items-center justify-center gap-2 text-slate-600 text-[10px] uppercase tracking-widest opacity-60 mt-6">
                <Sparkles className="w-3 h-3" />
                <span>Powered by {COMPANY_NAME} Tech</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Login;