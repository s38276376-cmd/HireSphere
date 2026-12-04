const fs = require('fs');
const pdfParse = require('pdf-parse');

/**
 * Comprehensive PDF Resume Parser Service
 * Extracts structured candidate details covering ALL CandidateProfile fields:
 * - name, email, phone, location, headline, bio, totalExperienceYears
 * - skills, education, experience, projects, certifications, achievements
 * - profileLinks (linkedin, github, portfolio)
 */

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'SQL',
  'React', 'React.js', 'Next.js', 'Vue.js', 'Angular', 'Redux', 'Redux Toolkit', 'HTML5', 'HTML', 'CSS3', 'CSS',
  'Bootstrap', 'Tailwind CSS', 'Sass', 'Node.js', 'Express.js', 'Express', 'NestJS', 'Django', 'Flask', 'Spring Boot',
  'GraphQL', 'REST API', 'Socket.IO', 'MongoDB', 'Mongoose', 'PostgreSQL', 'MySQL', 'Redis', 'Firebase', 'Supabase',
  'AWS', 'Azure', 'Google Cloud', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Git', 'GitHub', 'Linux', 'Nginx',
  'Figma', 'UI/UX', 'Adobe XD', 'Wireframing', 'Prototyping', 'Design Systems',
  'Jest', 'Cypress', 'Playwright', 'Postman', 'Machine Learning', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy',
  'Data Analysis', 'Power BI', 'Tableau', 'Agile', 'Scrum', 'Jira', 'Product Management', 'Vite', 'Webpack',
];

const SECTION_HEADERS = {
  summary: /^(summary|professional summary|about|about me|profile|objective|career objective)$/i,
  skills: /^(skills|technical skills|core competencies|technologies|tech stack|tools & technologies)$/i,
  experience: /^(experience|work experience|employment|professional experience|internship|internships)$/i,
  education: /^(education|academic background|qualifications|academic qualifications)$/i,
  projects: /^(projects|personal projects|key projects|academic projects)$/i,
  certifications: /^(certifications|certificates|licenses & certifications|courses)$/i,
  achievements: /^(achievements|awards|honors|honors & awards|accomplishments)$/i,
};

const cleanLine = (line) => line.replace(/[•●▪◦]/g, '').replace(/\s+/g, ' ').trim();

const detectSection = (line) => {
  const normalized = line.replace(/[:\-_]+$/, '').trim();
  for (const [key, regex] of Object.entries(SECTION_HEADERS)) {
    if (regex.test(normalized)) {
      return key;
    }
  }
  return null;
};

const splitIntoSections = (lines) => {
  const sections = {
    header: [],
    summary: [],
    skills: [],
    experience: [],
    education: [],
    projects: [],
    certifications: [],
    achievements: [],
  };

  let current = 'header';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const matchedSection = detectSection(line);
    if (matchedSection) {
      current = matchedSection;
    } else {
      sections[current].push(line);
    }
  }
  return sections;
};

const extractContactAndLinks = (text, headerLines) => {
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4}/);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);

  const allUrls = text.match(/https?:\/\/[^\s,)]+/gi) || [];
  const portfolioUrl =
    allUrls.find((u) => !/linkedin\.com|github\.com/i.test(u)) || '';

  const normalizeUrl = (u) => {
    if (!u) return '';
    return u.startsWith('http') ? u : `https://${u}`;
  };

  let name = '';
  let headline = '';
  let location = '';

  const candidateHeader = headerLines
    .map(cleanLine)
    .filter((l) => l.length > 1 && !/@/.test(l) && !/https?:\/\//i.test(l));

  if (candidateHeader.length > 0) {
    const first = candidateHeader[0];
    if (first.split(' ').length <= 5 && !/\d{4}/.test(first)) {
      name = first;
    }
  }

  for (const rawHeaderLine of headerLines.map(cleanLine)) {
    const labeledLoc = rawHeaderLine.match(/location[:\s]+([A-Za-z\s,]+?)(?:\||$)/i);
    if (!location && labeledLoc) {
      location = labeledLoc[1].trim();
    }
    const cityCountryMatch = rawHeaderLine.match(
      /\b([A-Z][a-zA-Z\s]{1,24},\s*(?:India|Karnataka|Maharashtra|Delhi|Telangana|Tamil Nadu|USA|UK|Remote|[A-Z]{2,}))\b/
    );
    if (!location && cityCountryMatch) {
      location = cityCountryMatch[1].trim();
    }
  }

  for (const line of candidateHeader.slice(1, 6)) {
    if (!headline && line.length <= 90 && !/\d{5}/.test(line) && !/phone|email|location/i.test(line)) {
      headline = line;
    }
    const locMatch = line.match(/([A-Z][a-zA-Z\s]+,\s*[A-Z][a-zA-Z\s]+)/);
    if (!location && locMatch) {
      location = locMatch[1].trim();
    }
  }

  return {
    name,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    location,
    headline,
    profileLinks: {
      linkedin: normalizeUrl(linkedinMatch ? linkedinMatch[0] : ''),
      github: normalizeUrl(githubMatch ? githubMatch[0] : ''),
      portfolio: portfolioUrl,
    },
  };
};

