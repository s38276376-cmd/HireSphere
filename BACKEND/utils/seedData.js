require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const connectDB = require('../config/db');
const { ensureUploadDirs, UPLOAD_ROOT } = require('../config/storage');
const FEATURED_COMPANIES = require('../config/featuredCompanies');
const User = require('../models/User');
const Company = require('../models/Company');
const CandidateProfile = require('../models/CandidateProfile');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const InterviewFeedback = require('../models/InterviewFeedback');
const SavedJob = require('../models/SavedJob');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const createSampleResumePdf = (fileName, candidateName, email) => {
  return new Promise((resolve, reject) => {
    const filePath = path.join(UPLOAD_ROOT, 'resumes', fileName);
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);
    doc.fontSize(20).text(candidateName);
    doc.fontSize(11).text('Frontend & Full-Stack Software Engineer');
    doc.text(`${email} | +91 98765 43210 | Bengaluru, India`);
    doc.text('https://linkedin.com/in/simrantiwana | https://github.com/simrantiwana');
    doc.moveDown().fontSize(14).text('Summary');
    doc
      .fontSize(10)
      .text(
        'Product-minded React and Node.js developer with 3 years of experience building scalable SaaS platforms and modern ATS workflows.'
      );
    doc.moveDown().fontSize(14).text('Skills');
    doc
      .fontSize(10)
      .text(
        'React, JavaScript, Node.js, Express, MongoDB, Redux Toolkit, Bootstrap, REST API, Git, Figma'
      );
    doc.moveDown().fontSize(14).text('Experience');
    doc.fontSize(10).text('Software Engineer - CloudPulse Technologies (Jan 2024 - Present)');
    doc.text('Built responsive React dashboards and RESTful Node.js microservices.');
    doc.moveDown().fontSize(14).text('Education');
    doc
      .fontSize(10)
      .text('B.Tech in Computer Science - National Institute of Technology (2020 - 2024) CGPA: 8.9');
    doc.moveDown().fontSize(14).text('Projects');
    doc.fontSize(10).text('HireSphere ATS - MERN Stack Recruitment Portal');
    doc.text('Designed candidate pipelines, resume parsing, and interview evaluation workflows.');
    doc.moveDown().fontSize(14).text('Certifications');
    doc.fontSize(10).text('AWS Certified Cloud Practitioner - Amazon Web Services (2025)');
    doc.end();
    stream.on('finish', () => resolve(`/uploads/resumes/${fileName}`));
    stream.on('error', reject);
  });
};

