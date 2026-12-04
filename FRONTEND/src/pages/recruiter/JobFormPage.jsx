import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import DashboardPageHeader from '../../components/DashboardPageHeader';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import { jobService } from '../../services/jobService';
import { getErrorMessage } from '../../services/api';

export const JobFormPage = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    responsibilitiesText: '',
    qualificationsText: '',
    requiredSkillsText: '',
    jobType: 'Full-time',
    workMode: 'Hybrid',
    location: '',
    experienceLevel: 'Mid Level',
    experienceMinYears: 1,
    experienceMaxYears: 4,
    salaryMin: 800000,
    salaryMax: 1500000,
    salaryCurrency: 'INR',
    applicationDeadline: '',
    vacancyCount: 1,
    status: 'Active',
  });

  useEffect(() => {
    if (!isEditing) return;
    const loadJob = async () => {
      try {
        const res = await jobService.getJobById(id);
        const j = res.data.job;
        setForm({
          title: j.title || '',
          description: j.description || '',
          responsibilitiesText: (j.responsibilities || []).join('\n'),
          qualificationsText: (j.qualifications || []).join('\n'),
          requiredSkillsText: (j.requiredSkills || []).join(', '),
          jobType: j.jobType || 'Full-time',
          workMode: j.workMode || 'Hybrid',
          location: j.location || '',
          experienceLevel: j.experienceLevel || 'Mid Level',
          experienceMinYears: j.experienceMinYears ?? 1,
          experienceMaxYears: j.experienceMaxYears ?? 4,
          salaryMin: j.salaryMin ?? 0,
          salaryMax: j.salaryMax ?? 0,
          salaryCurrency: j.salaryCurrency || 'INR',
          applicationDeadline: j.applicationDeadline
            ? new Date(j.applicationDeadline).toISOString().split('T')[0]
            : '',
          vacancyCount: j.vacancyCount || 1,
          status: j.status || 'Active',
        });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadJob();
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      title: form.title,
      description: form.description,
      responsibilities: form.responsibilitiesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      qualifications: form.qualificationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      requiredSkills: form.requiredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      jobType: form.jobType,
      workMode: form.workMode,
      location: form.location,
      experienceLevel: form.experienceLevel,
      experienceMinYears: Number(form.experienceMinYears) || 0,
      experienceMaxYears: Number(form.experienceMaxYears) || 0,
      salaryMin: Number(form.salaryMin) || 0,
      salaryMax: Number(form.salaryMax) || 0,
      salaryCurrency: form.salaryCurrency,
      applicationDeadline: form.applicationDeadline,
      vacancyCount: Number(form.vacancyCount) || 1,
      status: form.status,
    };

    try {
      if (isEditing) {
        await jobService.updateJob(id, payload);
      } else {
        await jobService.createJob(payload);
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save job posting'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <SkeletonDashboard />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPageHeader
        breadcrumbs={[
          { label: 'Dashboard', to: '/recruiter/dashboard' },
          { label: 'Manage Jobs', to: '/recruiter/jobs' },
          { label: isEditing ? 'Edit Job Posting' : 'Post a New Job' },
        ]}
        title={isEditing ? 'Edit Job Posting' : 'Post a New Job'}
        subtitle="Define clear responsibilities, required skills, salary bands, and application deadlines."
      />

      {error && <div className="alert alert-danger mb-4">{error}</div>}

      <div className="hs-card">
        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label">Job Title</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="e.g. Senior React Frontend Engineer"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Posting Status</label>
              <select
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="Active">Publish Active</option>
                <option value="Draft">Save as Draft</option>
                {isEditing && <option value="Closed">Closed</option>}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label">Job Type</label>
              <select
                className="form-select"
                value={form.jobType}
                onChange={(e) => setForm((p) => ({ ...p, jobType: e.target.value }))}
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Internship">Internship</option>
                <option value="Contract">Contract</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Work Mode</label>
              <select
                className="form-select"
                value={form.workMode}
                onChange={(e) => setForm((p) => ({ ...p, workMode: e.target.value }))}
              >
                <option value="Remote">Remote</option>
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Location</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="Bengaluru, India"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>

            <div className="col-md-4">
              <label className="form-label">Experience Level</label>
              <select
                className="form-select"
                value={form.experienceLevel}
                onChange={(e) => setForm((p) => ({ ...p, experienceLevel: e.target.value }))}
              >
                <option value="Entry Level">Entry Level</option>
                <option value="Mid Level">Mid Level</option>
                <option value="Senior Level">Senior Level</option>
                <option value="Lead / Manager">Lead / Manager</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">Min Yrs</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={form.experienceMinYears}
                onChange={(e) =>
                  setForm((p) => ({ ...p, experienceMinYears: e.target.value }))
                }
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Max Yrs</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={form.experienceMaxYears}
                onChange={(e) =>
                  setForm((p) => ({ ...p, experienceMaxYears: e.target.value }))
                }
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Vacancies</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={form.vacancyCount}
                onChange={(e) => setForm((p) => ({ ...p, vacancyCount: e.target.value }))}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Currency</label>
              <input
                type="text"
                className="form-control"
                value="INR (₹)"
                disabled
                aria-label="Salary currency INR"
              />
            </div>

            <div className="col-md-4">
              <label className="form-label">Minimum Annual Salary (INR)</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={form.salaryMin}
                onChange={(e) => setForm((p) => ({ ...p, salaryMin: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Maximum Annual Salary (INR)</label>
              <input
                type="number"
                min="0"
                className="form-control"
                value={form.salaryMax}
                onChange={(e) => setForm((p) => ({ ...p, salaryMax: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Application Deadline</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.applicationDeadline}
                onChange={(e) =>
                  setForm((p) => ({ ...p, applicationDeadline: e.target.value }))
                }
              />
            </div>

            <div className="col-12">
              <label className="form-label">Required Skills (comma-separated)</label>
              <input
                type="text"
                className="form-control"
                placeholder="React, JavaScript, Node.js, MongoDB, Bootstrap"
                value={form.requiredSkillsText}
                onChange={(e) => setForm((p) => ({ ...p, requiredSkillsText: e.target.value }))}
              />
            </div>

            <div className="col-12">
              <label className="form-label">Job Description</label>
              <textarea
                rows={4}
                className="form-control"
                required
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Responsibilities (one per line)</label>
              <textarea
                rows={4}
                className="form-control"
                value={form.responsibilitiesText}
                onChange={(e) =>
                  setForm((p) => ({ ...p, responsibilitiesText: e.target.value }))
                }
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Qualifications (one per line)</label>
              <textarea
                rows={4}
                className="form-control"
                value={form.qualificationsText}
                onChange={(e) =>
                  setForm((p) => ({ ...p, qualificationsText: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <button
              type="button"
              className="hs-btn-outline"
              onClick={() => navigate('/recruiter/jobs')}
            >
              Cancel
            </button>
            <button type="submit" className="hs-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Update Job Posting' : 'Publish Job Posting'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default JobFormPage;
