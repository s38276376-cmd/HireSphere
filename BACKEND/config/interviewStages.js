const { ApiError } = require('../middleware/errorMiddleware');

const INTERVIEW_STAGES = [
  'Aptitude Evaluation',
  'Technical Interview',
  'HR Interview',
];

const STAGE_RUBRICS = {
  'Aptitude Evaluation': [
    { key: 'quantitativeReasoning', label: 'Quantitative Reasoning', max: 30 },
    { key: 'logicalReasoning', label: 'Logical Reasoning', max: 30 },
    { key: 'verbalComprehension', label: 'Verbal Comprehension', max: 20 },
    { key: 'dataInterpretation', label: 'Data Interpretation', max: 20 },
  ],
  'Technical Interview': [
    { key: 'technicalKnowledge', label: 'Technical Knowledge', max: 30 },
    { key: 'problemSolving', label: 'Problem Solving', max: 25 },
    { key: 'practicalSkills', label: 'Practical Skills', max: 25 },
    { key: 'communication', label: 'Communication', max: 20 },
  ],
  'HR Interview': [
    { key: 'culturalAlignment', label: 'Cultural Alignment', max: 30 },
    { key: 'ownershipAccountability', label: 'Ownership & Accountability', max: 25 },
    { key: 'careerMotivation', label: 'Career Motivation', max: 25 },
    { key: 'communicationPresence', label: 'Communication & Presence', max: 20 },
  ],
};

const RECOMMENDATIONS = ['Strong Hire', 'Hire', 'Hold', 'No Hire'];

const resolveStageName = (value = '') => {
  const normalized = String(value || '').trim();
  if (INTERVIEW_STAGES.includes(normalized)) return normalized;
  const lower = normalized.toLowerCase();
  if (lower.includes('hr')) return 'HR Interview';
  if (lower.includes('tech')) return 'Technical Interview';
  if (lower.includes('aptitude')) return 'Aptitude Evaluation';
  return 'Aptitude Evaluation';
};

const validateStageRatings = (stage, rawRatings) => {
  const rubric = STAGE_RUBRICS[stage];
  if (!rubric) {
    throw new ApiError(400, `Unsupported interview stage: ${stage}`);
  }
  if (!rawRatings || typeof rawRatings !== 'object') {
    throw new ApiError(400, 'Evaluation rubric ratings are required');
  }

  const sanitizedRatings = {};
  let totalScore = 0;

  for (const criterion of rubric) {
    const rawValue = rawRatings[criterion.key];
    if (rawValue === undefined || rawValue === null || rawValue === '') {
      throw new ApiError(400, `${criterion.label} score is required`);
    }
    const numeric = Number(rawValue);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > criterion.max) {
      throw new ApiError(
        400,
        `${criterion.label} must be between 0 and ${criterion.max}`
      );
    }
    sanitizedRatings[criterion.key] = numeric;
    totalScore += numeric;
  }

  return { sanitizedRatings, totalScore };
};

module.exports = {
  INTERVIEW_STAGES,
  STAGE_RUBRICS,
  RECOMMENDATIONS,
  resolveStageName,
  validateStageRatings,
};
