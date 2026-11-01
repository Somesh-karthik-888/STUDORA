import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Play, Pause, RotateCcw, CheckCircle2, Coffee, 
  Sparkles, Star, TreePine, AlertCircle, ArrowRight, MessageSquare 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export const FocusTimerPage = () => {
  const [searchParams] = useSearchParams();
  const initialTaskId = searchParams.get('taskId');

  const { refreshGameProfile, refreshSchedule, showNotification } = useApp();

  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState(initialTaskId || '');
  const [mode, setMode] = useState('focus'); // 'focus' | 'short_break' | 'long_break'
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  // Post-session Adaptive Feedback Modal State
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [completedSessionId, setCompletedSessionId] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({
    completion_status: 'partial',
    difficulty_experienced: 6,
    focus_rating: 4,
    current_mood: 'focused',
    comments: '',
    progress_increment: 25,
  });

  const timerRef = useRef(null);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const res = await api.get('/tasks?status=pending');
        const inProgRes = await api.get('/tasks?status=in_progress');
        const allPending = [...inProgRes.data, ...res.data];
        setTasks(allPending);
        if (!selectedTaskId && allPending.length > 0) {
          setSelectedTaskId(allPending[0].id.toString());
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchTasks();
  }, []);

  // Timer Tick Effect
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleSessionCompleted();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning, mode]);

  const switchMode = (newMode, minutes) => {
    setIsRunning(false);
    setMode(newMode);
    setDurationMinutes(minutes);
    setTimeLeft(minutes * 60);
  };

  const handleStartPause = () => {
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(durationMinutes * 60);
  };

  const handleSessionCompleted = async () => {
    setIsRunning(false);
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
    });

    try {
      // 1. Log Session to Backend
      const res = await api.post('/sessions', {
        task_id: selectedTaskId ? parseInt(selectedTaskId) : null,
        duration_minutes: durationMinutes,
        session_type: mode,
      });

      setCompletedSessionId(res.data.id);
      await refreshGameProfile();

      if (mode === 'focus') {
        // Open Adaptive Feedback Loop Modal for focus sessions
        setIsFeedbackOpen(true);
      } else {
        showNotification('Wellbeing Break Completed! +15 XP earned. Cognitive batteries recharged.', 'success');
        switchMode('focus', 25);
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to record study session', 'error');
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/sessions/${completedSessionId || 0}/feedback`, {
        task_id: parseInt(selectedTaskId),
        session_id: completedSessionId,
        completion_status: feedbackForm.completion_status,
        difficulty_experienced: parseInt(feedbackForm.difficulty_experienced),
        focus_rating: parseInt(feedbackForm.focus_rating),
        current_mood: feedbackForm.current_mood,
        comments: feedbackForm.comments,
        progress_increment: parseInt(feedbackForm.progress_increment),
      });

      setIsFeedbackOpen(false);
      await refreshSchedule();
      await refreshGameProfile();

      showNotification(
        res.data.adaptation_summary || 'Task progress updated and schedule dynamically adapted!',
        'success'
      );

      // Reset timer to short break
      switchMode('short_break', 5);
    } catch (err) {
      console.error(err);
      showNotification('Error saving feedback', 'error');
    }
  };

  // Format MM:SS
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const selectedTask = tasks.find((t) => t.id.toString() === selectedTaskId);
  const totalSeconds = durationMinutes * 60;
  const progressPct = ((totalSeconds - timeLeft) / totalSeconds) * 100;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-navy-950 tracking-tight">Focus Timer & Forest</h1>
        <p className="text-xs text-slate-500">
          Targeted study intervals, automatic tree planting, and post-session adaptive schedule recalibration.
        </p>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Timer Card */}
        <div className="p-8 rounded-3xl bg-white border border-slate-200/90 shadow-card text-center space-y-6">
          {/* Mode Tabs */}
          <div className="flex justify-center gap-2 p-1.5 bg-slate-100 rounded-2xl w-fit mx-auto text-xs font-bold">
            <button
              onClick={() => switchMode('focus', 25)}
              className={`px-4 py-2 rounded-xl transition ${
                mode === 'focus' ? 'bg-purple-700 text-white shadow-md' : 'text-slate-600 hover:text-navy-950'
              }`}
            >
              Focus Session (25m)
            </button>
            <button
              onClick={() => switchMode('short_break', 5)}
              className={`px-4 py-2 rounded-xl transition ${
                mode === 'short_break' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-600 hover:text-navy-950'
              }`}
            >
              Short Break (5m)
            </button>
            <button
              onClick={() => switchMode('long_break', 15)}
              className={`px-4 py-2 rounded-xl transition ${
                mode === 'long_break' ? 'bg-teal-600 text-white shadow-md' : 'text-slate-600 hover:text-navy-950'
              }`}
            >
              Long Break (15m)
            </button>
          </div>

          {/* Task Selector */}
          <div className="max-w-md mx-auto text-left">
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Select Current Academic Task
            </label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 outline-none bg-white focus:ring-2 focus:ring-purple-600"
            >
              <option value="">-- General / Deep Study Session --</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.progress}% done • Due {t.due_date})
                </option>
              ))}
            </select>
          </div>

          {/* Big Circular/Progress Timer Display */}
          <div className="relative w-64 h-64 mx-auto flex flex-col items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="128"
                cy="128"
                r="110"
                stroke="#F1F5F9"
                strokeWidth="12"
                fill="transparent"
              />
              <circle
                cx="128"
                cy="128"
                r="110"
                stroke={mode === 'focus' ? '#7C3AED' : '#10B981'}
                strokeWidth="12"
                strokeDasharray={2 * Math.PI * 110}
                strokeDashoffset={2 * Math.PI * 110 * (1 - progressPct / 100)}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-1000 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center space-y-1">
              <span className="text-5xl font-black text-navy-950 tracking-tight font-mono">
                {timeFormatted}
              </span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {mode === 'focus' ? 'Deep Focus' : 'Recovery Break'}
              </span>

              {/* Tree Icon Animating */}
              {mode === 'focus' && (
                <div className="pt-1">
                  <TreePine
                    className={`w-6 h-6 text-mint-500 transition-transform ${
                      isRunning ? 'scale-125 animate-pulse' : 'scale-100'
                    }`}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4 pt-2">
            <button
              onClick={handleStartPause}
              className={`px-8 py-3.5 rounded-2xl text-white font-extrabold text-sm transition shadow-lg flex items-center gap-2 ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20'
                  : 'bg-purple-700 hover:bg-purple-800 shadow-purple-700/30'
              }`}
            >
              {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 text-mint-300" />}
              <span>{isRunning ? 'Pause' : 'Start Focus'}</span>
            </button>

            <button
              onClick={handleReset}
              className="p-3.5 rounded-2xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              onClick={handleSessionCompleted}
              className="px-4 py-3 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-300 font-bold text-xs hover:bg-emerald-100 transition flex items-center gap-1.5"
              title="Finish Early & Record Feedback"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Finish Early</span>
            </button>
          </div>
        </div>
      </div>

      {/* ADAPTIVE FEEDBACK LOOP MODAL */}
      {isFeedbackOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Sparkles className="w-5 h-5 text-purple-600" />
              <div>
                <h3 className="text-base font-extrabold text-navy-950">
                  Adaptive Study Session Feedback
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tell STUDORA how the session went so your schedule can adapt in real time!
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Task Completion Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'completed', label: '100% Complete' },
                    { id: 'partial', label: 'Partial Progress' },
                    { id: 'not_completed', label: 'Stuck / Reschedule' },
                  ].map((st) => (
                    <button
                      type="button"
                      key={st.id}
                      onClick={() => setFeedbackForm({ ...feedbackForm, completion_status: st.id })}
                      className={`p-2 rounded-xl text-xs font-bold border transition ${
                        feedbackForm.completion_status === st.id
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Progress Increment */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Progress Made This Session (+{feedbackForm.progress_increment}%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="10"
                  value={feedbackForm.progress_increment}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, progress_increment: parseInt(e.target.value) })}
                  className="w-full accent-purple-600"
                />
              </div>

              {/* Difficulty Experienced */}
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>Difficulty Experienced</span>
                  <span className="text-purple-700">{feedbackForm.difficulty_experienced}/10</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={feedbackForm.difficulty_experienced}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, difficulty_experienced: parseInt(e.target.value) })}
                  className="w-full accent-purple-600"
                />
                <span className="text-[10px] text-slate-400">
                  Higher difficulty prompts the AI scheduler to add extra breaks and balance tomorrow's load.
                </span>
              </div>

              {/* Focus Rating (1-5 stars) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Focus Rating (1 - 5 Stars)
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setFeedbackForm({ ...feedbackForm, focus_rating: star })}
                      className="p-1 text-amber-400 hover:scale-125 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= feedbackForm.focus_rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comments */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Session Notes (Optional)
                </label>
                <textarea
                  rows="2"
                  placeholder="e.g. Cleared 3NF decomposition, ready for multi-table queries."
                  value={feedbackForm.comments}
                  onChange={(e) => setFeedbackForm({ ...feedbackForm, comments: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20"
                >
                  Submit & Adapt Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
