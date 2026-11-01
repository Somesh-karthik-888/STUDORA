import React, { useState, useEffect } from 'react';
import { 
  BarChart3, TrendingUp, Calendar, Clock, Award, 
  Flame, CheckCircle2, HeartPulse, BookOpen, Layers, Zap
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, AreaChart, Area, 
  XAxis, YAxis, Tooltip, CartesianGrid, Legend, PieChart, Pie, Cell 
} from 'recharts';
import api from '../services/api';

export const AnalyticsPage = () => {
  const [overview, setOverview] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [wellbeingData, setWellbeingData] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState(7); // 7 or 14 days

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(false);
      try {
        const [ovRes, wkRes, wbRes, sbRes] = await Promise.all([
          api.get('/analytics/overview'),
          api.get(`/analytics/weekly?days=${timeframe}`),
          api.get(`/analytics/wellbeing?days=${timeframe}`),
          api.get('/subjects'),
        ]);
        setOverview(ovRes.data);
        setWeeklyData(wkRes.data);
        setWellbeingData(wbRes.data);
        setSubjects(sbRes.data);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [timeframe]);

  const subjectChartData = subjects.map((s) => ({
    name: s.name,
    value: s.task_count || 1,
    color: s.color || '#8B5CF6',
  }));

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-950 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-purple-700" />
            <span>Academic & Wellbeing Analytics</span>
          </h1>
          <p className="text-xs text-slate-500">
            Real metrics calculated live from your SQLite study sessions, task completions, and wellbeing logs.
          </p>
        </div>

        <div className="flex bg-white rounded-xl p-1 border border-slate-200 shadow-sm text-xs font-semibold self-start sm:self-auto">
          <button
            onClick={() => setTimeframe(7)}
            className={`px-3 py-1.5 rounded-lg transition ${
              timeframe === 7 ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:text-navy-950'
            }`}
          >
            Past 7 Days
          </button>
          <button
            onClick={() => setTimeframe(14)}
            className={`px-3 py-1.5 rounded-lg transition ${
              timeframe === 14 ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:text-navy-950'
            }`}
          >
            Past 14 Days
          </button>
        </div>
      </div>

      {/* 4 Stat Overview Cards */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-card space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">Completion Rate</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-black text-navy-950">{overview.completion_rate_percentage}%</p>
            <p className="text-[11px] text-slate-500">
              {overview.completed_tasks} completed • {overview.pending_tasks} pending
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-card space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">Weekly Study Time</span>
              <Clock className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl font-black text-purple-700">{overview.weekly_study_minutes} mins</p>
            <p className="text-[11px] text-slate-500">
              ~{(overview.weekly_study_minutes / 60).toFixed(1)} focused hours
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-card space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">Consistency</span>
              <Flame className="w-4 h-4 text-rose-500" />
            </div>
            <p className="text-2xl font-black text-rose-600">{overview.study_consistency_percentage}%</p>
            <p className="text-[11px] text-slate-500">
              {overview.current_streak} active consecutive days
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-card space-y-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">Experience & Level</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-black text-amber-600">Lvl {overview.current_level}</p>
            <p className="text-[11px] text-slate-500">
              {overview.total_xp} XP Total
            </p>
          </div>
        </div>
      )}

      {/* Main Graphs: Study Time by Day & Wellbeing Correlations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Study Time BarChart */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-navy-950">
                Daily Study & Break Time
              </h3>
              <p className="text-xs text-slate-400">Focus Minutes vs Rest Break Minutes</p>
            </div>
            <Clock className="w-5 h-5 text-purple-600" />
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="focus_minutes" name="Focus Study (mins)" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                <Bar dataKey="break_minutes" name="Breaks (mins)" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Wellbeing Trend AreaChart */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-extrabold text-navy-950">
                Wellbeing Factor Trends
              </h3>
              <p className="text-xs text-slate-400">Sleep, Stress & Energy Trajectory</p>
            </div>
            <HeartPulse className="w-5 h-5 text-rose-500" />
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={wellbeingData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="anSleepGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="anEnergyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 10]} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="sleep_hours" name="Sleep (hrs)" stroke="#8B5CF6" fill="url(#anSleepGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="energy_level" name="Energy (1-10)" stroke="#10B981" fill="url(#anEnergyGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="stress_level" name="Stress (1-10)" stroke="#F43F5E" fill="transparent" strokeWidth={2} strokeDasharray="4 4" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Subject Distribution */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
        <h3 className="text-base font-extrabold text-navy-950">
          Enrolled Subjects Workload Breakdown
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={subjectChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {subjectChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            {subjects.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-xs font-semibold p-2.5 rounded-xl bg-slate-50">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-navy-950">{s.name}</span>
                </div>
                <span className="text-slate-500">{s.task_count || 0} Assignments / Tasks</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
