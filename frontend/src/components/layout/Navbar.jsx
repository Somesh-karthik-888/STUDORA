import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sparkles, Flame, Shield, HeartHandshake, Zap, 
  User, LogOut, ChevronDown, CheckCircle2, AlertTriangle, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import api from '../../services/api';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { gameProfile, todayWellbeing, refreshGameProfile, refreshWellbeing, refreshSchedule, showNotification } = useApp();
  const navigate = useNavigate();
  const [scenarioOpen, setScenarioOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const handleApplyScenario = async (scenarioType) => {
    setIsSwitching(true);
    setScenarioOpen(false);
    try {
      const res = await api.post(`/demo/scenario/${scenarioType}`);
      await refreshWellbeing();
      await refreshGameProfile();
      await refreshSchedule();
      showNotification(`Applied ${scenarioType.toUpperCase()} demonstration scenario! ${res.data.message}`, 'success');
    } catch (err) {
      console.error('Failed to apply scenario', err);
      showNotification('Failed to apply demonstration scenario.', 'error');
    } finally {
      setIsSwitching(false);
    }
  };

  const avatarState = gameProfile?.avatar_state || todayWellbeing?.wellbeing_state || 'BALANCED';

  const getStateBadge = () => {
    switch (avatarState) {
      case 'ENERGISED':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500',
          icon: Zap,
          label: 'Energised (95% Cap)',
        };
      case 'STRAINED':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          dot: 'bg-rose-500',
          icon: AlertTriangle,
          label: 'Strained (60% Cap & Rest)',
        };
      default:
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
          icon: Shield,
          label: 'Balanced (80% Cap)',
        };
    }
  };

  const badge = getStateBadge();
  const BadgeIcon = badge.icon;

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 py-3 flex items-center justify-between transition-all">
      {/* Left: Mobile Title or Search/Context */}
      <div className="flex items-center gap-3">
        <Link to="/dashboard" className="md:hidden flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-purple-500/20">
            S
          </div>
          <span className="font-extrabold text-navy-950 text-lg tracking-tight">STUDORA</span>
        </Link>
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
          <span className="px-2 py-0.5 rounded-md bg-lavender-100 text-purple-700 font-semibold border border-purple-200/50">
            Academic Year: Third Year
          </span>
          <span className="text-slate-300">•</span>
          <span>Semester 6</span>
        </div>
      </div>

      {/* Right: Gamification Badges, Scenario Switcher & User Profile */}
      <div className="flex items-center gap-2 md:gap-4">
        {/* Wellbeing State Status Pill */}
        <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${badge.bg}`}>
          <span className={`w-2 h-2 rounded-full ${badge.dot} animate-pulse`} />
          <BadgeIcon className="w-3.5 h-3.5" />
          <span>{badge.label}</span>
        </div>

        {/* Gamification Stats: Level & Streak */}
        {gameProfile && (
          <div className="flex items-center gap-2">
            <Link
              to="/quest"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60 text-xs font-bold hover:bg-amber-100 transition shadow-sm"
              title="StudyQuest Level & XP"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Lvl {gameProfile.current_level}</span>
              <span className="text-amber-500 font-medium">({gameProfile.total_xp} XP)</span>
            </Link>

            <Link
              to="/quest"
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/60 text-xs font-bold hover:bg-rose-100 transition shadow-sm"
              title="Consecutive Study Streak"
            >
              <Flame className="w-3.5 h-3.5 text-rose-500" />
              <span>{gameProfile.current_streak}d Streak</span>
            </Link>
          </div>
        )}

        {/* Demo Scenario Switcher Dropdown (Crucial for Demo Review) */}
        <div className="relative">
          <button
            onClick={() => setScenarioOpen(!scenarioOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-navy-900 text-white hover:bg-navy-800 transition shadow-sm"
            title="Demo Scenario Switcher"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-mint-400 ${isSwitching ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Demo Scenario</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {scenarioOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-3 py-1.5 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Simulate Wellbeing Scenarios
              </div>
              <button
                onClick={() => handleApplyScenario('strained')}
                className="w-full text-left px-3 py-2 text-xs hover:bg-rose-50/60 flex items-start gap-2 text-slate-700"
              >
                <div className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 flex-shrink-0" />
                <div>
                  <div className="font-semibold text-rose-900">Strained Scenario (Demo)</div>
                  <div className="text-[11px] text-slate-500">Sleep: 5h • Stress: 8/10 • Energy: 3/10 (Trims capacity to 60%)</div>
                </div>
              </button>
              <button
                onClick={() => handleApplyScenario('energised')}
                className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50/60 flex items-start gap-2 text-slate-700"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                <div>
                  <div className="font-semibold text-emerald-900">Energised Scenario</div>
                  <div className="text-[11px] text-slate-500">Sleep: 8.5h • Stress: 2/10 • Energy: 9/10 (Boosts capacity to 95%)</div>
                </div>
              </button>
              <button
                onClick={() => handleApplyScenario('balanced')}
                className="w-full text-left px-3 py-2 text-xs hover:bg-purple-50/60 flex items-start gap-2 text-slate-700"
              >
                <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 flex-shrink-0" />
                <div>
                  <div className="font-semibold text-purple-900">Balanced Scenario</div>
                  <div className="text-[11px] text-slate-500">Sleep: 7.2h • Stress: 4/10 • Energy: 7/10 (Steady 80% study pace)</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-full hover:bg-slate-100 transition"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white font-bold flex items-center justify-center text-xs shadow-sm">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <span className="hidden md:inline text-xs font-semibold text-slate-700">
              {user?.full_name || 'Student'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-50">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-navy-950 truncate">{user?.full_name}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
              </div>
              <Link
                to="/profile"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-purple-50 transition"
              >
                <User className="w-3.5 h-3.5 text-purple-600" />
                Student Profile
              </Link>
              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-purple-50 transition"
              >
                <Shield className="w-3.5 h-3.5 text-purple-600" />
                Settings & Demo Reset
              </Link>
              <div className="border-t border-slate-100 my-1" />
              <button
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 transition text-left"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
