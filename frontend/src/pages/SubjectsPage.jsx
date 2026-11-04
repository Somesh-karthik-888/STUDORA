import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Plus, Edit2, Trash2, Layers, Award, User, X, ArrowRight, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';

export const SubjectsPage = () => {
  const navigate = useNavigate();
  const { showNotification } = useApp();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    color: '#8B5CF6',
    credit_hours: 3,
    instructor: '',
  });

  const colorPalette = [
    '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899',
    '#6366F1', '#14B8A6', '#F97316', '#84CC16', '#06B6D4'
  ];

  const fetchSubjects = async () => {
    try {
      const res = await api.get('/subjects');
      setSubjects(res.data);
    } catch (err) {
      console.error(err);
      showNotification('Failed to load subjects', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const openCreateModal = () => {
    setEditingSubject(null);
    setFormData({
      name: '',
      code: '',
      color: '#8B5CF6',
      credit_hours: 3,
      instructor: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (s) => {
    setEditingSubject(s);
    setFormData({
      name: s.name,
      code: s.code || '',
      color: s.color || '#8B5CF6',
      credit_hours: s.credit_hours || 3,
      instructor: s.instructor || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingSubject) {
        await api.put(`/subjects/${editingSubject.id}`, formData);
        showNotification(`Subject "${formData.name}" updated!`, 'success');
      } else {
        await api.post('/subjects', formData);
        showNotification(`Subject "${formData.name}" added!`, 'success');
      }
      setIsModalOpen(false);
      fetchSubjects();
    } catch (err) {
      console.error(err);
      showNotification('Error saving subject', 'error');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete subject "${name}" and all associated study tasks?`)) return;
    try {
      await api.delete(`/subjects/${id}`);
      showNotification(`Subject "${name}" deleted.`, 'info');
      fetchSubjects();
    } catch (err) {
      console.error(err);
      showNotification('Failed to delete subject', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-navy-950 tracking-tight">Enrolled Subjects</h1>
          <p className="text-xs text-slate-500">
            Course curriculum, credit hours, instructors, and enrolled assignments
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Subject</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((s) => (
          <div
            key={s.id}
            onClick={() => navigate(`/subjects/${s.id}`)}
            className="cursor-pointer p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card hover:shadow-card-hover hover:border-purple-300 transition-all duration-200 flex flex-col justify-between space-y-4 relative overflow-hidden group"
          >
            {/* Subject Color Accent Top Bar */}
            <div
              className="absolute top-0 left-0 right-0 h-2"
              style={{ backgroundColor: s.color }}
            />

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {s.code || 'COURSE'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(s);
                    }}
                    title="Edit Subject"
                    className="p-1 rounded text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(s.id, s.name);
                    }}
                    title="Delete Subject"
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <h3 className="text-base font-extrabold text-navy-950 tracking-tight leading-snug group-hover:text-purple-700 transition">
                {s.name}
              </h3>

              {s.instructor && (
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>{s.instructor}</span>
                </p>
              )}
            </div>

            {/* Syllabus Mastery Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span className="flex items-center gap-1">
                  <BookOpen className="w-3 h-3 text-purple-600" />
                  <span>Syllabus: {Math.round(s.syllabus_progress_percentage || 0)}%</span>
                </span>
                <span className="text-slate-400 font-semibold">
                  {s.completed_topics || 0}/{s.total_topics || 0} Topics
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-mint-500 rounded-full transition-all duration-300"
                  style={{ width: `${s.syllabus_progress_percentage || 0}%` }}
                />
              </div>
            </div>

            {/* Bottom Info Bar */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600">
              <div className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-purple-600" />
                <span>{s.credit_hours} Credits</span>
              </div>

              <div className="flex items-center gap-1.5 text-purple-700 font-bold group-hover:translate-x-1 transition-transform">
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-navy-950">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Systems"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subject Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CS605"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Credit Hours
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={formData.credit_hours}
                    onChange={(e) => setFormData({ ...formData, credit_hours: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Instructor Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Prof. Aris Thorne"
                  value={formData.instructor}
                  onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Theme Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {colorPalette.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setFormData({ ...formData, color: c })}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        formData.color === c ? 'scale-125 border-navy-950 shadow-md' : 'border-transparent hover:scale-110'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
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
                  className="px-5 py-2 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition"
                >
                  {editingSubject ? 'Save Changes' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
