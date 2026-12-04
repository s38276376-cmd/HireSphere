/**
 * Single centralised backend definition of the seven featured real-world companies.
 * Kept aligned with FRONTEND/src/config/companyCatalogue.js and MongoDB migrations.
 * Curated profiles remain distinct from verified HireSphere employer workspaces
 * (`verificationStatus: 'pending'`, `isCuratedProfile: true`) unless verified by an admin.
 */
const FEATURED_COMPANIES = [
  {
    slug: 'porter',
    name: 'Porter',
    legalName: 'SmartShift Logistics Solutions Pvt. Ltd.',
    industry: 'Logistics & Goods Transportation',
    location: 'Bengaluru, Karnataka, India',
    foundedYear: 2014,
    size: '1000+',
    description:
      'Logistics, goods transportation, and technology-enabled delivery services connecting businesses and consumers with on-demand mini-trucks, two-wheelers, packers & movers, and enterprise supply chain solutions.',
    products: [
      'On-Demand Goods Transportation',
      'Porter Enterprise Logistics',
      'Two-Wheeler Delivery',
      'Packers & Movers',
    ],
    website: 'https://porter.in/',
    careersUrl: 'https://porter.in/careers',
    sources: ['https://porter.in/', 'https://porter.in/careers'],
    isCuratedShowcase: true,
  },
  {
    slug: 'finbox',
    name: 'FinBox',
    legalName: 'Moshpit Technologies Pvt. Ltd.',
    industry: 'Fintech & Digital Lending Infrastructure',
    location: 'Bengaluru & Gurugram, India',
    foundedYear: 2015,
    size: '201-500',
    description:
      'Financial technology, digital lending infrastructure, embedded finance, and AI-driven credit decisioning platform enabling banks, NBFCs, and digital platforms to launch credit workflows and risk intelligence.',
    products: [
      'Digital Lending Infrastructure',
      'Embedded Finance',
      'AI Credit Decisioning',
      'BankConnect & Account Aggregator',
    ],
    website: 'https://www.finbox.in/',
    careersUrl: 'https://www.finbox.in/',
    sources: ['https://www.finbox.in/'],
    isCuratedShowcase: true,
  },
  {
    slug: 'capillary-technologies',
    name: 'Capillary Technologies',
    legalName: 'Capillary Technologies India Ltd.',
    industry: 'Enterprise SaaS & Customer Loyalty',
    location: 'Bengaluru, Karnataka, India',
    foundedYear: 2008,
    size: '500-1000',
    description:
      'Enterprise SaaS platform powering AI-powered customer loyalty programs, omnichannel customer engagement, and customer data platforms for retail and consumer enterprises globally.',
    products: [
      'AI-Powered Customer Loyalty',
      'Omnichannel Customer Engagement',
      'Customer Data Platform (CDP)',
      'Retail & Consumer Analytics',
    ],
    website: 'https://www.capillarytech.com/',
    careersUrl: 'https://www.capillarytech.com/careers/',
    sources: ['https://www.capillarytech.com/', 'https://www.capillarytech.com/careers/'],
    isCuratedShowcase: true,
  },
  {
    slug: 'pine-labs',
    name: 'Pine Labs',
    legalName: 'Pine Labs Pvt. Ltd.',
    industry: 'Digital Payments & Commerce Tech',
    location: 'Noida & Gurugram, India',
    foundedYear: 1998,
    size: '1000+',
    description:
      'Digital payments, fintech, and merchant commerce technology provider delivering Android POS payment terminals, Plural online checkout infrastructure, affordability EMI, and Qwikcilver stored-value solutions.',
    products: [
      'POS Payment Terminals',
      'Plural Online Payment Gateway',
      'Pay Later & Affordability EMI',
      'Qwikcilver Stored Value',
    ],
    website: 'https://www.pinelabs.com/',
    careersUrl: 'https://www.pinelabs.com/careers',
    sources: ['https://www.pinelabs.com/', 'https://www.pinelabs.com/careers'],
    isCuratedShowcase: true,
  },
  {
    slug: 'persistent',
    name: 'Persistent Systems',
    legalName: 'Persistent Systems Ltd.',
    industry: 'Digital Engineering & Enterprise Modernisation',
    location: 'Pune, Maharashtra, India',
    foundedYear: 1990,
    size: '1000+',
    description:
      'Global digital engineering and enterprise modernisation partner specializing in software product engineering, generative AI platforms, cloud infrastructure, data analytics, and CX transformation.',
    products: [
      'Digital Engineering',
      'Enterprise Modernisation',
      'AI & Data Engineering',
      'Cloud Infrastructure Services',
    ],
    website: 'https://www.persistent.com/',
    careersUrl: 'https://careers.persistent.com/',
    sources: ['https://www.persistent.com/', 'https://careers.persistent.com/'],
    isCuratedShowcase: true,
  },
  {
    slug: 'asm-technologies',
    name: 'ASM Technologies',
    legalName: 'ASM Technologies Ltd.',
    industry: 'Engineering Services & Product R&D',
    location: 'Bengaluru, Karnataka, India',
    foundedYear: 1992,
    size: '1000+',
    description:
      'Engineering services, product research and development, digital engineering, and technology consulting provider serving semiconductor, automotive, medical electronics, and high-tech industries.',
    products: [
      'Product Research & Development',
      'Engineering Services',
      'Semiconductor & Embedded Systems',
      'Technology Consulting',
    ],
    website: 'https://asmltd.com/',
    careersUrl: 'https://asmltd.com/careers/',
    sources: ['https://asmltd.com/', 'https://asmltd.com/careers/'],
    isCuratedShowcase: true,
  },
  {
    slug: 'newgen-software-technologies',
    name: 'Newgen Software Technologies',
    legalName: 'Newgen Software Technologies Ltd.',
    industry: 'Enterprise Software & Workflow Automation',
    location: 'New Delhi, India',
    foundedYear: 1992,
    size: '1000+',
    description:
      'Enterprise software provider offering intelligent workflow automation, low-code application development, enterprise content management, and omnichannel process orchestration on the NewgenONE platform.',
    products: [
      'Intelligent Workflow Automation',
      'Enterprise Content Management',
      'Low-Code Process Orchestration',
      'NewgenONE Platform',
    ],
    website: 'http://www.newgensoft.com/',
    careersUrl: 'https://newgensoft.com/company/careers/',
    sources: ['https://newgensoft.com/', 'https://newgensoft.com/company/careers/'],
    isCuratedShowcase: true,
  },
];

module.exports = FEATURED_COMPANIES;
