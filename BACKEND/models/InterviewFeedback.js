const mongoose = require('mongoose');
const { INTERVIEW_STAGES, RECOMMENDATIONS } = require('../config/interviewStages');

const interviewFeedbackSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    interviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    evaluatorName: {
      type: String,
      trim: true,
      default: '',
    },
    stage: {
      type: String,
      enum: INTERVIEW_STAGES,
      required: true,
      default: 'Aptitude Evaluation',
      index: true,
    },
    ratings: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    totalScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    comments: {
      type: String,
      trim: true,
      required: [true, 'Evaluation comments are required'],
      maxlength: 2500,
    },
    recommendation: {
      type: String,
      validate: {
        validator(val) {
          if (val === null || val === undefined || val === '') return true;
          return RECOMMENDATIONS.includes(val);
        },
        message: 'Invalid recommendation value',
      },
      default: null,
    },
    finalDecision: {
      type: String,
      enum: ['Pending', 'Selected', 'Rejected', 'Next Round'],
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

interviewFeedbackSchema.pre('validate', function computeTotalScore(next) {
  if (this.ratings && typeof this.ratings === 'object') {
    const sum = Object.values(this.ratings).reduce(
      (acc, val) => acc + (Number.isFinite(Number(val)) ? Number(val) : 0),
      0
    );
    this.totalScore = Math.min(100, Math.max(0, sum));
  }
  if (this.stage !== 'HR Interview') {
    this.recommendation = null;
  }
  next();
});

interviewFeedbackSchema.index({ interviewId: 1, interviewerId: 1 });

module.exports = mongoose.model('InterviewFeedback', interviewFeedbackSchema);
