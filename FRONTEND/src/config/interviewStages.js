export const INTERVIEW_STAGES = [
  'Aptitude Evaluation',
  'Technical Interview',
  'HR Interview',
];

export const STAGE_RUBRICS = {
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

export const RECOMMENDATIONS = ['Strong Hire', 'Hire', 'Hold', 'No Hire'];

export const resolveStageName = (value = '') => {
  const normalized = String(value || '').trim();
  if (INTERVIEW_STAGES.includes(normalized)) return normalized;
  const lower = normalized.toLowerCase();
  if (lower.includes('hr')) return 'HR Interview';
  if (lower.includes('tech')) return 'Technical Interview';
  if (lower.includes('aptitude')) return 'Aptitude Evaluation';
  return 'Aptitude Evaluation';
};

export const buildDefaultRatings = (stage) => {
  const rubric = STAGE_RUBRICS[stage] || STAGE_RUBRICS['Aptitude Evaluation'];
  const ratings = {};
  rubric.forEach((criterion) => {
    ratings[criterion.key] = Math.round(criterion.max * 0.8);
  });
  return ratings;
};

export const getStageProgressSummary = (interviews = []) => {
  const nonCancelled = interviews.filter((iv) => iv.status !== 'Cancelled');

  const stageEntries = INTERVIEW_STAGES.map((stage, index) => {
    const iv = nonCancelled.find((item) => (item.stage || resolveStageName(item.round)) === stage) || null;
    const feedback = iv?.feedback || null;
    const completed = Boolean(iv && iv.status === 'Completed' && feedback);
    const active = Boolean(iv && iv.status !== 'Completed');
    return { index, stage, interview: iv, feedback, completed, active };
  });

  const activeEntry = stageEntries.find((entry) => entry.active) || null;
  const allCompleted = stageEntries.every((entry) => entry.completed);

  let nextUnlockedStage = null;
  if (!activeEntry && !allCompleted) {
    for (let i = 0; i < stageEntries.length; i += 1) {
      const entry = stageEntries[i];
      if (!entry.interview && (i === 0 || stageEntries[i - 1].completed)) {
        nextUnlockedStage = entry.stage;
        break;
      }
    }
  }

  let overallStatus = 'Completed';
  if (!allCompleted) {
    const firstIncomplete = stageEntries.find((entry) => !entry.completed);
    overallStatus = `${firstIncomplete.stage} Pending`;
  }

  return {
    stageEntries,
    activeInterview: activeEntry?.interview || null,
    nextUnlockedStage,
    allCompleted,
    overallStatus,
  };
};
