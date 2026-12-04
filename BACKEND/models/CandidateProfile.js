const mongoose = require('mongoose');

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    fieldOfStudy: { type: String, trim: true, default: '' },
    startYear: { type: String, trim: true, default: '' },
    endYear: { type: String, trim: true, default: '' },
    grade: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    location: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    current: { type: Boolean, default: false },
    description: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    issuer: { type: String, trim: true, default: '' },
    issueDate: { type: String, trim: true, default: '' },
    credentialUrl: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    technologies: [{ type: String, trim: true }],
    link: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const achievementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    date: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const candidateProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    headline: {
      type: String,
      trim: true,
      default: '',
      maxlength: 160,
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    totalExperienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },
    profilePicture: {
      type: String,
      default: '',
    },
    education: [educationSchema],
    skills: [
      {
        type: String,
        trim: true,
      },
    ],
    experience: [experienceSchema],
    certifications: [certificationSchema],
    projects: [projectSchema],
    achievements: [achievementSchema],
    resume: {
      url: { type: String, default: '' },
      originalName: { type: String, default: '' },
      fileName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      storageProvider: { type: String, default: 'local' },
      uploadedAt: { type: Date },
    },
    profileLinks: {
      linkedin: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      portfolio: { type: String, trim: true, default: '' },
    },
    profileCompletion: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Calculate profile completion percentage across key sections
 * so candidates get clear, honest progress feedback.
 */
candidateProfileSchema.methods.calculateCompletion = function calculateCompletion() {
  const checks = [
    Boolean(this.headline && this.headline.trim().length > 0),
    Boolean(this.bio && this.bio.trim().length > 0),
    Boolean(this.phone && this.phone.trim().length > 0),
    Boolean(this.location && this.location.trim().length > 0),
    Boolean(this.profilePicture),
    Array.isArray(this.skills) && this.skills.length >= 3,
    Array.isArray(this.education) && this.education.length > 0,
    Array.isArray(this.experience) && this.experience.length > 0,
    Array.isArray(this.projects) && this.projects.length > 0,
    Boolean(this.resume && this.resume.url),
    Boolean(
      this.profileLinks &&
        (this.profileLinks.linkedin || this.profileLinks.github || this.profileLinks.portfolio)
    ),
    (Array.isArray(this.certifications) && this.certifications.length > 0) ||
      (Array.isArray(this.achievements) && this.achievements.length > 0),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
};

candidateProfileSchema.pre('save', function updateCompletion(next) {
  this.profileCompletion = this.calculateCompletion();
  next();
});

candidateProfileSchema.index({ skills: 1 });
candidateProfileSchema.index({ location: 1 });

module.exports = mongoose.model('CandidateProfile', candidateProfileSchema);
