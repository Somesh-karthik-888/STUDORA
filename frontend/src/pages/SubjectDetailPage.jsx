import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  BookOpen, ArrowLeft, Plus, Edit2, Trash2, CheckCircle2, Circle,
  Clock, Award, User, Layers, CalendarCheck, ChevronDown, ChevronUp,
  AlertCircle, Sparkles, Timer, Check, X, FileText
} from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export const SubjectDetailPage = () => {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const { showNotification } = useApp();

  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Expanded units state (default all expanded)
  const [expandedUnits, setExpandedUnits] = useState({});

  // Unit modal state
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [unitForm, setUnitForm] = useState({ unit_number: 1, title: '', description: '' });

  // Topic modal state
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [targetUnitId, setTargetUnitId] = useState(null);
  const [editingTopic, setEditingTopic] = useState(null);
  const [topicForm, setTopicForm] = useState({ title: '', estimated_hours: 1.5 });

  // Subject Edit modal state
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [subjectForm, setSubjectForm] = useState({
    name: '', code: '', color: '#8B5CF6', credit_hours: 3, instructor: ''
  });

  const colorPalette = [
    '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899',
    '#6366F1', '#14B8A6', '#F97316', '#84CC16', '#06B6D4'
  ];

  const fetchSubjectDetail = async () => {
    try {
      setError(null);
      const res = await api.get(`/subjects/${subjectId}`);
      setSubject(res.data);
      // Initialize all units as expanded
      const expanded = {};
      (res.data.syllabus_units || []).forEach((u) => {
        expanded[u.id] = true;
      });
      setExpandedUnits((prev) => ({ ...expanded, ...prev }));
    } catch (err) {
      console.error('Failed to load subject details', err);
      setError(err.response?.data?.detail || 'Failed to load subject details.');
      showNotification('Error loading subject', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (subjectId) {
      fetchSubjectDetail();
    }
  }, [subjectId]);

  const toggleUnitExpand = (unitId) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  // --- Unit Handlers ---
  const openAddUnitModal = () => {
    setEditingUnit(null);
    const nextNum = (subject?.syllabus_units?.length || 0) + 1;
    setUnitForm({ unit_number: nextNum, title: '', description: '' });
    setIsUnitModalOpen(true);
  };

  const openEditUnitModal = (unit) => {
    setEditingUnit(unit);
    setUnitForm({
      unit_number: unit.unit_number,
      title: unit.title,
      description: unit.description || '',
    });
    setIsUnitModalOpen(true);
  };

  const handleSaveUnit = async (e) => {
    e.preventDefault();
    try {
      if (editingUnit) {
        await api.put(`/subjects/${subjectId}/units/${editingUnit.id}`, unitForm);
        showNotification('Syllabus unit updated!', 'success');
      } else {
        await api.post(`/subjects/${subjectId}/units`, unitForm);
        showNotification('New syllabus unit added!', 'success');
      }
      setIsUnitModalOpen(false);
      fetchSubjectDetail();
    } catch (err) {
      console.error(err);
      showNotification(err.response?.data?.detail || 'Failed to save unit', 'error');
    }
  };

  const handleDeleteUnit = async (unitId, unitTitle) => {
    if (!window.confirm(`Delete unit "${unitTitle}" and all its topics?`)) return;
    try {
      await api.delete(`/subjects/${subjectId}/units/${unitId}`);
      showNotification('Syllabus unit deleted.', 'info');
      fetchSubjectDetail();
    } catch (err) {
      console.error(err);
      showNotification('Failed to delete unit', 'error');
    }
  };

  // --- Topic Handlers ---
  const openAddTopicModal = (unitId) => {
    setTargetUnitId(unitId);
    setEditingTopic(null);
    setTopicForm({ title: '', estimated_hours: 1.5 });
    setIsTopicModalOpen(true);
  };

  const openEditTopicModal = (unitId, topic) => {
    setTargetUnitId(unitId);
    setEditingTopic(topic);
    setTopicForm({
      title: topic.title,
      estimated_hours: topic.estimated_hours || 1.0,
    });
    setIsTopicModalOpen(true);
  };

  const handleSaveTopic = async (e) => {
    e.preventDefault();
    try {
      if (editingTopic) {
        await api.put(`/subjects/${subjectId}/units/${targetUnitId}/topics/${editingTopic.id}`, topicForm);
        showNotification('Topic updated!', 'success');
      } else {
        await api.post(`/subjects/${subjectId}/units/${targetUnitId}/topics`, topicForm);
        showNotification('New topic added!', 'success');
      }
      setIsTopicModalOpen(false);
      fetchSubjectDetail();
    } catch (err) {
      console.error(err);
      showNotification(err.response?.data?.detail || 'Failed to save topic', 'error');
    }
  };

  const handleToggleTopic = async (unitId, topicId, currentStatus) => {
    try {
      // Optimistic update
      setSubject((prev) => {
        if (!prev) return prev;
        const newUnits = prev.syllabus_units.map((u) => {
          if (u.id !== unitId) return u;
          const newTopics = u.topics.map((t) =>
            t.id === topicId ? { ...t, is_completed: !currentStatus } : t
          );
          const compCount = newTopics.filter((t) => t.is_completed).length;
          return {
            ...u,
            topics: newTopics,
            completed_topics: compCount,
            progress_percentage: newTopics.length > 0 ? Math.round((compCount / newTopics.length) * 100) : 0,
          };
        });
        const totalTop = newUnits.reduce((acc, u) => acc + (u.topics?.length || 0), 0);
        const compTop = newUnits.reduce((acc, u) => acc + (u.completed_topics || 0), 0);
        return {
          ...prev,
          syllabus_units: newUnits,
          completed_topics: compTop,
          remaining_topics: Math.max(0, totalTop - compTop),
          syllabus_progress_percentage: totalTop > 0 ? Math.round((compTop / totalTop) * 100) : 0,
        };
      });

      await api.patch(`/subjects/${subjectId}/units/${unitId}/topics/${topicId}/toggle`);
      showNotification(!currentStatus ? 'Topic completed! 🎉' : 'Topic marked as pending', 'info');
    } catch (err) {
      console.error(err);
      showNotification('Failed to update topic status', 'error');
      fetchSubjectDetail();
    }
  };

  const handleDeleteTopic = async (unitId, topicId, topicTitle) => {
    if (!window.confirm(`Delete topic "${topicTitle}"?`)) return;
    try {
      await api.delete(`/subjects/${subjectId}/units/${unitId}/topics/${topicId}`);
      showNotification('Topic deleted.', 'info');
      fetchSubjectDetail();
    } catch (err) {
      console.error(err);
      showNotification('Failed to delete topic', 'error');
    }
  };

  // --- Subject Edit Handlers ---
  const openEditSubjectModal = () => {
    if (!subject) return;
    setSubjectForm({
      name: subject.name,
      code: subject.code || '',
      color: subject.color || '#8B5CF6',
      credit_hours: subject.credit_hours || 3,
      instructor: subject.instructor || '',
    });
    setIsSubjectModalOpen(true);
  };

  const handleSaveSubject = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/subjects/${subjectId}`, subjectForm);
      showNotification('Subject details updated!', 'success');
      setIsSubjectModalOpen(false);
      fetchSubjectDetail();
    } catch (err) {
      console.error(err);
      showNotification(err.response?.data?.detail || 'Failed to update subject', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500">Loading subject & syllabus...</p>
      </div>
    );
  }

  if (error || !subject) {
    return (
      <div className="p-8 max-w-xl mx-auto bg-white rounded-3xl border border-rose-200 text-center space-y-4 shadow-card">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-black text-navy-950">Subject Not Found</h2>
        <p className="text-xs text-slate-500 leading-relaxed">{error || 'Unable to retrieve subject curriculum.'}</p>
        <button
          onClick={() => navigate('/subjects')}
          className="px-4 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition"
        >
          Return to Subjects
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Back Button */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/subjects')}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-purple-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Enrolled Subjects</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={openEditSubjectModal}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:border-purple-300 hover:text-purple-700 transition flex items-center gap-1.5 shadow-sm"
          >
            <Edit2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Edit Subject</span>
          </button>
          <button
            onClick={openAddUnitModal}
            className="px-4 py-1.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition flex items-center gap-1.5 shadow-md shadow-purple-700/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Syllabus Unit</span>
          </button>
        </div>
      </div>

      {/* Hero Subject Header Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-card relative overflow-hidden space-y-6">
        <div
          className="absolute top-0 left-0 right-0 h-2.5"
          style={{ backgroundColor: subject.color }}
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-2">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="px-3 py-1 rounded-full text-xs font-black text-white shadow-xs"
                style={{ backgroundColor: subject.color }}
              >
                {subject.code || 'COURSE'}
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200/60">
                {subject.credit_hours} Credit Hours
              </span>
              {subject.instructor && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/60 flex items-center gap-1">
                  <User className="w-3 h-3 text-purple-500" />
                  <span>{subject.instructor}</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-navy-950 tracking-tight">
              {subject.name}
            </h1>
          </div>

          {/* Quick Syllabus Circular/Progress Stat */}
          <div className="flex items-center gap-4 bg-lavender-50/60 p-4 rounded-2xl border border-purple-100/70 self-start md:self-auto">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-700 to-mint-500 flex items-center justify-center text-white font-black text-base shadow-md shadow-purple-900/20">
              {Math.round(subject.syllabus_progress_percentage || 0)}%
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Syllabus Mastery
              </span>
              <p className="text-sm font-extrabold text-navy-950">
                {subject.completed_topics} / {subject.total_topics} Topics Done
              </p>
              <p className="text-[11px] text-slate-500">
                {subject.remaining_topics} topics remaining
              </p>
            </div>
          </div>
        </div>

        {/* 4 Overview Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-purple-600" /> Total Units
            </span>
            <p className="text-xl font-black text-navy-950">{subject.total_units}</p>
            <p className="text-[11px] text-slate-500">Curriculum modules</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Completed Topics
            </span>
            <p className="text-xl font-black text-emerald-600">{subject.completed_topics}</p>
            <p className="text-[11px] text-slate-500">Self-reported studied</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" /> Remaining Topics
            </span>
            <p className="text-xl font-black text-amber-600">{subject.remaining_topics}</p>
            <p className="text-[11px] text-slate-500">To be covered</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <CalendarCheck className="w-3.5 h-3.5 text-indigo-600" /> Enrolled Tasks
            </span>
            <p className="text-xl font-black text-indigo-600">{subject.task_count || 0}</p>
            <p className="text-[11px] text-slate-500">Assignments & Exams</p>
          </div>
        </div>
      </div>

      {/* Main Content Layout: Syllabus Management (Left/Wide) + Enrolled Tasks (Right/Narrow) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Syllabus Curriculum Units & Topics (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-purple-700" />
              <h2 className="text-lg font-black text-navy-950 tracking-tight">
                Curriculum Syllabus & Unit Tracking
              </h2>
            </div>
            <button
              onClick={openAddUnitModal}
              className="text-xs font-bold text-purple-700 hover:text-purple-800 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Unit</span>
            </button>
          </div>

          {subject.syllabus_units && subject.syllabus_units.length > 0 ? (
            <div className="space-y-4">
              {subject.syllabus_units.map((unit) => {
                const isExpanded = !!expandedUnits[unit.id];
                const unitProgress = unit.progress_percentage || 0;

                return (
                  <div
                    key={unit.id}
                    className="rounded-3xl bg-white border border-slate-200/90 shadow-card overflow-hidden transition-all duration-200 hover:border-slate-300"
                  >
                    {/* Unit Header Bar */}
                    <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50">
                      <div
                        onClick={() => toggleUnitExpand(unit.id)}
                        className="cursor-pointer flex-1 flex items-start gap-3 select-none"
                      >
                        <span className="w-7 h-7 rounded-xl bg-purple-100 text-purple-800 font-extrabold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                          {unit.unit_number}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-extrabold text-navy-950">
                              Unit {unit.unit_number}: {unit.title}
                            </h3>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          {unit.description && (
                            <p className="text-xs text-slate-500 font-medium line-clamp-1 mt-0.5">
                              {unit.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Unit Progress + Actions */}
                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <div className="w-28 text-right">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">
                            <span>{unitProgress}%</span>
                            <span className="text-slate-400 font-normal">
                              {unit.completed_topics}/{unit.total_topics}
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-mint-500 rounded-full transition-all duration-300"
                              style={{ width: `${unitProgress}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
                          <button
                            onClick={() => openAddTopicModal(unit.id)}
                            title="Add topic"
                            className="p-1.5 rounded-lg text-purple-700 hover:bg-purple-50 transition"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditUnitModal(unit)}
                            title="Edit unit"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteUnit(unit.id, unit.title)}
                            title="Delete unit"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Unit Topics List (Expanded) */}
                    {isExpanded && (
                      <div className="p-4 sm:p-5 space-y-2">
                        {unit.topics && unit.topics.length > 0 ? (
                          unit.topics.map((topic) => (
                            <div
                              key={topic.id}
                              className={`p-3.5 rounded-2xl border transition flex items-center justify-between gap-3 ${
                                topic.is_completed
                                  ? 'bg-emerald-50/40 border-emerald-200/80'
                                  : 'bg-white border-slate-200/80 hover:border-purple-200'
                              }`}
                            >
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <button
                                  onClick={() => handleToggleTopic(unit.id, topic.id, topic.is_completed)}
                                  className="flex-shrink-0 transition transform active:scale-90"
                                >
                                  {topic.is_completed ? (
                                    <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                                  ) : (
                                    <Circle className="w-5 h-5 text-slate-300 hover:text-purple-600" />
                                  )}
                                </button>
                                <div className="min-w-0">
                                  <p
                                    className={`text-xs font-bold truncate ${
                                      topic.is_completed
                                        ? 'text-emerald-950 line-through opacity-80'
                                        : 'text-navy-950'
                                    }`}
                                  >
                                    {topic.title}
                                  </p>
                                  {topic.estimated_hours && (
                                    <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 mt-0.5">
                                      <Clock className="w-3 h-3 text-slate-400" />
                                      <span>~{topic.estimated_hours}h estimated study</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => openEditTopicModal(unit.id, topic)}
                                  className="p-1 rounded text-slate-400 hover:text-purple-600 hover:bg-purple-50"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleDeleteTopic(unit.id, topic.id, topic.title)}
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-2xl space-y-2">
                            <p className="text-xs text-slate-400 font-semibold">No topics added under this unit yet.</p>
                            <button
                              onClick={() => openAddTopicModal(unit.id)}
                              className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 font-bold text-xs hover:bg-purple-100 transition inline-flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Topic</span>
                            </button>
                          </div>
                        )}

                        <div className="pt-2 text-right">
                          <button
                            onClick={() => openAddTopicModal(unit.id)}
                            className="text-[11px] font-bold text-purple-700 hover:text-purple-800 inline-flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Another Topic</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-10 rounded-3xl bg-white border border-slate-200/90 shadow-card text-center space-y-4">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-navy-950">No Syllabus Units Configured</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Add syllabus modules, chapters, and topics to track your coursework completion.
                </p>
              </div>
              <button
                onClick={openAddUnitModal}
                className="px-4 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Syllabus Unit</span>
              </button>
            </div>
          )}
        </div>

        {/* Right: Enrolled Tasks & Coursework (1 Col) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-indigo-700" />
              <h2 className="text-lg font-black text-navy-950 tracking-tight">
                Enrolled Tasks
              </h2>
            </div>
            <Link
              to="/planner"
              className="text-xs font-bold text-indigo-700 hover:text-indigo-800 flex items-center gap-1"
            >
              <span>Planner</span>
            </Link>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-4">
            {subject.enrolled_tasks && subject.enrolled_tasks.length > 0 ? (
              <div className="space-y-3">
                {subject.enrolled_tasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-800">
                          {task.task_type}
                        </span>
                        <h4 className="text-xs font-black text-navy-950 mt-1 truncate">
                          {task.title}
                        </h4>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold flex-shrink-0 ${
                          task.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                        <span>Progress: {task.progress}%</span>
                        <span>Due: {task.due_date}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-600 rounded-full"
                          style={{ width: `${task.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                      <span className="text-[10px] font-bold text-slate-400">
                        Diff: {task.difficulty}/10
                      </span>
                      {task.status !== 'completed' && (
                        <Link
                          to={`/timer?taskId=${task.id}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 hover:text-purple-800"
                        >
                          <Timer className="w-3 h-3" />
                          <span>Start Focus</span>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 space-y-2">
                <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-500">No tasks enrolled for this subject.</p>
                <Link
                  to="/planner"
                  className="inline-block text-[11px] font-bold text-purple-700 hover:text-purple-800"
                >
                  Create an assignment in Academic Planner →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- MODAL 1: Add/Edit Syllabus Unit --- */}
      {isUnitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-navy-950">
                {editingUnit ? 'Edit Syllabus Unit' : 'Add Syllabus Unit'}
              </h3>
              <button
                onClick={() => setIsUnitModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUnit} className="space-y-4">
              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit # *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={unitForm.unit_number}
                    onChange={(e) => setUnitForm({ ...unitForm, unit_number: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-navy-950 focus:outline-none focus:border-purple-600 text-center"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Supervised Learning & Regression"
                    value={unitForm.title}
                    onChange={(e) => setUnitForm({ ...unitForm, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description / Core Topics Overview
                </label>
                <textarea
                  rows="3"
                  placeholder="Summary of theoretical concepts and practical topics covered in this unit..."
                  value={unitForm.description}
                  onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsUnitModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-sm"
                >
                  {editingUnit ? 'Save Changes' : 'Create Unit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: Add/Edit Syllabus Topic --- */}
      {isTopicModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-navy-950">
                {editingTopic ? 'Edit Syllabus Topic' : 'Add Syllabus Topic'}
              </h3>
              <button
                onClick={() => setIsTopicModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTopic} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Topic Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Batch Gradient Descent Calculus Derivation"
                  value={topicForm.title}
                  onChange={(e) => setTopicForm({ ...topicForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Estimated Study Time (Hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="40"
                  value={topicForm.estimated_hours}
                  onChange={(e) => setTopicForm({ ...topicForm, estimated_hours: parseFloat(e.target.value) || 1.0 })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTopicModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-sm"
                >
                  {editingTopic ? 'Save Changes' : 'Add Topic'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 3: Edit Subject Info --- */}
      {isSubjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-navy-950">
                Edit Subject Details
              </h3>
              <button
                onClick={() => setIsSubjectModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Course Code
                  </label>
                  <input
                    type="text"
                    value={subjectForm.code}
                    onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Credit Hours
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={subjectForm.credit_hours}
                    onChange={(e) => setSubjectForm({ ...subjectForm, credit_hours: parseInt(e.target.value) || 3 })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Instructor Name
                </label>
                <input
                  type="text"
                  value={subjectForm.instructor}
                  onChange={(e) => setSubjectForm({ ...subjectForm, instructor: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-navy-950 focus:outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subject Color Theme
                </label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {colorPalette.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSubjectForm({ ...subjectForm, color: c })}
                      className={`w-7 h-7 rounded-xl transition transform active:scale-90 ${
                        subjectForm.color === c ? 'ring-2 ring-purple-600 ring-offset-2 scale-110' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsSubjectModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-sm"
                >
                  Update Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
