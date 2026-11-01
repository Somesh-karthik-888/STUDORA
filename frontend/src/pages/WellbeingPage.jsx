import React, { useState, useEffect } from 'react';
import { 
  HeartPulse, Moon, Zap, AlertCircle, ShieldAlert, 
  Sparkles, Smile, Frown, Meh, Award, CheckCircle2, History 
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  Tooltip, CartesianGrid, Legend, LineChart, Line 
} from 'recharts';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export const WellbeingPage = () => {
  const { todayWellbeing, refreshWellbeing, refreshGameProfile, refreshSchedule, showNotification } = useApp();

  const [sleepHours, setSleepHours] = useState(7.0);
  const [stressLevel, setStressLevel] = useState(5);
  const [energyLevel, setEnergyLevel] = useState(6);
  const [mood, setMood] = useState('calm');
  const [notes, setNotes] = useState('');
  const [history, setHistory] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (todayWellbeing) {
      setSleepHours(todayWellbeing.sleep_hours || 7.0);
      setStressLevel(todayWellbeing.stress_level || 5);
      setEnergyLevel(todayWellbeing.energy_level || 6);
      setMood(todayWellbeing.mood || 'calm');
      setNotes(todayWellbeing.notes || '');
    }
  }, [todayWellbeing]);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/wellbeing/history?limit=10');
      setHistory(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await api.post('/wellbeing', {
        sleep_hours: parseFloat(sleepHours),
        stress_level: parseInt(stressLevel),
        energy_level: parseInt(energyLevel),
        mood,
        notes,
      });

      await refreshWellbeing();
      await refreshGameProfile();
      await refreshSchedule();
      await fetchHistory();

      showNotification(
        `Wellbeing recorded! State: ${res.data.wellbeing_state} (Factor: ${res.data.wellbeing_factor}). +25 XP earned!`,
        'success'
      );
    } catch (err) {
      console.error(err);
      showNotification('Failed to save wellbeing record', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const moods = [
    { id: 'calm', label: 'Calm', icon: Smile, color: 'hover:border-purple-400' },
    { id: 'motivated', label: 'Motivated', icon: Zap, color: 'hover:border-emerald-400' },
    { id: 'tired', label: 'Tired', icon: Moon, color: 'hover:border-amber-400' },
    { id: 'anxious', label: 'Anxious', icon: AlertCircle, color: 'hover:border-rose-400' },
  ];

  // Projected State calculation preview
  const sleepRatio = Math.min(1.0, sleepHours / 8.0);
  const stressInverted = Math.max(0.0, (10 - stressLevel) / 9.0);
  const energyRatio = Math.max(0.1, energyLevel / 10.0);
  const projectedScore = (sleepRatio * 35.0) + (stressInverted * 35.0) + (energyRatio * 30.0);

  let projectedState = 'BALANCED';
  let projectedFactor = 0.80;
  if (projectedScore >= 75.0) {
    projectedState = 'ENERGISED';
    projectedFactor = 0.95;
  } else if (projectedScore < 45.0) {
    projectedState = 'STRAINED';
    projectedFactor = 0.60;
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-navy-950 tracking-tight">Wellbeing Monitor</h1>
        <p className="text-xs text-slate-500">
          Daily check-in for sleep, stress, and energy to adaptively calibrate study capacity
        </p>
      </div>

      {/* Non-Medical Disclaimer Banner */}
      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-900 text-xs flex items-start gap-3 shadow-sm">
        <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5 leading-relaxed">
          <span className="font-extrabold">Academic Wellbeing Disclaimer:</span>
          <p className="text-[11px] text-amber-800">
            STUDORA wellbeing algorithms evaluate self-reported workload indicators strictly to pace study blocks and prevent academic exhaustion. They are not intended as medical or psychological diagnostic criteria.
          </p>
        </div>
      </div>

      {/* Check-In Form & Projected State Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Left 2 Cols */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-extrabold text-navy-950 flex items-center gap-2">
              <HeartPulse className="w-5 h-5 text-rose-500" />
              <span>Today’s Wellbeing Check-In</span>
            </h2>
            <span className="text-[11px] font-bold text-mint-600 bg-mint-50 px-2.5 py-0.5 rounded-full border border-mint-200">
              +25 XP Reward
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Sleep Hours */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Moon className="w-4 h-4 text-purple-600" />
                  <span>Sleep Duration: <span className="text-purple-700 text-sm font-extrabold">{sleepHours} hrs</span></span>
                </label>
                <span className="text-[11px] text-slate-400">Target: 7–8 hours</span>
              </div>
              <input
                type="range"
                min="3.0"
                max="12.0"
                step="0.5"
                value={sleepHours}
                onChange={(e) => setSleepHours(parseFloat(e.target.value))}
                className="w-full accent-purple-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>3 hrs</span>
                <span>6 hrs</span>
                <span>8 hrs</span>
                <span>12 hrs</span>
              </div>
            </div>

            {/* Stress Level */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500" />
                  <span>Perceived Stress Level: <span className="text-rose-600 text-sm font-extrabold">{stressLevel}/10</span></span>
                </label>
                <span className="text-[11px] font-semibold text-slate-500">
                  {stressLevel <= 3 ? 'Low • Relaxed' : stressLevel <= 6 ? 'Moderate • Manageable' : 'High • Elevated Strain'}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={stressLevel}
                onChange={(e) => setStressLevel(parseInt(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>1 (Calm)</span>
                <span>5 (Normal)</span>
                <span>10 (Severe)</span>
              </div>
            </div>

            {/* Energy Level */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-500" />
                  <span>Energy & Vitality: <span className="text-amber-600 text-sm font-extrabold">{energyLevel}/10</span></span>
                </label>
                <span className="text-[11px] font-semibold text-slate-500">
                  {energyLevel <= 3 ? 'Drained' : energyLevel <= 7 ? 'Sufficient' : 'Peak Energy'}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={energyLevel}
                onChange={(e) => setEnergyLevel(parseInt(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>1 (Exhausted)</span>
                <span>5 (Steady)</span>
                <span>10 (Electrified)</span>
              </div>
            </div>

            {/* Mood selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Current Mood / Mindset
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {moods.map((m) => {
                  const Icon = m.icon;
                  const isSelected = mood === m.id;
                  return (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => setMood(m.id)}
                      className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                        isSelected
                          ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20'
                          : `bg-slate-50 border-slate-200 text-slate-700 ${m.color}`
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Reflection Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reflections & Context (Optional)
              </label>
              <textarea
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Late night debugging DBMS queries, need lighter afternoon schedule..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20 flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Calibrating...' : 'Save & Calibrate Schedule'}
            </button>
          </form>
        </div>

        {/* Projected State Card Right Col */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
            <h3 className="text-sm font-extrabold text-navy-950 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>Projected AI State</span>
            </h3>

            <div
              className={`p-5 rounded-2xl border text-center space-y-2 ${
                projectedState === 'ENERGISED'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : projectedState === 'STRAINED'
                  ? 'bg-rose-50 border-rose-200 text-rose-950'
                  : 'bg-purple-50 border-purple-200 text-purple-950'
              }`}
            >
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 shadow-sm inline-block">
                State: {projectedState}
              </span>
              <p className="text-3xl font-black">
                {Math.round(projectedFactor * 100)}%
              </p>
              <p className="text-xs font-bold">Daily Study Capacity Factor</p>
              <p className="text-[11px] text-slate-600 leading-relaxed pt-1">
                {projectedState === 'ENERGISED'
                  ? 'High stamina detected. Deep-work 45m sessions with short 10m breaks.'
                  : projectedState === 'STRAINED'
                  ? 'Strained conditions. Capacity reduced to 60% with gentle 25m focus blocks and 15m rest breaks.'
                  : 'Balanced pacing. 80% study capacity with standard 35m focus sessions.'}
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
              <div className="flex justify-between font-semibold">
                <span>Calculated Factor:</span>
                <span className="font-extrabold text-navy-950">{projectedFactor.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Session Block Size:</span>
                <span className="font-extrabold text-navy-950">
                  {projectedState === 'ENERGISED' ? '45 mins' : projectedState === 'STRAINED' ? '25 mins' : '35 mins'}
                </span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Restorative Break:</span>
                <span className="font-extrabold text-navy-950">
                  {projectedState === 'STRAINED' ? '15 mins' : '10 mins'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Wellbeing Trends Graph */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-purple-600" />
            <h3 className="text-base font-extrabold text-navy-950">
              Wellbeing History & Pacing Trends
            </h3>
          </div>
          <span className="text-xs text-slate-400">Sleep (hrs), Stress (1-10) & Energy (1-10)</span>
        </div>

        {history.length > 0 ? (
          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="stressGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 10]} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="sleep_hours" name="Sleep (Hours)" stroke="#8B5CF6" fill="url(#sleepGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="stress_level" name="Stress (1-10)" stroke="#F43F5E" fill="url(#stressGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="energy_level" name="Energy (1-10)" stroke="#10B981" fill="url(#energyGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-xs text-slate-400 text-center py-10">No historical records logged yet.</p>
        )}
      </div>
    </div>
  );
};