const extractSkills = (fullText, skillLines) => {
  const found = new Set();
  const escapedText = fullText;

  KNOWN_SKILLS.forEach((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i');
    if (regex.test(escapedText)) {
      found.add(skill);
    }
  });

  // Also capture comma/pipe separated tokens explicitly listed under Skills
  skillLines.forEach((line) => {
    const cleaned = line.replace(/^[A-Za-z\s&]+:\s*/, '');
    cleaned
      .split(/[,|/]/)
      .map((s) => cleanLine(s))
      .filter((s) => s.length >= 2 && s.length <= 32 && !/\d{4}/.test(s))
      .forEach((token) => found.add(token));
  });

  return Array.from(found).slice(0, 35);
};

const extractEducation = (eduLines) => {
  const items = [];
  let current = null;

  const degreeKeywords = /(B\.?Tech|M\.?Tech|B\.?E\.?|B\.?Sc|M\.?Sc|BCA|MCA|MBA|B\.?A\.?|M\.?A\.?|Bachelor|Master|Ph\.?D|Diploma|High School|Secondary)/i;
  const yearRangeRegex = /(19\d{2}|20\d{2})\s*[-–—to]+\s*(19\d{2}|20\d{2}|Present|Expected)/i;
  const singleYearRegex = /(19\d{2}|20\d{2})/;

  eduLines.forEach((raw) => {
    const line = cleanLine(raw);
    if (!line) return;

    const rangeMatch = line.match(yearRangeRegex);
    const singleYear = line.match(singleYearRegex);
    const gradeMatch = line.match(/(?:CGPA|GPA|Percentage|Grade)[:\s]*([0-9.]+%?)/i);

    if (degreeKeywords.test(line) || /university|institute|college|school|academy/i.test(line)) {
      if (!current || (current.degree && current.institution)) {
        if (current) items.push(current);
        current = {
          institution: '',
          degree: '',
          fieldOfStudy: '',
          startYear: '',
          endYear: '',
          grade: '',
        };
      }

      if (degreeKeywords.test(line) && !current.degree) {
        current.degree = line.replace(yearRangeRegex, '').trim();
      } else if (!current.institution) {
        current.institution = line.replace(yearRangeRegex, '').trim();
      }
    } else if (current && !current.institution) {
      current.institution = line.replace(yearRangeRegex, '').trim();
    } else if (current && gradeMatch) {
      current.grade = gradeMatch[1];
    }

    if (current) {
      if (rangeMatch) {
        current.startYear = rangeMatch[1];
        current.endYear = rangeMatch[2];
      } else if (singleYear && !current.endYear) {
        current.endYear = singleYear[1];
      }
      if (gradeMatch && !current.grade) {
        current.grade = gradeMatch[1];
      }
    }
  });

  if (current && (current.degree || current.institution)) {
    items.push(current);
  }

  return items.map((ed) => ({
    institution: ed.institution || 'University / Institution',
    degree: ed.degree || 'Degree',
    fieldOfStudy: ed.fieldOfStudy || '',
    startYear: ed.startYear || '',
    endYear: ed.endYear || '',
    grade: ed.grade || '',
  }));
};

const extractExperience = (expLines) => {
  const items = [];
  let current = null;

  const datePattern =
    /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\s*[-–—to]+\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4}|Present|Current)/i;

  expLines.forEach((raw) => {
    const isBullet = /^[•●▪\-*]/.test(raw.trim());
    const line = cleanLine(raw);
    if (!line) return;

    const dateMatch = line.match(datePattern);

    if (!isBullet && (dateMatch || /\s[-|@]\s/.test(line) || /engineer|developer|designer|intern|manager|analyst|lead|architect/i.test(line))) {
      if (current && (current.title || current.company)) {
        items.push(current);
      }
      const withoutDate = line.replace(datePattern, '').replace(/[()]/g, '').trim();
      const parts = withoutDate.split(/\s[-–|@]\s|,\s*/).map((p) => p.trim()).filter(Boolean);

      current = {
        title: parts[0] || withoutDate || 'Role',
        company: parts[1] || '',
        location: parts[2] || '',
        startDate: dateMatch ? dateMatch[1] : '',
        endDate: dateMatch ? dateMatch[2] : '',
        current: dateMatch ? /present|current/i.test(dateMatch[2]) : false,
        description: '',
      };
    } else if (current) {
      if (!current.company && !isBullet && line.length < 60) {
        current.company = line;
      } else {
        current.description = current.description
          ? `${current.description}\n${line}`
          : line;
      }
    }
  });

  if (current && (current.title || current.company)) {
    items.push(current);
  }

  return items.map((exp) => ({
    ...exp,
    company: exp.company || 'Organization',
    title: exp.title || 'Specialist',
  }));
};

