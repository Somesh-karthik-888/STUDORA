import React, { useState, useEffect } from 'react';
import { 
  Swords, Sparkles, Flame, Award, Shield, CheckCircle2, 
  Target, Zap, Trophy, TreePine, Heart, Wind, Play, RotateCcw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../services/api';
import { useApp } from '../context/AppContext';
import { CompanionAvatar } from '../components/common/CompanionAvatar';

export const StudyQuestPage = () => {
  const { gameProfile, refreshGameProfile, showNotification } = useApp();

  const [quests, setQuests] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);

  // Breathing Break Mini-Game State
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState('Inhale'); // Inhale, Hold, Exhale
  const [breathTimer, setBreathTimer] = useState(4);

  const fetchQuestData = async () => {
    try {
      const [questsRes, achRes] = await Promise.all([
        api.get('/game/quests'),
        api.get('/game/achievements'),
      ]);
      setQuests(questsRes.data);
      setAchievements(achRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestData();
  }, []);

  // Guided Breathing Animation Loop (4-7-8 technique)
  useEffect(() => {
    let interval = null;
    if (breathingActive) {
      interval = setInterval(() => {
        setBreathTimer((prev) => {
          if (prev > 1) return prev - 1;
          if (breathPhase === 'Inhale') {
            setBreathPhase('Hold');
            return 7;
          } else if (breathPhase === 'Hold') {
            setBreathPhase('Exhale');
            return 8;
          } else {
            setBreathPhase('Inhale');
            return 4;
          }
        });
      }, 1000);
    } else {
      setBreathPhase('Inhale');
      setBreathTimer(4);
    }
    return () => clearInterval(interval);
  }, [breathingActive, breathPhase]);

  const handleClaimQuest = async (questId, title, reward) => {
    try {
      const res = await api.post(`/game/quests/${questId}/complete`);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
      showNotification(`Quest Completed! Claimed +${reward} XP for "${title}"!`, 'success');
      await refreshGameProfile();
      await fetchQuestData();
    } catch (err) {
      showNotification(err.response?.data?.detail || 'Failed to claim reward', 'error');
    }
  };

  const bossMissions = [
    { title: 'BCNF & 3NF Normalization Proofs', completed: true },
    { title: 'Complex SQL Multi-Table Joins', completed: true },
    { title: 'ACID Transactions & Two-Phase Locking', completed: false },
    { title: 'Previous Year Midterm Question Practice', completed: false },
    { title: 'Full Mock Sprint Under Exam Timer', completed: false },
  ];

  const bossDefeatedPct = Math.round((2 / 5) * 100);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-950 tracking-tight flex items-center gap-2">
            <Swords className="w-6 h-6 text-purple-700" />
            <span>StudyQuest Gamification</span>
          </h1>
          <p className="text-xs text-slate-500">
            Earn XP for focused studying and healthy breaks. Complete daily quests and defeat exam bosses.
          </p>
        </div>

        {gameProfile && (
          <div className="flex items-center gap-2">
            <div className="px-3.5 py-1.5 rounded-2xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Level {gameProfile.current_level} Scholar</span>
            </div>
            <div className="px-3.5 py-1.5 rounded-2xl bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <Flame className="w-4 h-4 text-rose-500" />
              <span>{gameProfile.current_streak} Day Streak</span>
            </div>
          </div>
        )}
      </div>

      {/* Level Progression & Avatar Reaction Card */}
      {gameProfile && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase">Progression Level</span>
                <h3 className="text-xl font-extrabold text-navy-950">
                  Level {gameProfile.current_level} Master Scholar
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-purple-700">
                  {gameProfile.total_xp} Total XP
                </span>
                <p className="text-[11px] text-slate-400">Next Level: {gameProfile.next_level_xp} XP</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold text-slate-600">
                <span>Current Bracket Progress</span>
                <span>{gameProfile.level_progress_percentage}%</span>
              </div>
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200">
                <div
                  className="bg-gradient-to-r from-purple-600 via-indigo-600 to-mint-400 h-full rounded-full transition-all duration-700 shadow-sm"
                  style={{ width: `${gameProfile.level_progress_percentage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-center">
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Daily XP Today</p>
                <p className="text-sm font-extrabold text-navy-950">
                  {gameProfile.daily_xp_today} / {gameProfile.daily_xp_cap} XP
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Longest Streak</p>
                <p className="text-sm font-extrabold text-navy-950">
                  {gameProfile.longest_streak} Active Days
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Forest Trees</p>
                <p className="text-sm font-extrabold text-mint-600">
                  {gameProfile.trees_grown} Planted
                </p>
              </div>
            </div>
          </div>

          <div>
            <CompanionAvatar state={gameProfile.avatar_state} showQuote={true} />
          </div>
        </div>
      )}

      {/* Daily Quests Section */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-base font-extrabold text-navy-950 flex items-center gap-2">
              <Target className="w-5 h-5 text-purple-700" />
              <span>Today’s Daily Quests</span>
            </h3>
            <p className="text-xs text-slate-500">Reset at midnight • Encourage healthy steady pacing</p>
          </div>
          <span className="text-xs font-bold text-mint-600 bg-mint-50 px-2.5 py-1 rounded-full border border-mint-200">
            Active Challenges
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quests.map((q) => (
            <div
              key={q.id}
              className={`p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                q.is_completed
                  ? 'bg-slate-50/80 border-slate-200 opacity-80'
                  : q.can_claim
                  ? 'bg-amber-50/70 border-amber-300'
                  : 'bg-white border-slate-200 hover:border-purple-300'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-navy-950 truncate">{q.title}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                    +{q.xp_reward} XP
                  </span>
                </div>
                <p className="text-xs text-slate-500 line-clamp-1">{q.description}</p>
                <div className="flex items-center gap-2 text-[11px] text-slate-600 font-semibold pt-1">
                  <span>Progress: {q.current_count}/{q.target_count}</span>
                  <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-purple-600 h-full rounded-full"
                      style={{ width: `${Math.min(100, (q.current_count / q.target_count) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div>
                {q.is_completed ? (
                  <span className="px-3 py-1.5 rounded-xl bg-slate-200 text-slate-600 text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Claimed
                  </span>
                ) : q.can_claim ? (
                  <button
                    onClick={() => handleClaimQuest(q.id, q.title, q.xp_reward)}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition shadow-md shadow-amber-500/20 animate-bounce"
                  >
                    Claim XP!
                  </button>
                ) : (
                  <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold">
                    In Progress
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Boss Battles & Mini-Games Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Boss Battle Card */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-purple-950 via-navy-950 to-indigo-950 text-white shadow-card space-y-4 border border-purple-900/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-extrabold text-white">
                Exam Boss Battle: DBMS Final Boss
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-navy-950 uppercase tracking-wider">
              Boss HP: {100 - bossDefeatedPct}%
            </span>
          </div>

          <p className="text-xs text-purple-200 leading-relaxed">
            Convert heavy exam preparation into incremental missions. Completing each chapter chips away at the Boss HP!
          </p>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-purple-300 font-bold">
              <span>Boss Health Bar</span>
              <span>{bossDefeatedPct}% Cleared</span>
            </div>
            <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden border border-purple-800">
              <div
                className="bg-gradient-to-r from-rose-500 via-amber-400 to-mint-400 h-full rounded-full transition-all"
                style={{ width: `${bossDefeatedPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {bossMissions.map((m, idx) => (
              <div
                key={idx}
                className={`p-2.5 rounded-xl text-xs flex items-center justify-between border ${
                  m.completed
                    ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <span className="font-semibold">{m.title}</span>
                {m.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-mint-400" />
                ) : (
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Pending</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Mini-Games: Breathing Break & Focus Forest */}
        <div className="space-y-6">
          {/* Breathing Break Mini-Game */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wind className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-extrabold text-navy-950">
                  Breathing Break (4-7-8)
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-400">Stress Relief Mini-Game</span>
            </div>

            <p className="text-xs text-slate-500">
              A 2-minute restorative reset to lower heart rate and reduce stress before your next focus sprint.
            </p>

            <div className="flex flex-col items-center justify-center py-4 space-y-3">
              <div
                className={`w-28 h-28 rounded-full border-4 flex flex-col items-center justify-center transition-all duration-1000 ${
                  breathingActive
                    ? breathPhase === 'Inhale'
                      ? 'scale-125 border-teal-500 bg-teal-50 text-teal-900 shadow-glow-mint'
                      : breathPhase === 'Hold'
                      ? 'scale-110 border-purple-500 bg-purple-50 text-purple-900 shadow-glow-purple'
                      : 'scale-90 border-amber-500 bg-amber-50 text-amber-900'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <span className="text-xs font-extrabold uppercase tracking-wider">{breathPhase}</span>
                <span className="text-2xl font-black">{breathTimer}s</span>
              </div>

              <button
                onClick={() => setBreathingActive(!breathingActive)}
                className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  breathingActive
                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    : 'bg-teal-600 text-white hover:bg-teal-700 shadow-md shadow-teal-600/20'
                }`}
              >
                {breathingActive ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{breathingActive ? 'Pause Exercise' : 'Start Breathing Reset'}</span>
              </button>
            </div>
          </div>

          {/* Focus Forest Visualizer */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TreePine className="w-5 h-5 text-mint-600" />
                <h3 className="text-base font-extrabold text-navy-950">
                  Focus Forest
                </h3>
              </div>
              <span className="text-xs font-bold text-mint-700 bg-mint-50 px-2 py-0.5 rounded-full">
                {gameProfile?.trees_grown || 0} Trees Flourishing
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Each completed focus timer session plants a flourishing tree in your persistent academic forest!
            </p>

            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap gap-3 items-center min-h-[70px]">
              {Array.from({ length: Math.max(1, gameProfile?.trees_grown || 1) }).map((_, i) => (
                <div
                  key={i}
                  className="w-9 h-9 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-sm hover:scale-125 transition-transform"
                  title={`Tree #${i + 1} from completed focus session`}
                >
                  <TreePine className="w-5 h-5" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Badges / Achievements Showcase */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-navy-950 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span>Achievement Badges</span>
          </h3>
          <span className="text-xs text-slate-400">Milestone Unlocks</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-4 rounded-2xl border text-center space-y-2 transition ${
                ach.is_unlocked
                  ? 'bg-white border-purple-300 shadow-card'
                  : 'bg-slate-50/70 border-slate-200 opacity-60'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                  ach.is_unlocked
                    ? 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/30'
                    : 'bg-slate-200 text-slate-400'
                }`}
              >
                <Award className="w-6 h-6" />
              </div>

              <div>
                <h4 className="text-xs font-extrabold text-navy-950">{ach.name}</h4>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{ach.description}</p>
              </div>

              <div>
                {ach.is_unlocked ? (
                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Unlocked (+{ach.xp_reward} XP)
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold text-slate-400">
                    Locked
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
