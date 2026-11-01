import React, { useState, useEffect } from 'react';
import { UserCircle, School, BookOpen, Clock, Target, Sparkles, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

export const ProfilePage = () => {
  const { user } = useAuth();
  const { showNotification } = useApp();

  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    college: '',
    course: '',
    academic_year: 'Third Year',
    semester: 'Semester 6',
    daily_free_hours: 4.0,
    learning_preferences: '',
    academic_goals: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/profile');
        setProfile(res.data);
        setFormData({
          college: res.data.college || '',
          course: res.data.course || '',
          academic_year: res.data.academic_year || 'Third Year',
          semester: res.data.semester || 'Semester 6',
          daily_free_hours: res.data.daily_free_hours || 4.0,
          learning_preferences: res.data.learning_preferences || '',
          academic_goals: res.data.academic_goals || '',
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'daily_free_hours' ? parseFloat(value) : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/profile', formData);
      setProfile(res.data);
      showNotification('Student Profile updated successfully!', 'success');
    } catch (err) {
      console.error(err);
      showNotification('Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-navy-950 tracking-tight">Student Profile</h1>
        <p className="text-xs text-slate-500">
          Your academic identity, degree program, available study capacity, and learning preferences.
        </p>
      </div>

      <div className="p-8 rounded-3xl bg-white border border-slate-200/90 shadow-card space-y-6">
        {/* Profile Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-purple-700 to-indigo-600 text-white font-black text-3xl flex items-center justify-center shadow-lg shadow-purple-600/30">
            {user?.full_name?.charAt(0) || 'R'}
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-navy-950">{user?.full_name || 'Scholar'}</h2>
            <p className="text-xs font-semibold text-slate-400">{user?.email}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                {formData.academic_year}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-mint-50 text-mint-700 border border-mint-200">
                {formData.semester}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <School className="w-4 h-4 text-purple-600" />
                <span>College / University</span>
              </label>
              <input
                type="text"
                name="college"
                value={formData.college}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-purple-600" />
                <span>Course / Degree</span>
              </label>
              <input
                type="text"
                name="course"
                value={formData.course}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600 font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Academic Year
              </label>
              <select
                name="academic_year"
                value={formData.academic_year}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 outline-none bg-white font-semibold text-slate-800"
              >
                <option>First Year</option>
                <option>Second Year</option>
                <option>Third Year</option>
                <option>Final Year</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Current Semester
              </label>
              <select
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 outline-none bg-white font-semibold text-slate-800"
              >
                <option>Semester 1</option>
                <option>Semester 2</option>
                <option>Semester 3</option>
                <option>Semester 4</option>
                <option>Semester 5</option>
                <option>Semester 6</option>
                <option>Semester 7</option>
                <option>Semester 8</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-purple-600" />
                <span>Daily Free Hours: {formData.daily_free_hours}h</span>
              </label>
              <input
                type="number"
                step="0.5"
                min="1.0"
                max="14.0"
                name="daily_free_hours"
                value={formData.daily_free_hours}
                onChange={handleChange}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 outline-none font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Learning Preferences & Study Style
            </label>
            <input
              type="text"
              name="learning_preferences"
              value={formData.learning_preferences}
              onChange={handleChange}
              placeholder="e.g. Visual diagrams, hands-on practice, spaced repetition"
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-purple-600" />
              <span>Academic Goals</span>
            </label>
            <textarea
              rows="3"
              name="academic_goals"
              value={formData.academic_goals}
              onChange={handleChange}
              placeholder="e.g. Master DBMS & Machine Learning, maintain 9.2 GPA, and avoid burnout."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-purple-600"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 transition shadow-md shadow-purple-700/20"
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
