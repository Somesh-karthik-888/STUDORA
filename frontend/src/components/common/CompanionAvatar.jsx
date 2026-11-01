import React from 'react';
import { Sparkles, Heart, Zap, Coffee, Shield } from 'lucide-react';

export const CompanionAvatar = ({ state = 'BALANCED', size = 'normal', showQuote = true }) => {
  const avatarConfig = {
    ENERGISED: {
      name: 'Aura',
      mood: 'Energised & Unstoppable',
      auraColor: 'from-mint-400 via-emerald-500 to-amber-300',
      faceColor: 'bg-gradient-to-tr from-emerald-400 to-teal-500',
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: Zap,
      eyeStyle: 'h-3.5 w-3.5 bg-navy-950 rounded-full',
      mouthStyle: 'w-6 h-3 border-b-4 border-navy-950 rounded-full',
      quote: '“Peak energy detected! Prime time to conquer high-difficulty DBMS & ML assignments!”',
      statusText: 'Focus Capacity: 95% • Pacing: Deep Work Blocks (45m)',
    },
    STRAINED: {
      name: 'Aura',
      mood: 'Gentle Recovery Pacing',
      auraColor: 'from-amber-400 via-rose-400 to-purple-400',
      faceColor: 'bg-gradient-to-tr from-rose-400 to-amber-400',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: Heart,
      eyeStyle: 'h-2 w-3.5 bg-navy-950 rounded-full',
      mouthStyle: 'w-4 h-1 bg-navy-950 rounded-full',
      quote: '“I noticed high stress and low sleep. I’ve trimmed your daily capacity to 60% and added restorative breaks. Health comes first.”',
      statusText: 'Focus Capacity: 60% • Pacing: Gentle Pomodoros (25m) + Rest',
    },
    BALANCED: {
      name: 'Aura',
      mood: 'Balanced & Steady',
      auraColor: 'from-purple-500 via-indigo-500 to-mint-400',
      faceColor: 'bg-gradient-to-tr from-purple-500 to-indigo-600',
      badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
      icon: Shield,
      eyeStyle: 'h-3 w-3 bg-white rounded-full',
      mouthStyle: 'w-5 h-2.5 border-b-2 border-white rounded-full',
      quote: '“Steady rhythm and clear focus. Consistent daily progress is the secret to academic excellence.”',
      statusText: 'Focus Capacity: 80% • Pacing: Structured Blocks (35m)',
    },
  };

  const current = avatarConfig[state] || avatarConfig.BALANCED;
  const StateIcon = current.icon;

  if (size === 'mini') {
    return (
      <div className="relative group cursor-pointer">
        <div className={`w-8 h-8 rounded-full bg-gradient-to-tr ${current.faceColor} flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-110`}>
          <StateIcon className="w-4 h-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-card flex flex-col md:flex-row items-center gap-5 relative overflow-hidden">
      {/* Decorative background glow */}
      <div className={`absolute -right-12 -top-12 w-48 h-48 rounded-full bg-gradient-to-br ${current.auraColor} opacity-15 blur-2xl pointer-events-none`} />

      {/* Avatar Graphic */}
      <div className="relative flex-shrink-0">
        <div className={`w-24 h-24 rounded-3xl bg-gradient-to-tr ${current.auraColor} p-1 shadow-lg shadow-purple-500/15 animate-pulse`}>
          <div className={`w-full h-full rounded-2xl ${current.faceColor} flex flex-col items-center justify-center relative overflow-hidden shadow-inner`}>
            {/* Cute animated face */}
            <div className="flex gap-4 mb-2">
              <div className={`${current.eyeStyle} shadow-sm animate-bounce duration-1000`} />
              <div className={`${current.eyeStyle} shadow-sm animate-bounce duration-1000 delay-150`} />
            </div>
            <div className={current.mouthStyle} />
            <div className="absolute bottom-1 right-2 opacity-50">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
        </div>
        <div className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-white shadow-md border border-slate-100">
          <StateIcon className="w-4 h-4 text-purple-600" />
        </div>
      </div>

      {/* Description & Speech Quote */}
      <div className="flex-1 text-center md:text-left space-y-2">
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
          <h3 className="font-extrabold text-navy-950 text-base tracking-tight">
            Aura <span className="text-xs text-slate-400 font-normal">• Academic Companion</span>
          </h3>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${current.badgeBg}`}>
            {current.mood}
          </span>
        </div>

        {showQuote && (
          <p className="text-xs text-slate-600 italic font-medium bg-lavender-50/70 p-3 rounded-xl border border-purple-100/60 leading-relaxed">
            {current.quote}
          </p>
        )}

        <p className="text-[11px] font-semibold text-slate-500">
          {current.statusText}
        </p>
      </div>
    </div>
  );
};