const extractProjects = (projLines) => {
  const items = [];
  let current = null;

  projLines.forEach((raw) => {
    const isBullet = /^[•●▪\-*]/.test(raw.trim());
    const line = cleanLine(raw);
    if (!line) return;

    const urlMatch = line.match(/https?:\/\/[^\s]+/i);

    if (!isBullet && line.length <= 95 && (!current || current.description)) {
      if (current) items.push(current);
      const [titlePart, techPart] = line.split(/\s*[|–-]\s*/);
      const matchedTechs = KNOWN_SKILLS.filter((skill) =>
        new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(line)
      );

      current = {
        title: (titlePart || line).replace(/https?:\/\/[^\s]+/gi, '').trim(),
        description: '',
        technologies: techPart
          ? techPart.split(',').map((t) => t.trim()).filter(Boolean)
          : matchedTechs,
        link: urlMatch ? urlMatch[0] : '',
      };
    } else if (current) {
      if (urlMatch && !current.link) current.link = urlMatch[0];
      current.description = current.description
        ? `${current.description} ${line}`
        : line;
      if (current.technologies.length === 0) {
        current.technologies = KNOWN_SKILLS.filter((skill) =>
          new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(line)
        );
      }
    }
  });

  if (current && current.title) items.push(current);
  return items;
};

const extractCertifications = (certLines) => {
  return certLines
    .map(cleanLine)
    .filter((l) => l.length > 3)
    .slice(0, 10)
    .map((line) => {
      const yearMatch = line.match(/(19\d{2}|20\d{2})/);
      const urlMatch = line.match(/https?:\/\/[^\s]+/i);
      const cleaned = line
        .replace(/https?:\/\/[^\s]+/gi, '')
        .replace(/(19\d{2}|20\d{2})/, '')
        .trim();
      const [name, issuer] = cleaned.split(/\s[-–|,]\s/);
      return {
        name: (name || cleaned).trim(),
        issuer: (issuer || '').trim(),
        issueDate: yearMatch ? yearMatch[1] : '',
        credentialUrl: urlMatch ? urlMatch[0] : '',
      };
    });
};

const extractAchievements = (achLines) => {
  return achLines
    .map(cleanLine)
    .filter((l) => l.length > 3)
    .slice(0, 10)
    .map((line) => {
      const yearMatch = line.match(/(19\d{2}|20\d{2})/);
      return {
        title: line.slice(0, 90),
        description: line.length > 90 ? line : '',
        date: yearMatch ? yearMatch[1] : '',
      };
    });
};

const estimateExperienceYears = (text, experienceList) => {
  const explicitMatch = text.match(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience/i);
  if (explicitMatch) {
    return Math.min(40, Math.round(parseFloat(explicitMatch[1])));
  }

  let totalMonths = 0;
  const currentYear = new Date().getFullYear();
  experienceList.forEach((exp) => {
    const startYearMatch = String(exp.startDate || '').match(/\d{4}/);
    const endYearMatch = String(exp.endDate || '').match(/\d{4}/);
    if (startYearMatch) {
      const startY = parseInt(startYearMatch[0], 10);
      const endY = exp.current ? currentYear : endYearMatch ? parseInt(endYearMatch[0], 10) : startY;
      if (endY >= startY) {
        totalMonths += Math.max(6, (endY - startY) * 12);
      }
    }
  });

  return Math.min(40, Math.round(totalMonths / 12));
};

const parseResumeFromFile = async (filePath) => {
  const buffer = await fs.promises.readFile(filePath);
  // Copy into a zero-offset Uint8Array because pdf-parse's internal pdf.js
  // ignores Buffer.byteOffset when reading small pooled Node buffers.
  const parsed = await pdfParse(new Uint8Array(buffer));
  const rawText = parsed.text || '';
  const lines = rawText.split(/\r?\n/);

  const sections = splitIntoSections(lines);
  const contact = extractContactAndLinks(rawText, sections.header);
  const skills = extractSkills(rawText, sections.skills);
  const education = extractEducation(sections.education);
  const experience = extractExperience(sections.experience);
  const projects = extractProjects(sections.projects);
  const certifications = extractCertifications(sections.certifications);
  const achievements = extractAchievements(sections.achievements);
  const bioLines = sections.summary.length > 0 ? sections.summary : [];
  const bio = bioLines.map(cleanLine).join(' ').slice(0, 1500);
  const totalExperienceYears = estimateExperienceYears(rawText, experience);

  return {
    name: contact.name,
    email: contact.email,
    phone: contact.phone,
    location: contact.location,
    headline: contact.headline || (experience[0] ? experience[0].title : ''),
    bio: bio || (experience[0] ? `${contact.headline || experience[0].title} experienced in ${(skills || []).slice(0, 5).join(', ')}.`.trim() : ''),
    totalExperienceYears,
    skills,
    education,
    experience,
    projects,
    certifications,
    achievements,
    profileLinks: contact.profileLinks,
    rawTextPreview: rawText.slice(0, 600),
  };
};

module.exports = { parseResumeFromFile };
