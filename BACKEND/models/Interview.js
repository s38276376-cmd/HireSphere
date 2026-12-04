const mongoose = require('mongoose');
const { INTERVIEW_STAGES } = require('../config/interviewStages');

const interviewSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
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
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    interviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    interviewerName: {
      type: String,
      trim: true,
      default: '',
    },
    interviewerEmail: {
      type: String,
      trim: true,
      default: '',
    },
    stage: {
      type: String,
      enum: INTERVIEW_STAGES,
      default: 'Aptitude Evaluation',
      index: true,
    },
    round: {
      type: String,
      required: [true, 'Interview round is required'],
      trim: true,
      default: 'Aptitude Evaluation',
    },
    date: {
      type: Date,
      required: [true, 'Interview date is required'],
      index: true,
    },
    time: {
      type: String,
      required: [true, 'Interview time is required'],
      trim: true,
    },
    durationMinutes: {
      type: Number,
      default: 45,
      min: 15,
      max: 240,
    },
    interviewType: {
      type: String,
      enum: ['Video', 'Phone', 'In-Person', 'Technical Panel'],
      required: true,
      default: 'Video',
    },
    meetingLink: {
      type: String,
      trim: true,
      default: '',
    },
    googleEventId: {
      type: String,
      trim: true,
      default: '',
    },
    conferenceRequestId: {
      type: String,
      trim: true,
      default: '',
    },
    meetingStatus: {
      type: String,
      enum: [
        'Meet Link Ready',
        'Conference Pending',
        'Pending Connection',
        'Invalid Link',
        'In-Person',
        'Phone',
        'Cancelled',
      ],
      default: 'Pending Connection',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Rescheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled',
      index: true,
    },
    calendarEventUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

interviewSchema.index({ candidateId: 1, date: 1 });
interviewSchema.index({ recruiterId: 1, date: 1 });

module.exports = mongoose.model('Interview', interviewSchema);
