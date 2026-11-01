import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Sparkles, CalendarCheck, BookOpen, 
  HeartPulse, Swords, Timer, BarChart3, UserCircle, 
  Settings, Award, TreePine, ShieldCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Sidebar = () => {
  const { gameProfile } = useApp();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'AI Schedule', path: '/schedule', icon: Sparkles, badge: 'AI' },
    { name: 'Academic Planner', path: '/planner', icon: CalendarCheck },
    { name: 'Subjects', path: '/subjects', icon: BookOpen },
    { name: 'Wellbeing Monitor', path: '/wellbeing', icon: HeartPulse },
    { name: 'StudyQuest', path: '/quest', icon: Swords, badge: 'XP' },
    { name: 'Focus Timer', path: '/timer', icon: Timer },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Student Profile', path: '/profile', icon: UserCircle },
    { name: 'Settings & Demo', path: '/settings', icon: Settings },
  ];

  const todayXp = gameProfile?.daily_xp_today || 0;
  const xpCap = gameProfile?.daily_xp_cap || 500;
  const xpCapPercent = Math.min(100, Math.round((todayXp / xpCap) * 100));

  return (
    <aside className="w-64 bg-navy-950 text-slate-300 flex flex-col flex-shrink-0 min-h-screen border-r border-slate-800/80 select-none">
      {/* Brand Logo & Title */}
      <div className="p-5 flex items-center gap-3 border-b border-slate-800/60">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-mint-500 flex items-center justify-center text-white font-extrabold text-lg shadow-lg shadow-purple-900/40">
          S
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-white text-lg tracking-tight">STUDORA</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-mint-500/20 text-mint-400 border border-mint-500/30">
              AI
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-medium">Smart Academic & Wellbeing</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-300">
          Main Modules
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-900/40 font-bold'
                    : 'text-slate-200 hover:bg-slate-800/70 hover:text-white'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 text-purple-300" />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-mint-500/20 text-mint-400 border border-mint-500/30">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Daily XP Cap Card & Focus Forest Summary */}
      <div className="p-4 m-3 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-inner">
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Daily XP Balance</span>
          </div>
          <span className="text-[11px] font-semibold text-mint-400">
            {todayXp}/{xpCap}
          </span>
        </div>
        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-purple-500 to-mint-400 h-full rounded-full transition-all duration-500"
            style={{ width: `${xpCapPercent}%` }}
          />
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-300">
          <div className="flex items-center gap-1.5">
            <TreePine className="w-3.5 h-3.5 text-mint-400" />
            <span>Focus Forest</span>
          </div>
          <span className="font-bold text-white">{gameProfile?.trees_grown || 0} Trees Grown</span>
        </div>
      </div>
    </aside>
  );
};
