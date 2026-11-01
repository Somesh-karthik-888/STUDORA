import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Sparkles, Calendar, HeartPulse, Swords, ArrowRight, 
  BrainCircuit, ShieldCheck, CheckCircle2, Flame, Award, Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage = () => {
  const { loginAsDemo, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleDemoClick = async () => {
    try {
      await loginAsDemo();
      navigate('/dashboard');
    } catch (err) {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-lavender-50 text-slate-800 flex flex-col font-sans">
      {/* Top Header */}
      <header className="px-6 lg:px-16 py-5 flex items-center justify-between border-b border-purple-100/80 bg-white/70 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-md shadow-purple-600/20">
            S
          </div>
          <div>
            <span className="font-extrabold text-navy-950 text-xl tracking-tight">STUDORA</span>
            <span className="hidden sm:inline-block ml-2 px-2 py-0.5 rounded text-[10px] font-bold bg-mint-500/10 text-mint-600 border border-mint-500/20">
              AI Academic & Wellbeing
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="px-5 py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20 flex items-center gap-1.5"
            >
              Go to Dashboard <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <button
                onClick={handleDemoClick}
                className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-xs hover:bg-emerald-100 transition shadow-sm"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-600" />
                Demo Account (Rahul)
              </button>
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-slate-700 font-bold text-xs hover:bg-slate-100 transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-navy-900 text-white font-bold text-xs hover:bg-navy-800 transition shadow-md shadow-navy-900/10"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="px-6 lg:px-16 pt-16 pb-20 max-w-6xl mx-auto text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-100 text-purple-800 font-bold text-xs border border-purple-200 shadow-sm animate-pulse">
          <Sparkles className="w-4 h-4 text-purple-600" />
          <span>AI-Powered Academic Planning That Respects Your Wellbeing</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-navy-950 tracking-tight leading-tight">
          Master Your Semester <br />
          <span className="bg-gradient-to-r from-purple-700 via-indigo-600 to-mint-500 bg-clip-text text-transparent">
            Without Burning Out.
          </span>
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
          STUDORA continuously generates adaptive daily and weekly study schedules calculated from your actual academic workload, exam deadlines, and self-reported sleep, stress, and energy.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <button
            onClick={handleDemoClick}
            className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-600 text-white font-bold text-sm hover:from-purple-800 hover:to-indigo-700 transition shadow-xl shadow-purple-600/30 flex items-center gap-2 transform hover:-translate-y-0.5"
          >
            <Sparkles className="w-4 h-4 text-mint-300" />
            Launch Rahul Demo Workspace
            <ArrowRight className="w-4 h-4" />
          </button>
          <Link
            to="/register"
            className="px-6 py-3.5 rounded-2xl bg-white text-navy-950 font-bold text-sm border border-slate-200 hover:bg-slate-50 transition shadow-card"
          >
            Create Free Account
          </Link>
        </div>

        {/* Demo Credentials Box */}
        <div className="p-4 max-w-lg mx-auto rounded-2xl bg-white border border-slate-200 shadow-card text-left space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-navy-950 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Documented Demo Credentials:
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-700">
              One-Click Ready
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-mono">
            <div><span className="text-slate-400">Email:</span> rahul@studora.edu</div>
            <div><span className="text-slate-400">Password:</span> Rahul123!</div>
          </div>
          <p className="text-[11px] text-slate-500">
            Pre-loaded with 5 core CSE subjects, assignments, upcoming DBMS Final Boss exam, and strained demonstration scenario.
          </p>
        </div>
      </section>

      {/* 4 Pillars Section */}
      <section className="px-6 lg:px-16 py-16 bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-950">
              The Four Pillars of STUDORA
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
              STUDENT PROFILE → ACADEMIC ANALYSIS → WELLBEING ANALYSIS → AI SCHEDULE → GAMIFIED STUDY → FEEDBACK → ADAPTIVE RE-SCHEDULING
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Pillar 1 */}
            <div className="p-6 rounded-3xl bg-lavender-50/60 border border-purple-100 shadow-sm space-y-3 hover:shadow-card transition">
              <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/20">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-navy-950 text-base">Academic Planning</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Complete CRUD management of subjects, assignments, and exam deadlines with difficulty (1–10), urgency, and grade weightings.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="p-6 rounded-3xl bg-emerald-50/50 border border-emerald-100 shadow-sm space-y-3 hover:shadow-card transition">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-navy-950 text-base">AI Scheduling & KNN</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mathematically normalized Priority Engine (αU + βD + γG + δPG) + Scikit-learn KNN model recommending optimal session intervals and restorative breaks.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="p-6 rounded-3xl bg-rose-50/50 border border-rose-100 shadow-sm space-y-3 hover:shadow-card transition">
              <div className="w-12 h-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-600/20">
                <HeartPulse className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-navy-950 text-base">Wellbeing Monitoring</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Daily check-ins for sleep, stress, and energy. Automatically adjusts daily capacity: Energised (95%), Balanced (80%), Strained (60%).
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="p-6 rounded-3xl bg-amber-50/50 border border-amber-100 shadow-sm space-y-3 hover:shadow-card transition">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
                <Swords className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-navy-950 text-base">StudyQuest</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                XP progression, Level unlocks, Daily Quests, Streaks, Focus Forest tree planting, and Boss Battles converting tough exams into gamified missions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 text-center text-xs text-slate-500 border-t border-slate-200">
        <p>© 2026 STUDORA — Smart Academic Planner with Wellbeing. College Project Production Release.</p>
      </footer>
    </div>
  );
};
