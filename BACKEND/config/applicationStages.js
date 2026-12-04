/**
 * Authoritative HireSphere application pipeline stage definitions.
 * Active hiring stages are explicit and discrete (no auto-advancing).
 */
const ACTIVE_APPLICATION_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Aptitude Round',
  'Technical Round',
  'Interview Scheduled',
  'Selected',
];

const TERMINAL_APPLICATION_STAGES = ['Rejected', 'Withdrawn'];

const ALL_APPLICATION_STAGES = [
  ...ACTIVE_APPLICATION_STAGES,
  ...TERMINAL_APPLICATION_STAGES,
];

const RECRUITER_SETTABLE_STATUSES = [...ACTIVE_APPLICATION_STAGES, 'Rejected'];

const WITHDRAWABLE_STAGES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Aptitude Round',
  'Technical Round',
];

module.exports = {
  ACTIVE_APPLICATION_STAGES,
  TERMINAL_APPLICATION_STAGES,
  ALL_APPLICATION_STAGES,
  RECRUITER_SETTABLE_STATUSES,
  WITHDRAWABLE_STAGES,
};
