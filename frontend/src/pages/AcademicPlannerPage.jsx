import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, Plus, Search, Filter, CheckCircle2, 
  Clock, Trash2, Edit2, AlertCircle, X, Sparkles, BookOpen, Layers
} from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export const AcademicPlannerPage = () => {
  const { showNotification, refreshSchedule } = useApp();
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'calendar'

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject_id: '',
    task_type: 'assignment',
    due_date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    difficulty: 5,
    urgency: 5,
    grade_weight: 5,
    estimated_duration: 60,
    progress: 0,
    status: 'pending',
  });

  const fetchData = async () => {
    try {
      const [tasksRes, subjectsRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/subjects'),
      ]);
      setTasks(tasksRes.data);
      setSubjects(subjectsRes.data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load academic planner data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormData({
      title: '',
      description: '',
      subject_id: subjects[0]?.id || '',
      task_type: 'assignment',
      due_date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      difficulty: 5,
      urgency: 5,
      grade_weight: 5,
      estimated_duration: 60,
      progress: 0,
      status: 'pending',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      subject_id: task.subject_id || '',
      task_type: task.task_type || 'assignment',
      due_date: task.due_date,
      difficulty: task.difficulty,
      urgency: task.urgency,
      grade_weight: task.grade_weight,
      estimated_duration: task.estimated_duration,
      progress: task.progress,
      status: task.status,
    });
    setIsModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        subject_id: formData.subject_id ? parseInt(formData.subject_id) : null,
      };

      if (editingTask) {
        await api.put(`/tasks/${editingTask.id}`, payload);
        showNotification(`Task '${formData.title}' updated successfully!`, 'success');
      } else {
        await api.post('/tasks', payload);
        showNotification(`Task '${formData.title}' added to study queue!`, 'success');
      }
      setIsModalOpen(false);
      await fetchData();
      await refreshSchedule();
    } catch (err) {
      console.error(err);
      showNotification('Error saving task', 'error');
    }
  };

  const handleDeleteTask = async (id, title) => {
    if (!window.confirm(`Delete task "${title}"?`)) return;
    try {
      await api.delete(`/tasks/${id}`);
      showNotification(`Task "${title}" deleted.`, 'info');
      await fetchData();
      await refreshSchedule();
    } catch (err) {
      console.error(err);
      showNotification('Failed to delete task', 'error');
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      const newProgress = newStatus === 'completed' ? 100 : 0;
      await api.put(`/tasks/${task.id}`, { status: newStatus, progress: newProgress });
      showNotification(
        newStatus === 'completed' ? `Completed "${task.title}"! +50 XP awarded!` : `Reopened "${task.title}".`,
        'success'
      );
      await fetchData();
      await refreshSchedule();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.subject_name && t.subject_name.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchesType = typeFilter === 'all' || t.task_type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-950 tracking-tight">Academic Planner</h1>
          <p className="text-xs text-slate-500">
            Manage assignments, exams, and coursework with priority weights (αU + βD + γG + δPG)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-white rounded-xl p-1 border border-slate-200 shadow-sm text-xs font-semibold">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg transition ${
                viewMode === 'list' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:text-navy-950'
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 rounded-lg transition ${
                viewMode === 'calendar' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:text-navy-950'
              }`}
            >
              Weekly View
            </button>
          </div>

          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            placeholder="Search tasks or subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 outline-none"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 outline-none"
          >
            <option value="all">All Types</option>
            <option value="assignment">Assignment</option>
            <option value="exam_prep">Exam Prep</option>
            <option value="coursework">Coursework</option>
            <option value="project">Project</option>
            <option value="revision">Revision</option>
          </select>
        </div>
      </div>

      {/* Tasks Content */}
      {viewMode === 'list' ? (
        <div className="space-y-3">
          {filteredTasks.length > 0 ? (
            filteredTasks.map((t) => (
              <div
                key={t.id}
                className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-card hover:border-purple-300 ${
                  t.status === 'completed' ? 'bg-slate-50/70 border-slate-200 opacity-75' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <button
                    onClick={() => handleToggleComplete(t)}
                    className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center transition ${
                      t.status === 'completed'
                        ? 'bg-emerald-500 border-emerald-600 text-white'
                        : 'border-slate-300 hover:border-purple-500 text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-[10px] font-bold px-2.5 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: t.subject_color || '#8B5CF6' }}
                      >
                        {t.subject_name || 'General'}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                        {t.task_type}
                      </span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200">
                        Priority: {t.calculated_priority.toFixed(2)}
                      </span>
                    </div>

                    <h3 className={`text-sm font-extrabold text-navy-950 truncate ${t.status === 'completed' ? 'line-through text-slate-400' : ''}`}>
                      {t.title}
                    </h3>
                    {t.description && (
                      <p className="text-xs text-slate-500 line-clamp-1">{t.description}</p>
                    )}
                  </div>
                </div>

                {/* Right stats and actions */}
                <div className="flex items-center justify-between md:justify-end gap-5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  <div className="text-left md:text-right text-xs">
                    <p className="font-semibold text-slate-700 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{t.estimated_duration} mins</span>
                    </p>
                    <p className="text-[11px] text-slate-400">Due {t.due_date}</p>
                  </div>

                  <div className="w-24">
                    <div className="flex justify-between text-[10px] text-slate-500 font-bold mb-1">
                      <span>Progress</span>
                      <span>{t.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-purple-600 h-full rounded-full transition-all"
                        style={{ width: `${t.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(t)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteTask(t.id, t.title)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 bg-white rounded-3xl border border-slate-200">
              <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-navy-950">No tasks match your filter criteria.</p>
              <p className="text-xs text-slate-400 mt-1">Try clearing filters or add a new academic assignment.</p>
            </div>
          )}
        </div>
      ) : (
        /* Weekly View */
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((dayName, idx) => (
            <div key={idx} className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2 min-h-[220px]">
              <div className="text-xs font-extrabold text-navy-950 pb-2 border-b border-slate-100 flex justify-between">
                <span>{dayName}</span>
                <span className="text-slate-400 font-normal">Day {idx + 1}</span>
              </div>
              <div className="space-y-2">
                {filteredTasks
                  .filter((t, i) => (i % 7) === idx)
                  .map((task) => (
                    <div
                      key={task.id}
                      onClick={() => openEditModal(task)}
                      className="p-2 rounded-xl text-[11px] bg-purple-50 border border-purple-200/80 cursor-pointer hover:bg-purple-100 transition space-y-1"
                    >
                      <p className="font-bold text-navy-950 truncate">{task.title}</p>
                      <div className="flex justify-between text-[10px] text-purple-700 font-semibold">
                        <span>{task.estimated_duration}m</span>
                        <span>P: {task.calculated_priority.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Task Modal (Create & Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-navy-950">
                {editingTask ? 'Edit Task' : 'Add New Academic Task'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DBMS Normalization Proofs"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subject *
                </label>
                <select
                  value={formData.subject_id}
                  onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none bg-white font-medium"
                >
                  <option value="">-- General / Non-subject specific --</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code || 'Course'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Task Type
                  </label>
                  <select
                    value={formData.task_type}
                    onChange={(e) => setFormData({ ...formData, task_type: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none bg-white font-medium"
                  >
                    <option value="assignment">Assignment</option>
                    <option value="exam_prep">Exam Prep</option>
                    <option value="coursework">Coursework</option>
                    <option value="project">Project</option>
                    <option value="revision">Revision</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              {/* Sliders: Difficulty, Urgency, Grade Weight */}
              <div className="p-4 rounded-2xl bg-lavender-50 border border-purple-100 space-y-3">
                <p className="text-[11px] font-bold text-purple-900 uppercase tracking-wider">
                  AI Scheduling Formula Inputs (1 - 10)
                </p>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Difficulty (β): {formData.difficulty}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: parseInt(e.target.value) })}
                    className="w-full accent-purple-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Urgency (α): {formData.urgency}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.urgency}
                    onChange={(e) => setFormData({ ...formData, urgency: parseInt(e.target.value) })}
                    className="w-full accent-purple-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Grade Weight (γ): {formData.grade_weight}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={formData.grade_weight}
                    onChange={(e) => setFormData({ ...formData, grade_weight: parseInt(e.target.value) })}
                    className="w-full accent-purple-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estimated Duration (mins)
                  </label>
                  <input
                    type="number"
                    min="15"
                    max="480"
                    step="15"
                    value={formData.estimated_duration}
                    onChange={(e) => setFormData({ ...formData, estimated_duration: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Current Progress (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={formData.progress}
                    onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description / Notes (Optional)
                </label>
                <textarea
                  rows="2"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Specific topics or problems to solve..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20"
                >
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