const seedDatabase = async () => {
  await connectDB();
  ensureUploadDirs();

  const existingDemo = await User.findOne({ email: '@hiresadminphere.com' });
  if (existingDemo) {
    console.log('Demo accounts already exist. Skipping duplicate seed.');
    await mongoose.connection.close();
    return;
  }

  const passwordHash = await bcrypt.hash('Password@123', 10);

  const [admin, recruiter1, recruiter2, recruiter3, candidate1, candidate2] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'admin@hiresphere.com',
      passwordHash,
      role: 'admin',
      status: 'active',
      phone: '+91 98100 11223',
    },
    {
      name: 'Priya Nair (Employer)',
      email: 'recruiter@demo.hiresphere.com',
      passwordHash,
      role: 'recruiter',
      status: 'active',
      phone: '+91 98200 22334',
    },
    {
      name: 'Rohan Kapoor ( Employer)',
      email: 'talent@demo.hiresphere.com',
      passwordHash,
      role: 'recruiter',
      status: 'active',
      phone: '+91 98300 33445',
    },
    {
      name: 'Elena Vance (Employer)',
      email: 'hiring@demo.hiresphere.com',
      passwordHash,
      role: 'recruiter',
      status: 'active',
      phone: '+91 98400 44556',
    },
    {
      name: 'Simran Tiwana',
      email: 'simran@hiresphere.com',
      passwordHash,
      role: 'candidate',
      status: 'active',
      phone: '+91 98765 43210',
    },
    {
      name: 'Kabir Sharma',
      email: 'kabir@hiresphere.com',
      passwordHash,
      role: 'candidate',
      status: 'active',
      phone: '+91 98765 11223',
    },
  ]);

  const bySlug = new Map(FEATURED_COMPANIES.map((c) => [c.slug, c]));

  const buildFeaturedCompanyDoc = (slug, recruiterId = undefined) => {
    const data = bySlug.get(slug);
    return {
      name: data.name,
      slug: data.slug,
      legalName: data.legalName,
      description: data.description,
      website: data.website,
      careersUrl: data.careersUrl,
      industry: data.industry,
      location: data.location,
      size: data.size,
      foundedYear: data.foundedYear,
      products: data.products,
      sources: data.sources,
      isCuratedProfile: true,
      isDemoRecord: false,
      verificationStatus: 'pending',
      verificationNotes:
        'Featured company profile; not a verified third-party HireSphere employer account.',
      ...(recruiterId ? { recruiterId } : {}),
    };
  };

  // Seed the seven featured companies from centralised config (all kept distinct from verified employers)
  const [
    capillaryCompany,
    finboxCompany,
    porterCompany,
  ] = await Company.create([
    buildFeaturedCompanyDoc('capillary-technologies', recruiter1._id),
    buildFeaturedCompanyDoc('finbox', recruiter2._id),
    buildFeaturedCompanyDoc('porter', recruiter3._id),
    buildFeaturedCompanyDoc('pine-labs'),
    buildFeaturedCompanyDoc('persistent'),
    buildFeaturedCompanyDoc('asm-technologies'),
    buildFeaturedCompanyDoc('newgen-software-technologies'),
  ]);

  const resumeUrl1 = await createSampleResumePdf(
    'Simran_Tiwana_Resume.pdf',
    'Simran Tiwana',
    'simran@hiresphere.com'
  );
  const resumeUrl2 = await createSampleResumePdf(
    'Kabir_Sharma_Resume.pdf',
    'Kabir Sharma',
    'kabir@hiresphere.com'
  );

  await CandidateProfile.create([
    {
      userId: candidate1._id,
      headline: 'Frontend & Full-Stack MERN Developer',
      bio: 'Passionate software engineer focused on building editorial web experiences, clean React architectures, and scalable Express + MongoDB APIs.',
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      totalExperienceYears: 3,
      skills: [
        'React',
        'JavaScript',
        'Redux Toolkit',
        'Node.js',
        'Express.js',
        'MongoDB',
        'Bootstrap',
        'CSS3',
        'Git',
      ],
      education: [
        {
          institution: 'National Institute of Technology',
          degree: 'B.Tech',
          fieldOfStudy: 'Computer Science & Engineering',
          startYear: '2020',
          endYear: '2024',
          grade: '8.9 CGPA',
        },
      ],
      experience: [
        {
          company: 'CloudPulse Technologies',
          title: 'Software Engineer',
          location: 'Bengaluru, India',
          startDate: 'Jan 2024',
          endDate: 'Present',
          current: true,
          description:
            'Engineered responsive React dashboards, state management pipelines, and RESTful APIs.',
        },
      ],
      projects: [
        {
          title: 'Collaborative Design System',
          description: 'Component library built with React and Bootstrap tokens for enterprise apps.',
          technologies: ['React', 'Bootstrap', 'JavaScript'],
          link: 'https://github.com/simrantiwana/design-system',
        },
      ],
      certifications: [
        {
          name: 'MongoDB Associate Developer',
          issuer: 'MongoDB University',
          issueDate: '2025',
        },
      ],
      achievements: [
        {
          title: 'Smart India Hackathon Finalist',
          description: 'Built an accessible career matching prototype among top 5 teams.',
          date: '2023',
        },
      ],
      resume: {
        url: resumeUrl1,
        originalName: 'Simran_Tiwana_Resume.pdf',
        fileName: 'Simran_Tiwana_Resume.pdf',
        mimeType: 'application/pdf',
        size: 24500,
        storageProvider: 'local',
        uploadedAt: new Date(),
      },
      profileLinks: {
        linkedin: 'https://linkedin.com/in/simrantiwana',
        github: 'https://github.com/simrantiwana',
        portfolio: 'https://simrantiwana.dev',
      },
    },
    {
      userId: candidate2._id,
      headline: 'Backend & Distributed Systems Engineer',
      bio: 'Backend developer specializing in Node.js, MongoDB aggregations, and API security.',
      phone: '+91 98765 11223',
      location: 'Pune, India',
      totalExperienceYears: 4,
      skills: ['Node.js', 'Express.js', 'MongoDB', 'REST API', 'Socket.IO', 'Docker', 'JavaScript'],
      education: [
        {
          institution: 'Pune Institute of Computer Technology',
          degree: 'B.E.',
          fieldOfStudy: 'Information Technology',
          startYear: '2018',
          endYear: '2022',
          grade: '8.6 CGPA',
        },
      ],
      experience: [
        {
          company: 'FinStack Labs',
          title: 'Backend Engineer',
          location: 'Pune, India',
          startDate: 'Jul 2022',
          endDate: 'Present',
          current: true,
          description: 'Designed event-driven APIs and automated audit pipelines.',
        },
      ],
      resume: {
        url: resumeUrl2,
        originalName: 'Kabir_Sharma_Resume.pdf',
        fileName: 'Kabir_Sharma_Resume.pdf',
        mimeType: 'application/pdf',
        size: 23100,
        storageProvider: 'local',
        uploadedAt: new Date(),
      },
    },
  ]);

  const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const jobs = await Job.create([
    {
     title: 'Frontend Developer',
      description:
        'Demonstration job record: build polished, high-performance user interfaces in React and Bootstrap inside the HireSphere ATS sample workflow.',
      responsibilities: [
        'Architect modular React components and Redux Toolkit stores',
        'Translate editorial UI/UX wireframes into responsive Bootstrap layouts',
        'Collaborate on REST API contracts and optimize frontend performance',
      ],
      qualifications: [
        '2–4 years of experience building React applications',
        'Strong mastery of JavaScript (ES6+), HTML5, and CSS3',
        'Familiarity with REST APIs, Git, and automated UI testing',
      ],
      jobType: 'Full-time',
      workMode: 'Remote',
      location: 'Remote (India)',
      experienceLevel: 'Mid Level',
      experienceMinYears: 2,
      experienceMaxYears: 4,
      salaryMin: 1200000,
      salaryMax: 1800000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹12L – ₹18L',
      requiredSkills: ['React', 'JavaScript', 'Redux Toolkit', 'Bootstrap', 'CSS3', 'REST API'],
      applicationDeadline: futureDate(45),
      vacancyCount: 3,
      status: 'Active',
      companyId: capillaryCompany._id,
      recruiterId: recruiter1._id,
      applicationsCount: 1,
      isFeatured: true,
      isDemoListing: true,
    },
    {
      title: 'Product Designer ',
      description:
        'Demonstration job record: lead end-to-end UX research, interaction design, and design system governance inside the HireSphere ATS sample workflow.',
      responsibilities: [
        'Create user flows, interactive prototypes, and high-fidelity specs in Figma',
        'Conduct user interviews and usability testing sessions',
        'Partner with frontend engineers to maintain visual craft',
      ],
      qualifications: [
        '1–3 years in product or UI/UX design',
        'Portfolio showcasing web and mobile product craft',
      ],
      jobType: 'Full-time',
      workMode: 'On-site',
      location: 'Hyderabad, India',
      experienceLevel: 'Entry Level',
      experienceMinYears: 1,
      experienceMaxYears: 3,
      salaryMin: 1000000,
      salaryMax: 1500000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹10L – ₹15L',
      requiredSkills: ['Figma', 'UI/UX', 'Design Systems', 'Prototyping', 'Wireframing'],
      applicationDeadline: futureDate(40),
      vacancyCount: 2,
      status: 'Active',
      companyId: finboxCompany._id,
      recruiterId: recruiter2._id,
      isFeatured: true,
      isDemoListing: true,
    },
    {
      title: 'React Developer ',
      description:
        'Demonstration job record: craft merchant analytics dashboards, real-time telemetry monitors, and collaborative workflows inside the HireSphere ATS sample workflow.',
      responsibilities: [
        'Develop real-time data views with React and Socket.IO',
        'Build accessible reusable UI components and clean CSS modules',
      ],
      qualifications: [
        '2–5 years of frontend JavaScript and React expertise',
        'Experience with state management and API integration',
      ],
      jobType: 'Full-time',
      workMode: 'Hybrid',
      location: 'Pune, India',
      experienceLevel: 'Mid Level',
      experienceMinYears: 2,
      experienceMaxYears: 5,
      salaryMin: 1500000,
      salaryMax: 2200000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹15L – ₹22L',
      requiredSkills: ['React', 'JavaScript', 'Socket.IO', 'Redux', 'Git', 'Node.js'],
      applicationDeadline: futureDate(50),
      vacancyCount: 2,
      status: 'Active',
      companyId: porterCompany._id,
      recruiterId: recruiter3._id,
      isFeatured: true,
      isDemoListing: true,
    },
    {
      title: 'Full-Stack MERN Engineer ',
      description:
        'Demonstration job record: own features end-to-end across MongoDB, Express, React, and Node.js inside the HireSphere ATS sample workflow.',
      responsibilities: [
        'Design MongoDB schemas, indexes, and aggregation pipelines',
        'Implement secure JWT authentication and file upload pipelines',
        'Deliver clean React interfaces connected to Express APIs',
      ],
      qualifications: [
        '3+ years working across the MERN stack',
        'Strong understanding of REST security and database indexing',
      ],
      jobType: 'Full-time',
      workMode: 'Hybrid',
      location: 'Bengaluru, India',
      experienceLevel: 'Senior Level',
      experienceMinYears: 3,
      experienceMaxYears: 6,
      salaryMin: 1800000,
      salaryMax: 2600000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹18L – ₹26L',
      requiredSkills: ['MongoDB', 'Express.js', 'React', 'Node.js', 'JavaScript', 'REST API'],
      applicationDeadline: futureDate(60),
      vacancyCount: 2,
      status: 'Active',
      companyId: capillaryCompany._id,
      recruiterId: recruiter1._id,
      applicationsCount: 1,
      isFeatured: true,
      isDemoListing: true,
    },
    {
      title: 'Product Manager ',
      description:
        'Demonstration job record: shape the roadmap for HireSphere demonstration analytics and recruitment workflows.',
      responsibilities: [
        'Define product requirements and prioritize engineering sprints',
        'Analyze funnel metrics and gather customer feedback',
      ],
      qualifications: ['4–6 years in B2B SaaS product management'],
      jobType: 'Full-time',
      workMode: 'On-site',
      location: 'Bengaluru, India',
      experienceLevel: 'Senior Level',
      experienceMinYears: 4,
      experienceMaxYears: 6,
      salaryMin: 2200000,
      salaryMax: 3000000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹22L – ₹30L',
      requiredSkills: ['Product Management', 'Agile', 'Scrum', 'Jira', 'Data Analysis'],
      applicationDeadline: futureDate(35),
      vacancyCount: 1,
      status: 'Active',
      companyId: capillaryCompany._id,
      recruiterId: recruiter1._id,
      isFeatured: false,
      isDemoListing: true,
    },
    {
      title: 'Frontend Engineering Intern ',
      description:
        'Demonstration job record: 6-month sample internship role for HireSphere ATS skill-matching and resume workflow previews.',
      responsibilities: [
        'Build UI components in React and Bootstrap 5',
        'Write clean unit and integration tests',
      ],
      qualifications: [
        'Final-year CS student or recent graduate',
        'Hands-on projects in HTML5, CSS3, JavaScript, and React',
      ],
      jobType: 'Internship',
      workMode: 'Remote',
      location: 'Remote',
      experienceLevel: 'Entry Level',
      experienceMinYears: 0,
      experienceMaxYears: 1,
      salaryMin: 360000,
      salaryMax: 600000,
      salaryCurrency: 'INR',
      salaryDisplay: '₹3.6L – ₹6L',
      requiredSkills: ['React', 'JavaScript', 'HTML5', 'CSS3', 'Git'],
      applicationDeadline: futureDate(30),
      vacancyCount: 4,
      status: 'Active',
      companyId: finboxCompany._id,
      recruiterId: recruiter2._id,
      isFeatured: false,
      isDemoListing: true,
    },
  ]);

  const app1 = await Application.create({
    jobId: jobs[0]._id,
    candidateId: candidate1._id,
    companyId: capillaryCompany._id,
    resume: {
      url: resumeUrl1,
      originalName: 'Simran_Tiwana_Resume.pdf',
      fileName: 'Simran_Tiwana_Resume.pdf',
    },
    coverLetter:
      'Excited to bring my React and Redux Toolkit experience to the frontend engineering team.',
    status: 'Under Review',
    matchScore: 83,
    matchedSkills: ['React', 'JavaScript', 'Redux Toolkit', 'Bootstrap', 'CSS3'],
    missingSkills: ['REST API'],
    statusHistory: [
      {
        status: 'Applied',
        changedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        changedBy: candidate1._id,
        note: 'Application submitted',
      },
      {
        status: 'Under Review',
        changedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        changedBy: recruiter1._id,
        note: 'Resume shortlisted for engineering review',
      },
    ],
  });

  const app2 = await Application.create({
    jobId: jobs[3]._id,
    candidateId: candidate2._id,
    companyId: capillaryCompany._id,
    resume: {
      url: resumeUrl2,
      originalName: 'Kabir_Sharma_Resume.pdf',
      fileName: 'Kabir_Sharma_Resume.pdf',
    },
    coverLetter: 'Strong background in Node.js, Express, and MongoDB aggregations.',
    status: 'Interview Scheduled',
    matchScore: 83,
    matchedSkills: ['MongoDB', 'Express.js', 'Node.js', 'JavaScript', 'REST API'],
    missingSkills: ['React'],
    statusHistory: [
      {
        status: 'Applied',
        changedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        changedBy: candidate2._id,
        note: 'Application submitted',
      },
      {
        status: 'Shortlisted',
        changedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        changedBy: recruiter1._id,
        note: 'Strong backend architecture skills',
      },
      {
        status: 'Interview Scheduled',
        changedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        changedBy: recruiter1._id,
        note: 'Technical round scheduled',
      },
    ],
  });

  const interview1 = await Interview.create({
    applicationId: app2._id,
    jobId: jobs[3]._id,
    candidateId: candidate2._id,
    recruiterId: recruiter1._id,
    interviewerId: recruiter1._id,
    interviewerName: 'Priya Nair (Employer)',
    interviewerEmail: 'recruiter@demo.hiresphere.com',
    round: 'Round 1 - System & API Design',
    date: futureDate(3),
    time: '11:00',
    durationMinutes: 60,
    interviewType: 'In-Person',
    location: 'Bengaluru Tech Park — Block B, Room 3B',
    meetingLink: '',
    meetingStatus: 'In-Person',
    notes: 'Discuss MongoDB indexing, Express error handling, and scalable API design.',
    status: 'Scheduled',
  });

  await InterviewFeedback.create({
    interviewId: interview1._id,
    applicationId: app2._id,
    interviewerId: recruiter1._id,
    evaluatorName: 'Priya Nair ( Employer)',
    ratings: {
      technicalKnowledge: 26,
      problemSolving: 22,
      communication: 18,
      practicalSkills: 13,
      confidenceAndApproach: 9,
    },
    comments: 'Solid backend fundamentals and clear explanation of MongoDB schema design.',
    recommendation: 'Strong Hire',
    finalDecision: 'Next Round',
  });

  await SavedJob.create({
    userId: candidate1._id,
    jobId: jobs[2]._id,
  });

  await Notification.create([
    {
      userId: candidate1._id,
      title: 'Application Under Review',
      message:
        'Your sample application for Frontend Developer is now Under Review.',
      type: 'status',
      link: `/candidate/applications/${app1._id}`,
    },
    {
      userId: candidate2._id,
      title: 'Interview Scheduled',
      message:
        'Round 1 - System & API Design for Full-Stack MERN Engineer  is scheduled.',
      type: 'interview',
      link: '/candidate/interviews',
    },
    {
      userId: recruiter1._id,
      title: 'New Candidate Application',
      message: 'Simran Tiwana applied for Frontend Developer .',
      type: 'application',
      link: `/recruiter/jobs/${jobs[0]._id}/applicants`,
    },
  ]);

  await ActivityLog.create([
    {
      userId: admin._id,
      userRole: 'admin',
      action: 'COMPANY_PROFILE_SEEDED',
      description: 'Seeded featured company directory profiles',
      entityType: 'Company',
      entityId: capillaryCompany._id,
    },
    {
      userId: recruiter1._id,
      userRole: 'recruiter',
      action: 'JOB_CREATED',
      description: 'Published demonstration Frontend Developer & Full-Stack MERN Engineer roles',
      entityType: 'Job',
      entityId: jobs[0]._id,
    },
    {
      userId: candidate1._id,
      userRole: 'candidate',
      action: 'APPLICATION_SUBMITTED',
      description: 'Applied to Frontend Developer ',
      entityType: 'Application',
      entityId: app1._id,
    },
  ]);

  console.log('HireSphere seed completed successfully!');
  console.log('Demo accounts (password: Password@123):');
  console.log('  Admin:     admin@hiresphere.com');
  console.log('  Recruiter: recruiter@demo.hiresphere.com');
  console.log('  Candidate: simran@hiresphere.com');
  await mongoose.connection.close();
};

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
