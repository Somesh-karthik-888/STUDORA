import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, Calendar, Clock, RefreshCw, Play, 
  Coffee, Shield, AlertTriangle, CheckCircle2, 
  BrainCircuit, Info, ArrowRight, Zap
} from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export const SchedulePage = () => {
  const { activeSchedule, refreshSchedule, showNotification } = useApp();

  const [schedule, setSchedule] = useState(null);
  const [knnData, setKnnData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [targetDate, setTargetDate] = useState(new Date().toISOString().split('T')[0]);
  const [overrideHours, setOverrideHours] = useState('');

  const fetchScheduleAndKNN = async () => {
    setLoading(true);
    try {
      const [schedRes, knnRes] = await Promise.all([
        api.get(`/ai/active-schedule?target_date=${targetDate}`),
        api.get('/ai/recommendations'),
      ]);
      setSchedule(schedRes.data);
      setKnnData(knnRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScheduleAndKNN();
  }, [targetDate]);

  const handleGenerate = async (forceRegenerate = false) => {
    setLoading(true);
    try {
      const payload = {
        target_date: targetDate,
        override_available_hours: overrideHours ? parseFloat(overrideHours) : null,
        force_regenerate: forceRegenerate,
      };
      const res = await api.post('/ai/generate-schedule', payload);
      setSchedule(res.data);
      await refreshSchedule();
      showNotification(
        forceRegenerate
          ? 'Schedule dynamically regenerated with updated parameters!'
          : 'AI Smart Schedule created successfully!',
        'success'
      );
    } catch (err) {
      console.error(err);
      showNotification('Failed to generate schedule', 'error');
    } finally {
      setLoading(false);
    }
  };

  const currentWbState = schedule?.wellbeing_state || 'BALANCED';

  return (
    <div className="space-y-6">
      {/* Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-navy-950 tracking-tight">AI Schedule Generator</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
              Adaptive Engine
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Generates conflict-free, priority-weighted focus blocks calibrated against your self-reported wellbeing.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleGenerate(true)}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20 flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Regenerate Schedule</span>
          </button>
        </div>
      </div>

      {/* Target Date & Override Controls Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Target Study Date
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Override Free Hours (Optional)
            </label>
            <input
              type="number"
              step="0.5"
              min="1"
              max="14"
              placeholder="e.g. 3.0"
              value={overrideHours}
              onChange={(e) => setOverrideHours(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 w-32 outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleGenerate(false)}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition"
          >
            Generate Smart Schedule
          </button>
        </div>
      </div>

      {/* Schedule Metrics Summary Bar */}
      {schedule && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Wellbeing State</span>
            <p className="text-base font-extrabold text-purple-900">{schedule.wellbeing_state}</p>
            <p className="text-[11px] text-slate-500 font-semibold">Factor: × {schedule.wellbeing_factor}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Focus Study Time</span>
            <p className="text-base font-extrabold text-navy-950">{schedule.total_study_minutes} mins</p>
            <p className="text-[11px] text-slate-500 font-semibold">~{(schedule.total_study_minutes / 60).toFixed(1)} planned hours</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Restorative Breaks</span>
            <p className="text-base font-extrabold text-emerald-600">{schedule.total_break_minutes} mins</p>
            <p className="text-[11px] text-slate-500 font-semibold">Cognitive recharge</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Schedule Status</span>
            <p className="text-base font-extrabold text-mint-600 capitalize">{schedule.status}</p>
            <p className="text-[11px] text-slate-500 font-semibold">Conflict-free</p>
          </div>
        </div>
      )}

      {/* AI Decision Rationale Card */}
      {schedule?.rationale && (
        <div className="p-5 rounded-3xl bg-lavender-100/70 border border-purple-200/90 text-navy-950 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-purple-900 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>AI Scheduling Rationale & Priority Context</span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed font-medium">
            {schedule.rationale}
          </p>
        </div>
      )}

      {/* KNN Machine Learning Recommender Card */}
      {knnData && (
        <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-mint-600" />
              <h3 className="text-sm font-extrabold text-navy-950">
                K-Nearest Neighbors (KNN) ML Recommender
              </h3>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              Demo Scikit-learn Model
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <span className="text-[11px] text-slate-400 font-bold">Recommended Focus Block</span>
              <p className="text-lg font-black text-purple-700">{knnData.recommended_focus_duration} mins</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <span className="text-[11px] text-slate-400 font-bold">Recommended Rest Break</span>
              <p className="text-lg font-black text-emerald-600">{knnData.recommended_break_duration} mins</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <span className="text-[11px] text-slate-400 font-bold">Recommended Interval Cycles</span>
              <p className="text-lg font-black text-amber-600">{knnData.focus_intervals_count} intervals</p>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed pt-1">
            <span className="font-bold text-navy-950">ML Insight: </span>
            {knnData.explanation}
          </p>
        </div>
      )}

      {/* Generated Schedule Timeline Blocks */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
        <h3 className="text-base font-extrabold text-navy-950">
          Generated Timeline & Study Blocks
        </h3>

        {schedule?.items && schedule.items.length > 0 ? (
          <div className="space-y-3">
            {schedule.items.map((item, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  item.is_break
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-white border-slate-200/90 text-navy-950 hover:border-purple-300'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold text-center w-24 flex-shrink-0 ${
                      item.is_break ? 'bg-emerald-200/70 text-emerald-800' : 'bg-purple-100 text-purple-800'
                    }`}
                  >
                    <span>{item.start_time} – {item.end_time}</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-extrabold">{item.title}</p>
                      {item.is_break ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-700">
                          Rest & Hydrate
                        </span>
                      ) : (
                        <>
                          {item.subject_name && (
                            <span 
                              className="px-2 py-0.5 rounded text-[10px] font-semibold text-white shadow-xs"
                              style={{ backgroundColor: item.subject_color || '#7C3AED' }}
                            >
                              {item.subject_name}
                            </span>
                          )}
                          {item.priority !== undefined && item.priority !== null && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              Priority: {typeof item.priority === 'number' ? item.priority.toFixed(2) : item.priority}
                            </span>
                          )}
                          {item.due_date && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Due: {item.due_date}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-medium">{item.reason}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {item.duration_minutes}m
                  </span>

                  {!item.is_break && (
                    <Link
                      to={`/timer?taskId=${item.task_id || ''}`}
                      className="px-3.5 py-1.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition flex items-center gap-1.5 shadow-sm"
                    >
                      <Play className="w-3.5 h-3.5 text-mint-400" />
                      <span>Start Focus</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 space-y-3">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs text-slate-500">No schedule items generated for this date yet.</p>
            <button
              onClick={() => handleGenerate(false)}
              className="px-4 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800"
            >
              Generate AI Schedule Now
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
