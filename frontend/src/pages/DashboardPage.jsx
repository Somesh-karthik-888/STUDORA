import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sparkles, Calendar, HeartPulse, Swords, Timer, ArrowRight, 
  CheckCircle2, Clock, AlertTriangle, Zap, Shield, Play, 
  Flame, TrendingUp, BookOpen, RefreshCw, ChevronRight
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { CompanionAvatar } from '../components/common/CompanionAvatar';

export const DashboardPage = () => {
  const { user } = useAuth();
  const { gameProfile, todayWellbeing, activeSchedule, refreshSchedule, showNotification } = useApp();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tasksRes, profileRes] = await Promise.all([
          api.get('/tasks'),
          api.get('/profile'),
        ]);
        setTasks(tasksRes.data);
        setProfile(profileRes.data);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleQuickGenerateSchedule = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/ai/generate-schedule', { force_regenerate: true });
      await refreshSchedule();
      showNotification(`AI Smart Schedule generated! ${res.data.rationale}`, 'success');
    } catch (err) {
      console.error(err);
      showNotification('Failed to generate schedule. Please try again.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const pendingTasks = tasks.filter((t) => t.status !== 'completed');
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const urgentTasks = [...pendingTasks].sort((a, b) => b.calculated_priority - a.calculated_priority).slice(0, 4);

  // Wellbeing calculation
  const freeHours = profile?.daily_free_hours || 4.0;
  const wbFactor = todayWellbeing?.wellbeing_factor || (todayWellbeing?.wellbeing_state === 'STRAINED' ? 0.60 : 0.80);
  const effectiveCapacityHours = (freeHours * wbFactor).toFixed(1);
  const currentState = todayWellbeing?.wellbeing_state || 'BALANCED';

  return (
    <div className="space-y-6">
      {/* Welcome Banner & Avatar Companion */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 p-6 rounded-3xl bg-gradient-to-r from-navy-950 via-purple-950 to-navy-900 text-white shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute right-0 top-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="space-y-3 relative z-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-semibold border border-purple-500/30">
              <Sparkles className="w-3.5 h-3.5 text-mint-400" />
              <span>Smart Academic Workflow</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug">
              Welcome back, {user?.full_name?.split(' ')[0] || 'Scholar'}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              STUDORA has analyzed your academic deadlines and today’s wellbeing metrics. Your daily study pacing is calibrated to prevent burnout while maximizing grade retention.
            </p>
          </div>

          {/* Quick Metrics Bar inside Hero */}
          <div className="grid grid-cols-3 gap-3 pt-6 mt-4 border-t border-slate-800/80 relative z-10 text-center sm:text-left">
            <div>
              <p className="text-[11px] text-slate-400 font-medium">Free Available Time</p>
              <p className="text-lg font-extrabold text-white">{freeHours} Hours</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">Wellbeing Factor</p>
              <p className="text-lg font-extrabold text-mint-400">× {wbFactor}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-medium">Adaptive Capacity</p>
              <p className="text-lg font-extrabold text-amber-300">{effectiveCapacityHours} Hours</p>
            </div>
          </div>
        </div>

        {/* Companion Avatar Card */}
        <div className="flex flex-col justify-between">
          <CompanionAvatar state={currentState} />
        </div>
      </div>

      {/* Main Grid: AI Today's Schedule & Academic Priority Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Smart Schedule Preview */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-navy-950">
                    Today’s AI Smart Schedule
                  </h2>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">
                    {activeSchedule?.wellbeing_state || currentState}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Overlaps prevented • Automatic restorative breaks • Priority weighted
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleQuickGenerateSchedule}
                  disabled={generating}
                  className="px-3.5 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-sm flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                  <span>{generating ? 'Calculating...' : 'Regenerate'}</span>
                </button>
                <Link
                  to="/schedule"
                  className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
                  title="Full Schedule View"
                >
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Schedule Rationale Box */}
            {activeSchedule?.rationale && (
              <div className="p-3.5 rounded-2xl bg-lavender-50 border border-purple-200/70 text-xs text-slate-700 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-purple-950">AI Pacing Decision: </span>
                  <span>{activeSchedule.rationale}</span>
                </div>
              </div>
            )}

            {/* Schedule Timeline Items */}
            {activeSchedule?.items && activeSchedule.items.length > 0 ? (
              <div className="space-y-2.5">
                {activeSchedule.items.slice(0, 5).map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-2xl border transition flex items-center justify-between ${
                      item.is_break
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                        : 'bg-white border-slate-200/90 text-navy-950 hover:border-purple-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-14 text-center py-1 rounded-lg text-xs font-bold ${
                          item.is_break ? 'bg-emerald-200/60 text-emerald-800' : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {item.start_time}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold">{item.title}</p>
                          {item.subject_name && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                              {item.subject_name}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1">{item.reason}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">
                        {item.duration_minutes}m
                      </span>
                      {!item.is_break && (
                        <Link
                          to={`/timer?taskId=${item.task_id || ''}`}
                          className="px-2.5 py-1.5 rounded-lg bg-navy-900 text-white font-bold text-[11px] hover:bg-purple-700 transition flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 text-mint-400" />
                          <span>Start</span>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 space-y-3">
                <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-medium text-slate-500">
                  No active schedule generated for today yet.
                </p>
                <button
                  onClick={handleQuickGenerateSchedule}
                  disabled={generating}
                  className="px-4 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition"
                >
                  Generate Smart Schedule Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: High Priority Tasks & Boss Battle */}
        <div className="space-y-6">
          {/* Boss Battle Upcoming Exam Card */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-900 to-indigo-950 text-white shadow-card space-y-3 border border-purple-800/80">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-400 text-navy-950 uppercase tracking-wider">
                Active Boss Battle
              </span>
              <Swords className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white">DBMS Final Exam Boss</h3>
              <p className="text-xs text-purple-200">Midterm Challenge • Due in 5 Days</p>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-purple-300 font-semibold">
                <span>Preparation HP</span>
                <span>35% Defeated</span>
              </div>
              <div className="w-full bg-purple-950 h-2 rounded-full overflow-hidden border border-purple-800">
                <div className="bg-gradient-to-r from-amber-400 to-mint-400 h-full w-[35%] rounded-full" />
              </div>
            </div>
            <Link
              to="/quest"
              className="w-full mt-2 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition text-center text-xs font-bold text-white block"
            >
              View Boss Quests →
            </Link>
          </div>

          {/* Urgent Deadlines sorted by priority */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-navy-950 text-sm">
                Priority Academic Tasks
              </h3>
              <Link to="/planner" className="text-xs text-purple-700 font-bold hover:underline">
                View All ({pendingTasks.length})
              </Link>
            </div>

            <div className="space-y-2.5">
              {urgentTasks.length > 0 ? (
                urgentTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3 rounded-2xl bg-lavender-50/50 border border-slate-200/70 hover:border-purple-300 transition space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded text-white"
                        style={{ backgroundColor: t.subject_color || '#8B5CF6' }}
                      >
                        {t.subject_name || 'General'}
                      </span>
                      <span className="text-[11px] font-extrabold text-purple-700">
                        Priority: {t.calculated_priority.toFixed(2)}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-navy-950 truncate">{t.title}</p>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Due: {t.due_date}</span>
                      <span className="font-semibold text-slate-700">{t.progress}% done</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-4">No pending tasks!</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
