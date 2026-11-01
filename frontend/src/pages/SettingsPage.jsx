import React, { useState } from 'react';
import { 
  Settings, RefreshCw, Database, ShieldCheck, 
  Sparkles, Heart, AlertTriangle, Zap, CheckCircle2 
} from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export const SettingsPage = () => {
  const { refreshWellbeing, refreshGameProfile, refreshSchedule, showNotification } = useApp();
  const [resetting, setResetting] = useState(false);
  const [scenarioLoading, setScenarioLoading] = useState(false);

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all demo student data for Rahul (subjects, assignments, exams & wellbeing)?')) {
      return;
    }
    setResetting(true);
    try {
      const res = await api.post('/demo/reset');
      await refreshWellbeing();
      await refreshGameProfile();
      await refreshSchedule();
      showNotification(res.data.message || 'Demo data successfully reset!', 'success');
    } catch (err) {
      console.error(err);
      showNotification('Failed to reset demo data', 'error');
    } finally {
      setResetting(false);
    }
  };

  const handleApplyScenario = async (type) => {
    setScenarioLoading(true);
    try {
      const res = await api.post(`/demo/scenario/${type}`);
      await refreshWellbeing();
      await refreshGameProfile();
      await refreshSchedule();
      showNotification(res.data.message || `Switched to ${type.toUpperCase()} scenario!`, 'success');
    } catch (err) {
      console.error(err);
      showNotification('Failed to apply scenario', 'error');
    } finally {
      setScenarioLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-navy-950 tracking-tight">System Settings & Demo Sandbox</h1>
        <p className="text-xs text-slate-500">
          Manage application state, test AI wellbeing scenarios, and safely reset demonstration data.
        </p>
      </div>

      {/* Demo Scenario Testbed */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Sparkles className="w-5 h-5 text-purple-700" />
          <h2 className="text-base font-extrabold text-navy-950">
            Demonstration Scenario Selector
          </h2>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Instantly simulate specific student states to demonstrate how STUDORA’s AI Scheduling Engine and KNN Recommender adapt study capacity, break allocations, and task priorities.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Strained */}
          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-200/80 text-rose-800 uppercase">
                Strained State
              </span>
              <h3 className="font-extrabold text-xs text-rose-950">Demonstration Strained</h3>
              <p className="text-[11px] text-slate-600">
                Sleep: 5.0h • Stress: 8/10 • Energy: 3/10. Study capacity reduced to 60%. Prioritizes imminent deadlines and inserts gentle rest breaks.
              </p>
            </div>
            <button
              onClick={() => handleApplyScenario('strained')}
              disabled={scenarioLoading}
              className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow-sm"
            >
              Apply Strained
            </button>
          </div>

          {/* Energised */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-800 uppercase">
                Energised State
              </span>
              <h3 className="font-extrabold text-xs text-emerald-950">High Vitality Sprint</h3>
              <p className="text-[11px] text-slate-600">
                Sleep: 8.5h • Stress: 2/10 • Energy: 9/10. Boosts capacity to 95%. Schedules extended 45m deep-work blocks.
              </p>
            </div>
            <button
              onClick={() => handleApplyScenario('energised')}
              disabled={scenarioLoading}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm"
            >
              Apply Energised
            </button>
          </div>

          {/* Balanced */}
          <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-200/80 text-purple-800 uppercase">
                Balanced State
              </span>
              <h3 className="font-extrabold text-xs text-purple-950">Standard Pacing</h3>
              <p className="text-[11px] text-slate-600">
                Sleep: 7.2h • Stress: 4/10 • Energy: 7/10. Steady 80% capacity with balanced intervals.
              </p>
            </div>
            <button
              onClick={() => handleApplyScenario('balanced')}
              disabled={scenarioLoading}
              className="w-full py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs transition shadow-sm"
            >
              Apply Balanced
            </button>
          </div>
        </div>
      </div>

      {/* Demo Data Reset Box */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-purple-700" />
            <h2 className="text-base font-extrabold text-navy-950">
              Safe Demonstration Data Reset
            </h2>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
            One-Click Restoration
          </span>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Need a fresh start during the presentation? This wipes custom temporary logs and restores Rahul’s complete profile, 5 core subjects (ML, DBMS, CN, Java, OS), sample assignments, upcoming DBMS Final Boss exam, and the demonstration scenario.
        </p>

        <button
          onClick={handleResetDemo}
          disabled={resetting}
          className="px-5 py-2.5 rounded-xl bg-navy-950 text-white font-bold text-xs hover:bg-navy-900 transition flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 text-mint-400 ${resetting ? 'animate-spin' : ''}`} />
          <span>{resetting ? 'Restoring Demo Records...' : 'Restore Official Demo Data'}</span>
        </button>
      </div>

      {/* AI Formula & Weights Reference */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-3">
        <h3 className="text-sm font-extrabold text-navy-950">
          Scheduling Formula Weights Configuration
        </h3>
        <p className="text-xs text-slate-600 font-mono bg-slate-50 p-3 rounded-xl border border-slate-200">
          Priority = αU + βD + γG + δPG &nbsp;|&nbsp; α=0.35, β=0.20, γ=0.25, δ=0.20 &nbsp;|&nbsp; Daily Study Capacity = Free Hours × Wellbeing Factor
        </p>
      </div>
    </div>
  );
};
