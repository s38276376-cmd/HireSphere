export const ACTIVE_APPLICATION_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Aptitude Round',
  'Technical Round',
  'Interview Scheduled',
  'Selected',
];

export const TERMINAL_APPLICATION_STAGES = ['Rejected', 'Withdrawn'];

export const ALL_APPLICATION_STAGES = [
  ...ACTIVE_APPLICATION_STAGES,
  ...TERMINAL_APPLICATION_STAGES,
];

export const RECRUITER_SETTABLE_STATUSES = [...ACTIVE_APPLICATION_STAGES, 'Rejected'];

export const WITHDRAWABLE_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Aptitude Round',
  'Technical Round',
];

export const STAGE_PROGRESS_PCT = {
  Applied: 15,
  'Under Review': 30,
  Shortlisted: 45,
  'Aptitude Round': 60,
  'Technical Round': 75,
  'Interview Scheduled': 88,
  Selected: 100,
  Rejected: 100,
  Withdrawn: 100,
};

export const canWithdrawApplication = (status) => WITHDRAWABLE_STAGES.includes(status);
