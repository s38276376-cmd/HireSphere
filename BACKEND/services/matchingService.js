/**
 * Transparent skill matching utility.
 * Compares candidate skills against required job skills without using black-box scoring.
 */
const calculateSkillMatch = (candidateSkills = [], requiredSkills = []) => {
  const cleanRequired = [...new Set(requiredSkills.map((s) => String(s).trim()).filter(Boolean))];
  if (cleanRequired.length === 0) {
    return {
      matchScore: 100,
      matchedSkills: [],
      missingSkills: [],
    };
  }

  const normalizedCandidate = new Set(
    candidateSkills.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
  );

  const matchedSkills = [];
  const missingSkills = [];

  cleanRequired.forEach((reqSkill) => {
    const lower = reqSkill.toLowerCase();
    const isMatched =
      normalizedCandidate.has(lower) ||
      Array.from(normalizedCandidate).some(
        (candSkill) => candSkill.includes(lower) || lower.includes(candSkill)
      );

    if (isMatched) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  });

  const matchScore = Math.round((matchedSkills.length / cleanRequired.length) * 100);

  return {
    matchScore,
    matchedSkills,
    missingSkills,
  };
};

module.exports = { calculateSkillMatch };
