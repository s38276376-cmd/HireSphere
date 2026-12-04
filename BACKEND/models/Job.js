const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: [140, 'Job title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      maxlength: [8000, 'Job description cannot exceed 8000 characters'],
    },
    responsibilities: [
      {
        type: String,
        trim: true,
      },
    ],
    qualifications: [
      {
        type: String,
        trim: true,
      },
    ],
    jobType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Internship', 'Contract'],
      required: true,
      default: 'Full-time',
      index: true,
    },
    workMode: {
      type: String,
      enum: ['Remote', 'On-site', 'Hybrid'],
      default: 'Hybrid',
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      index: true,
    },
    experienceLevel: {
      type: String,
      enum: ['Entry Level', 'Mid Level', 'Senior Level', 'Lead / Manager'],
      required: true,
      default: 'Mid Level',
      index: true,
    },
    experienceMinYears: {
      type: Number,
      min: 0,
      max: 40,
      default: 0,
    },
    experienceMaxYears: {
      type: Number,
      min: 0,
      max: 40,
      default: 5,
    },
    salaryMin: {
      type: Number,
      min: 0,
      default: 0,
    },
    salaryMax: {
      type: Number,
      min: 0,
      default: 0,
    },
    salaryCurrency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    salaryDisplay: {
      type: String,
      trim: true,
      default: '',
    },
    requiredSkills: [
      {
        type: String,
        trim: true,
      },
    ],
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
      index: true,
    },
    vacancyCount: {
      type: Number,
      min: [1, 'Vacancy count must be at least 1'],
      default: 1,
    },
    status: {
      type: String,
      enum: ['Draft', 'Pending Approval', 'Active', 'Closed', 'Rejected'],
      default: 'Active',
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    isDemoListing: {
      type: Boolean,
      default: false,
      index: true,
    },
    applicationsCount: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    moderationNotes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({ title: 'text', description: 'text', requiredSkills: 'text', location: 'text' });
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ salaryMin: 1, salaryMax: 1 });
jobSchema.index({ requiredSkills: 1 });

module.exports = mongoose.model('Job', jobSchema);
