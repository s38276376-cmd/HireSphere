const mongoose = require('mongoose');
const { ALL_APPLICATION_STAGES } = require('../config/applicationStages');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ALL_APPLICATION_STAGES,
      required: true,
    },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const recruiterNoteSchema = new mongoose.Schema(
  {
    note: { type: String, required: true, trim: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    resume: {
      url: { type: String, required: true },
      originalName: { type: String, default: 'Resume.pdf' },
      fileName: { type: String, default: '' },
    },
    coverLetter: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    status: {
      type: String,
      enum: ALL_APPLICATION_STAGES,
      default: 'Applied',
      index: true,
    },
    withdrawnAt: {
      type: Date,
    },
    withdrawalReason: {
      type: String,
      trim: true,
      default: '',
    },
    statusHistory: [statusHistorySchema],
    recruiterNotes: [recruiterNoteSchema],
    recruiterFeedback: {
      type: String,
      trim: true,
      default: '',
    },
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    matchedSkills: [{ type: String, trim: true }],
    missingSkills: [{ type: String, trim: true }],
    offerDetails: {
      salary: { type: String, trim: true, default: '' },
      joiningDate: { type: String, trim: true, default: '' },
      employmentType: { type: String, trim: true, default: 'Full-time' },
      notes: { type: String, trim: true, default: '' },
      issuedAt: { type: Date },
      issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    appliedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate applications for the same job by the same candidate
applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });
applicationSchema.index({ companyId: 1, status: 1, appliedAt: -1 });

applicationSchema.pre('save', function updateLastUpdated(next) {
  this.lastUpdated = new Date();
  next();
});

module.exports = mongoose.model('Application', applicationSchema);
