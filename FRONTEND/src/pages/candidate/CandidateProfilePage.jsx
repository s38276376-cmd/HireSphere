import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Camera,
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import Breadcrumb from '../../components/Breadcrumb';
import { SkeletonDashboard } from '../../components/SkeletonBlock';
import ConfirmModal from '../../components/ConfirmModal';
import { profileService } from '../../services/profileService';
import { authService } from '../../services/authService';
import { getErrorMessage, resolveAssetUrl } from '../../services/api';
import { logout, setUserState } from '../../redux/authSlice';
import { validateFullName, validatePhone, validatePdfFile } from '../../utils/validators';

const emptyEdu = { institution: '', degree: '', fieldOfStudy: '', startYear: '', endYear: '', grade: '' };
const emptyExp = { company: '', title: '', location: '', startDate: '', endDate: '', current: false, description: '' };
const emptyProj = { title: '', description: '', technologies: [], link: '' };
const emptyCert = { name: '', issuer: '', issueDate: '', credentialUrl: '' };
const emptyAch = { title: '', description: '', date: '' };

export const CandidateProfilePage = () => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [parsingResume, setParsingResume] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    headline: '',
    bio: '',
    totalExperienceYears: 0,
    skillsText: '',
    education: [],
    experience: [],
    projects: [],
    certifications: [],
    achievements: [],
    profileLinks: { linkedin: '', github: '', portfolio: '' },
    profilePicture: '',
    resume: null,
    profileCompletion: 0,
  });

  // Parsed Resume Review Modal state
  const [parsedModalOpen, setParsedModalOpen] = useState(false);
  const [parsedDraft, setParsedDraft] = useState(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  const hydrateFromProfile = (profile) => {
    const u = profile.userId || {};
    setForm({
      name: u.name || '',
      email: u.email || '',
      phone: profile.phone || u.phone || '',
      location: profile.location || '',
      headline: profile.headline || '',
      bio: profile.bio || '',
      totalExperienceYears: profile.totalExperienceYears || 0,
      skillsText: (profile.skills || []).join(', '),
      education: profile.education || [],
      experience: profile.experience || [],
      projects: profile.projects || [],
      certifications: profile.certifications || [],
      achievements: profile.achievements || [],
      profileLinks: {
        linkedin: profile.profileLinks?.linkedin || '',
        github: profile.profileLinks?.github || '',
        portfolio: profile.profileLinks?.portfolio || '',
      },
      profilePicture: profile.profilePicture || u.avatar || '',
      resume: profile.resume || null,
      profileCompletion: profile.profileCompletion || 0,
    });
  };

  useEffect(() => {
    const load = async () => {
      try {
        const res = await profileService.getMyProfile();
        hydrateFromProfile(res.data.profile);
      } catch (err) {
        setFeedback({ type: 'danger', message: getErrorMessage(err) });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const nameError = validateFullName(form.name);
    if (nameError) {
      setFeedback({ type: 'danger', message: nameError });
      return;
    }
    const phoneError = validatePhone(form.phone);
    if (phoneError) {
      setFeedback({ type: 'danger', message: phoneError });
      return;
    }

    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        location: form.location,
        headline: form.headline,
        bio: form.bio,
        totalExperienceYears: Number(form.totalExperienceYears) || 0,
        skills: form.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        education: form.education.filter((ed) => ed.institution || ed.degree),
        experience: form.experience.filter((ex) => ex.company || ex.title),
        projects: form.projects.map((p) => ({
          ...p,
          technologies: Array.isArray(p.technologies)
            ? p.technologies
            : String(p.technologies || '')
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
        })),
        certifications: form.certifications.filter((c) => c.name),
        achievements: form.achievements.filter((a) => a.title),
        profileLinks: form.profileLinks,
      };
      const res = await profileService.updateMyProfile(payload);
      hydrateFromProfile(res.data.profile);
      if (res.data.profile.userId) {
        dispatch(setUserState(res.data.profile.userId));
      }
      setFeedback({ type: 'success', message: 'Profile saved successfully.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      const res = await profileService.uploadAvatar(fd);
      hydrateFromProfile(res.data.profile);
      if (res.data.profile.userId) {
        dispatch(setUserState(res.data.profile.userId));
      }
      setFeedback({ type: 'success', message: 'Profile picture updated.' });
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const pdfError = validatePdfFile(file);
    if (pdfError) {
      setFeedback({ type: 'danger', message: pdfError });
      e.target.value = '';
      return;
    }

    setUploadingResume(true);
    setFeedback({ type: '', message: '' });
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await profileService.uploadResume(fd);
      hydrateFromProfile(res.data.profile);
      if (res.data.parsedPreview) {
        setParsedDraft({
          ...res.data.parsedPreview,
          skillsText: (res.data.parsedPreview.skills || []).join(', '),
        });
        setParsedModalOpen(true);
      } else {
        setFeedback({ type: 'success', message: 'PDF resume uploaded.' });
      }
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    } finally {
      e.target.value = '';
      setUploadingResume(false);
    }
  };

  const handleParseSavedResume = async () => {
    setParsingResume(true);
    try {
      const res = await profileService.parseResume();
      const ex = res.data.extracted;
      setParsedDraft({
        ...ex,
        skillsText: (ex.skills || []).join(', '),
      });
      setParsedModalOpen(true);
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    } finally {
      setParsingResume(false);
    }
  };

  const handleConfirmAutofill = async () => {
    setSaving(true);
    try {
      const payload = {
        name: parsedDraft.name || form.name,
        phone: parsedDraft.phone || form.phone,
        location: parsedDraft.location || form.location,
        headline: parsedDraft.headline || form.headline,
        bio: parsedDraft.bio || form.bio,
        totalExperienceYears: parsedDraft.totalExperienceYears ?? form.totalExperienceYears,
        skills: String(parsedDraft.skillsText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        education: parsedDraft.education?.length ? parsedDraft.education : form.education,
        experience: parsedDraft.experience?.length ? parsedDraft.experience : form.experience,
        projects: parsedDraft.projects?.length ? parsedDraft.projects : form.projects,
        certifications: parsedDraft.certifications?.length
          ? parsedDraft.certifications
          : form.certifications,
        achievements: parsedDraft.achievements?.length
          ? parsedDraft.achievements
          : form.achievements,
        profileLinks: {
          linkedin: parsedDraft.profileLinks?.linkedin || form.profileLinks.linkedin,
          github: parsedDraft.profileLinks?.github || form.profileLinks.github,
          portfolio: parsedDraft.profileLinks?.portfolio || form.profileLinks.portfolio,
        },
      };
      const res = await profileService.confirmParsedProfile(payload);
      hydrateFromProfile(res.data.profile);
      setParsedModalOpen(false);
      setFeedback({
        type: 'success',
        message: 'Autofilled resume details confirmed and saved to your profile!',
      });
    } catch (err) {
      setFeedback({ type: 'danger', message: getErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    await authService.deactivateAccount();
    dispatch(logout());
  };

  const updateArrayItem = (field, idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].map((item, i) => (i === idx ? { ...item, [key]: value } : item)),
    }));
  };

  const addArrayItem = (field, template) => {
    setForm((prev) => ({ ...prev, [field]: [...prev[field], { ...template }] }));
  };

  const removeArrayItem = (field, idx) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== idx),
    }));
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
      <Breadcrumb
        items={[
          { label: 'Dashboard', to: '/candidate/dashboard' },
          { label: 'My Profile' },
        ]}
      />
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
        <div>
          <h2 className="hs-page-title">My Professional Profile</h2>
          <p className="hs-page-subtitle">
            Complete your profile or upload a PDF resume to autofill every section automatically.
          </p>
        </div>
        <span className="hs-status-badge hs-status-review">
          Profile Completion: {form.profileCompletion}%
        </span>
      </div>

      {feedback.message && (
        <div className={`alert alert-${feedback.type} mb-4`}>{feedback.message}</div>
      )}

      {/* Photo & Resume Upload Card */}
      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="hs-card h-100">
            <h5 className="mb-3">Profile Photo</h5>
            <div className="d-flex align-items-center gap-3">
              {form.profilePicture ? (
                <img
                  src={resolveAssetUrl(form.profilePicture)}
                  alt={form.name}
                  className="rounded-circle border"
                  style={{ width: '74px', height: '74px', objectFit: 'cover' }}
                />
              ) : (
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold fs-3"
                  style={{
                    width: '74px',
                    height: '74px',
                    backgroundColor: 'var(--hs-apricot)',
                  }}
                >
                  {form.name?.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <label className="hs-btn-outline hs-btn-sm mb-1" style={{ cursor: 'pointer' }}>
                  <Camera size={15} />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="d-none"
                    onChange={handleAvatarUpload}
                  />
                </label>
                <div className="small hs-text-muted">PNG, JPG or WEBP up to 3MB.</div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="hs-card h-100">
            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
              <h5 className="mb-0">PDF Resume &amp; Smart Autofill</h5>
              {form.resume?.url && (
                <a
                  href={resolveAssetUrl(form.resume.url)}
                  target="_blank"
                  rel="noreferrer"
                  className="small fw-semibold d-inline-flex align-items-center gap-1"
                >
                  <Download size={14} /> View / Download PDF
                </a>
              )}
            </div>

            {form.resume?.originalName ? (
              <div className="hs-card-soft d-flex align-items-center justify-content-between gap-2 mb-3 py-2 px-3">
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <FileText size={18} className="hs-text-accent flex-shrink-0" />
                  <span className="small fw-semibold text-truncate">
                    {form.resume.originalName}
                  </span>
                </div>
                <span className="hs-status-badge hs-status-selected">Uploaded</span>
              </div>
            ) : (
              <p className="small hs-text-muted mb-3">
                No resume uploaded yet. Upload a PDF up to 2MB to apply faster and autofill your
                profile.
              </p>
            )}

            <div className="d-flex flex-wrap gap-2">
              <label className="hs-btn-primary hs-btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={15} />
                {uploadingResume
                  ? 'Uploading & Parsing...'
                  : form.resume?.url
                  ? 'Replace PDF Resume'
                  : 'Upload PDF Resume'}
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="d-none"
                  disabled={uploadingResume}
                  onChange={handleResumeUpload}
                />
              </label>

              {form.resume?.url && (
                <button
                  type="button"
                  className="hs-btn-outline hs-btn-sm"
                  disabled={parsingResume}
                  onClick={handleParseSavedResume}
                >
                  <Sparkles size={15} />
                  {parsingResume ? 'Parsing...' : 'Autofill Profile from Resume'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile}>
        <div className="hs-card mb-4">
          <h4 className="mb-3">Personal &amp; Professional Summary</h4>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-control"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-control" disabled value={form.email} />
            </div>
            <div className="col-md-4">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Location</label>
              <input
                type="text"
                className="form-control"
                placeholder="Bengaluru, India"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Total Experience (Years)</label>
              <input
                type="number"
                min="0"
                max="50"
                className="form-control"
                value={form.totalExperienceYears}
                onChange={(e) =>
                  setForm((p) => ({ ...p, totalExperienceYears: e.target.value }))
                }
              />
            </div>
            <div className="col-12">
              <label className="form-label">Headline</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Full-Stack MERN Developer"
                value={form.headline}
                onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
              />
            </div>
            <div className="col-12">
              <label className="form-label">Professional Bio</label>
              <textarea
                rows={3}
                className="form-control"
                value={form.bio}
                onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>
            <div className="col-12">
              <label className="form-label">Skills (comma-separated)</label>
              <input
                type="text"
                className="form-control"
                placeholder="React, JavaScript, Node.js, MongoDB, Bootstrap"
                value={form.skillsText}
                onChange={(e) => setForm((p) => ({ ...p, skillsText: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">LinkedIn URL</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://linkedin.com/in/..."
                value={form.profileLinks.linkedin}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    profileLinks: { ...p.profileLinks, linkedin: e.target.value },
                  }))
                }
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">GitHub URL</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://github.com/..."
                value={form.profileLinks.github}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    profileLinks: { ...p.profileLinks, github: e.target.value },
                  }))
                }
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Portfolio URL</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://..."
                value={form.profileLinks.portfolio}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    profileLinks: { ...p.profileLinks, portfolio: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        </div>

        {/* Work Experience */}
        <div className="hs-card mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="mb-0">Work Experience</h4>
            <button
              type="button"
              className="hs-btn-outline hs-btn-sm"
              onClick={() => addArrayItem('experience', emptyExp)}
            >
              <Plus size={15} /> Add Experience
            </button>
          </div>
          {form.experience.length === 0 && (
            <p className="small hs-text-muted mb-0">No work experience added yet.</p>
          )}
          <div className="d-flex flex-column gap-3">
            {form.experience.map((exp, idx) => (
              <div key={idx} className="hs-card-soft">
                <div className="d-flex justify-content-between mb-2">
                  <strong className="small">Role #{idx + 1}</strong>
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-danger p-0"
                    onClick={() => removeArrayItem('experience', idx)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="row g-2">
                  <div className="col-md-6">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Job Title"
                      value={exp.title || ''}
                      onChange={(e) => updateArrayItem('experience', idx, 'title', e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Company"
                      value={exp.company || ''}
                      onChange={(e) =>
                        updateArrayItem('experience', idx, 'company', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Start (e.g. Jan 2024)"
                      value={exp.startDate || ''}
                      onChange={(e) =>
                        updateArrayItem('experience', idx, 'startDate', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="End (or Present)"
                      value={exp.endDate || ''}
                      onChange={(e) =>
                        updateArrayItem('experience', idx, 'endDate', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Location"
                      value={exp.location || ''}
                      onChange={(e) =>
                        updateArrayItem('experience', idx, 'location', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-12">
                    <textarea
                      rows={2}
                      className="form-control form-control-sm"
                      placeholder="Key accomplishments..."
                      value={exp.description || ''}
                      onChange={(e) =>
                        updateArrayItem('experience', idx, 'description', e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Education */}
        <div className="hs-card mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h4 className="mb-0">Education</h4>
            <button
              type="button"
              className="hs-btn-outline hs-btn-sm"
              onClick={() => addArrayItem('education', emptyEdu)}
            >
              <Plus size={15} /> Add Education
            </button>
          </div>
          {form.education.length === 0 && (
            <p className="small hs-text-muted mb-0">No education entries added yet.</p>
          )}
          <div className="d-flex flex-column gap-3">
            {form.education.map((ed, idx) => (
              <div key={idx} className="hs-card-soft">
                <div className="d-flex justify-content-between mb-2">
                  <strong className="small">Education #{idx + 1}</strong>
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-danger p-0"
                    onClick={() => removeArrayItem('education', idx)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="row g-2">
                  <div className="col-md-6">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Institution"
                      value={ed.institution || ''}
                      onChange={(e) =>
                        updateArrayItem('education', idx, 'institution', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Degree (e.g. B.Tech)"
                      value={ed.degree || ''}
                      onChange={(e) => updateArrayItem('education', idx, 'degree', e.target.value)}
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Field of Study"
                      value={ed.fieldOfStudy || ''}
                      onChange={(e) =>
                        updateArrayItem('education', idx, 'fieldOfStudy', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-md-3">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Start Year"
                      value={ed.startYear || ''}
                      onChange={(e) =>
                        updateArrayItem('education', idx, 'startYear', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-md-3">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="End Year"
                      value={ed.endYear || ''}
                      onChange={(e) => updateArrayItem('education', idx, 'endYear', e.target.value)}
                    />
                  </div>
                  <div className="col-md-2">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="CGPA"
                      value={ed.grade || ''}
                      onChange={(e) => updateArrayItem('education', idx, 'grade', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Projects, Certifications, Achievements */}
        <div className="row g-4 mb-4">
          <div className="col-lg-6">
            <div className="hs-card h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Projects</h5>
                <button
                  type="button"
                  className="hs-btn-outline hs-btn-sm"
                  onClick={() => addArrayItem('projects', emptyProj)}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
              <div className="d-flex flex-column gap-3">
                {form.projects.map((proj, idx) => (
                  <div key={idx} className="hs-card-soft">
                    <div className="d-flex justify-content-between mb-2">
                      <input
                        type="text"
                        className="form-control form-control-sm me-2"
                        placeholder="Project Title"
                        value={proj.title || ''}
                        onChange={(e) => updateArrayItem('projects', idx, 'title', e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-danger p-0"
                        onClick={() => removeArrayItem('projects', idx)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-control form-control-sm mb-2"
                      placeholder="Technologies (comma-separated)"
                      value={
                        Array.isArray(proj.technologies)
                          ? proj.technologies.join(', ')
                          : proj.technologies || ''
                      }
                      onChange={(e) =>
                        updateArrayItem('projects', idx, 'technologies', e.target.value)
                      }
                    />
                    <input
                      type="url"
                      className="form-control form-control-sm mb-2"
                      placeholder="Live / GitHub Link"
                      value={proj.link || ''}
                      onChange={(e) => updateArrayItem('projects', idx, 'link', e.target.value)}
                    />
                    <textarea
                      rows={2}
                      className="form-control form-control-sm"
                      placeholder="Description"
                      value={proj.description || ''}
                      onChange={(e) =>
                        updateArrayItem('projects', idx, 'description', e.target.value)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="hs-card mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Certifications</h5>
                <button
                  type="button"
                  className="hs-btn-outline hs-btn-sm"
                  onClick={() => addArrayItem('certifications', emptyCert)}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
              <div className="d-flex flex-column gap-2">
                {form.certifications.map((cert, idx) => (
                  <div key={idx} className="hs-card-soft">
                    <div className="d-flex gap-2 mb-2">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Certification Name"
                        value={cert.name || ''}
                        onChange={(e) =>
                          updateArrayItem('certifications', idx, 'name', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-danger p-0"
                        onClick={() => removeArrayItem('certifications', idx)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="row g-2">
                      <div className="col-7">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Issuer"
                          value={cert.issuer || ''}
                          onChange={(e) =>
                            updateArrayItem('certifications', idx, 'issuer', e.target.value)
                          }
                        />
                      </div>
                      <div className="col-5">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Year"
                          value={cert.issueDate || ''}
                          onChange={(e) =>
                            updateArrayItem('certifications', idx, 'issueDate', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="hs-card">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Achievements</h5>
                <button
                  type="button"
                  className="hs-btn-outline hs-btn-sm"
                  onClick={() => addArrayItem('achievements', emptyAch)}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
              <div className="d-flex flex-column gap-2">
                {form.achievements.map((ach, idx) => (
                  <div key={idx} className="hs-card-soft">
                    <div className="d-flex gap-2 mb-2">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Achievement Title"
                        value={ach.title || ''}
                        onChange={(e) =>
                          updateArrayItem('achievements', idx, 'title', e.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-danger p-0"
                        onClick={() => removeArrayItem('achievements', idx)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Brief details / year"
                      value={ach.description || ''}
                      onChange={(e) =>
                        updateArrayItem('achievements', idx, 'description', e.target.value)
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => setConfirmDeactivate(true)}
          >
            Deactivate Account
          </button>
          <button type="submit" className="hs-btn-primary" disabled={saving}>
            <CheckCircle2 size={17} />
            {saving ? 'Saving Changes...' : 'Save Full Profile'}
          </button>
        </div>
      </form>

      {/* Review & Confirm Parsed Resume Modal */}
      {parsedModalOpen && parsedDraft && (
        <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
          <div className="hs-modal-dialog hs-modal-dialog-lg">
            <div className="d-flex justify-content-between align-items-start mb-3">
              <div>
                <span className="hs-kicker mb-2">PDF RESUME AUTOFILL REVIEW</span>
                <h4 className="mb-1">Review &amp; Confirm Extracted Details</h4>
                <p className="small hs-text-muted mb-0">
                  Verify or adjust the fields extracted from your PDF before saving them to your
                  profile.
                </p>
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={parsedDraft.name || ''}
                  onChange={(e) => setParsedDraft((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={parsedDraft.phone || ''}
                  onChange={(e) => setParsedDraft((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={parsedDraft.location || ''}
                  onChange={(e) => setParsedDraft((p) => ({ ...p, location: e.target.value }))}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Headline</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={parsedDraft.headline || ''}
                  onChange={(e) => setParsedDraft((p) => ({ ...p, headline: e.target.value }))}
                />
              </div>
              <div className="col-12">
                <label className="form-label">Professional Summary / Bio</label>
                <textarea
                  rows={2}
                  className="form-control form-control-sm"
                  value={parsedDraft.bio || ''}
                  onChange={(e) => setParsedDraft((p) => ({ ...p, bio: e.target.value }))}
                />
              </div>
              <div className="col-12">
                <label className="form-label">Extracted Skills</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={parsedDraft.skillsText || ''}
                  onChange={(e) => setParsedDraft((p) => ({ ...p, skillsText: e.target.value }))}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">LinkedIn</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={parsedDraft.profileLinks?.linkedin || ''}
                  onChange={(e) =>
                    setParsedDraft((p) => ({
                      ...p,
                      profileLinks: { ...p.profileLinks, linkedin: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">GitHub</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={parsedDraft.profileLinks?.github || ''}
                  onChange={(e) =>
                    setParsedDraft((p) => ({
                      ...p,
                      profileLinks: { ...p.profileLinks, github: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">Experience Years</label>
                <input
                  type="number"
                  className="form-control form-control-sm"
                  value={parsedDraft.totalExperienceYears || 0}
                  onChange={(e) =>
                    setParsedDraft((p) => ({
                      ...p,
                      totalExperienceYears: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>

            <div className="hs-card-soft mb-4 small">
              <div className="fw-bold mb-1">Structured Sections Detected</div>
              <div className="mb-2">
                • Experience entries: {parsedDraft.experience?.length || 0} • Education entries:{' '}
                {parsedDraft.education?.length || 0} • Projects:{' '}
                {parsedDraft.projects?.length || 0} • Certifications:{' '}
                {parsedDraft.certifications?.length || 0} • Achievements:{' '}
                {parsedDraft.achievements?.length || 0}
              </div>
              {parsedDraft.experience?.length > 0 && (
                <div className="hs-text-muted">
                  Experience: {parsedDraft.experience.map((e) => [e.title, e.company].filter(Boolean).join(' @ ')).filter(Boolean).join(' · ')}
                </div>
              )}
              {parsedDraft.education?.length > 0 && (
                <div className="hs-text-muted">
                  Education: {parsedDraft.education.map((ed) => [ed.degree, ed.institution].filter(Boolean).join(' — ')).filter(Boolean).join(' · ')}
                </div>
              )}
              {parsedDraft.projects?.length > 0 && (
                <div className="hs-text-muted">
                  Projects: {parsedDraft.projects.map((p) => p.title).filter(Boolean).join(' · ')}
                </div>
              )}
              {parsedDraft.certifications?.length > 0 && (
                <div className="hs-text-muted">
                  Certifications: {parsedDraft.certifications.map((c) => c.name).filter(Boolean).join(' · ')}
                </div>
              )}
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="hs-btn-outline"
                onClick={() => setParsedModalOpen(false)}
              >
                Skip Autofill
              </button>
              <button
                type="button"
                className="hs-btn-primary"
                disabled={saving}
                onClick={handleConfirmAutofill}
              >
                {saving ? 'Applying...' : 'Confirm & Save to Profile'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmDeactivate}
        title="Deactivate Your Account?"
        message="Your account will be deactivated and your applications hidden until you sign back in to reactivate your account."
        confirmLabel="Deactivate"
        onConfirm={handleDeactivate}
        onCancel={() => setConfirmDeactivate(false)}
      />
    </DashboardLayout>
  );
};

export default CandidateProfilePage;
