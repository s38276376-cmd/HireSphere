import porterLogo from '../assets/companies/logos/porter.svg';
import porterMark from '../assets/companies/logos/porter-mark.png';
import finboxLogo from '../assets/companies/logos/finbox.svg';
import finboxMark from '../assets/companies/logos/finbox-mark.png';
import capillaryLogo from '../assets/companies/logos/capillary.jpg';
import pinelabsLogo from '../assets/companies/logos/pinelabs.svg';
import persistentLogo from '../assets/companies/logos/persistent.png';
import asmLogo from '../assets/companies/logos/asm.png';
import newgenLogo from '../assets/companies/logos/newgen.png';
import newgenMark from '../assets/companies/logos/newgen-mark.png';

import porterCover from '../assets/companies/covers/porter-official.webp';
import finboxCover from '../assets/companies/covers/finbox-cover.jpg';
import capillaryCover from '../assets/companies/covers/capillary-cover.jpg';
import pinelabsCover from '../assets/companies/covers/pinelabs-official.webp';
import persistentCover from '../assets/companies/covers/persistent-cover.jpg';
import asmCover from '../assets/companies/covers/asm-cover.jpg';
import newgenCover from '../assets/companies/covers/newgen-cover.jpg';

/**
 * Single centralised catalogue for HireSphere's seven featured real-world companies.
 */
export const COMPANY_CATALOGUE = [
  {
    slug: 'porter',
    name: 'Porter',
    legalName: 'SmartShift Logistics Solutions Pvt. Ltd.',
    industry: 'Logistics & Goods Transportation',
    location: 'Bengaluru, Karnataka, India',
    headquarters: 'Bengaluru, Karnataka, India',
    operatingLocations: '20+ Indian metro & tier-2 cities (Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, Pune)',
    foundedYear: 2014,
    size: '1000+',
    brandColor: '#0445DA',
    logo: porterLogo,
    mark: porterMark,
    coverImage: porterCover,
    coverAlt: 'Porter commercial delivery fleet and urban logistics operations',
    description:
      'Logistics, goods transportation, and technology-enabled delivery services connecting businesses and consumers with on-demand mini-trucks, two-wheelers, packers & movers, and enterprise supply chain solutions.',
    history:
      'Founded in 2014 in Bengaluru, Porter pioneered tech-first intra-city goods movement in India, digitising fragmented light commercial vehicle fleets into predictable enterprise & SME logistics.',
    businessAreas: [
      'Intra-city on-demand freight',
      'Enterprise fleet outsourcing & B2B SLA logistics',
      'Hyperlocal two-wheeler parcel delivery',
      'Home & office relocation services',
    ],
    products: [
      'On-Demand Goods Transportation',
      'Porter Enterprise Logistics',
      'Two-Wheeler Delivery',
      'Packers & Movers',
    ],
    productShowcase: [
      {
        name: 'On-Demand Goods Transportation',
        category: 'Core Marketplace',
        description:
          'Instant booking platform matching businesses and individuals with verified mini-trucks, tempos, and pickup vehicles.',
        purpose: 'Eliminate downtime and opaque broker pricing in urban commercial freight.',
        functionality:
          'Real-time GPS tracking, dynamic route ETAs, upfront volumetric pricing, and multi-stop trip scheduling.',
        applications: 'Wholesale distribution, electronics retail replenishment, construction supplies, and local business dispatches.',
        useCases: 'Retailers moving store-to-warehouse inventory within 60 minutes with digital POD receipts.',
      },
      {
        name: 'Porter Enterprise Logistics',
        category: 'B2B Supply Chain',
        description:
          'Dedicated fleet management and ERP-integrated B2B logistics suite built for high-volume enterprises.',
        purpose: 'Give operations teams guaranteed SLA vehicle availability and automated billing.',
        functionality:
          'API/webhook dispatch triggers, GST-compliant invoicing, nodal route optimization, and driver attendance dashboards.',
        applications: 'FMCG distribution, D2C fulfillment centers, e-commerce middle-mile hubs, and pharmacy supply chains.',
        useCases: 'National retail chains scheduling recurring morning replenishment runs across multi-city distribution hubs.',
      },
      {
        name: 'Two-Wheeler Delivery',
        category: 'Hyperlocal Express',
        description:
          'Fast intra-city parcel courier service utilizing nimble two-wheeler partner networks.',
        purpose: 'Deliver urgent documents, samples, and lightweight orders rapidly through dense city traffic.',
        functionality:
          'Live pickup-to-drop telemetry, OTP delivery confirmation, and instant digital payment settlement.',
        applications: 'D2C storefronts, corporate document transfers, spare-parts couriers, and local merchants.',
        useCases: 'Direct-to-customer brands completing same-hour neighbourhood deliveries during peak hours.',
      },
      {
        name: 'Packers & Movers',
        category: 'Managed Relocation',
        description:
          'End-to-end residential and commercial relocation platform with standardized packing materials and trained crews.',
        purpose: 'Provide stress-free, transparent pricing and insured transit for household and office shifts.',
        functionality:
          'Inventory estimation, multi-layer protective crating, appliance handling, and tracked inter-city transit.',
        applications: 'Intra-city apartment moves, inter-city employee transfers, and small office relocations.',
        useCases: 'Working professionals booking turnkey apartment relocation online with single-point coordination.',
      },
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
    headquarters: 'Bengaluru, Karnataka, India',
    operatingLocations: 'Bengaluru, Gurugram, Mumbai (serving India & Southeast Asia)',
    foundedYear: 2015,
    size: '201-500',
    brandColor: '#194CFF',
    logo: finboxLogo,
    mark: finboxMark,
    coverImage: finboxCover,
    coverAlt: 'Digital banking infrastructure and AI financial credit analytics interface',
    description:
      'Financial technology, digital lending infrastructure, embedded finance, and AI-driven credit decisioning platform enabling banks, NBFCs, and digital platforms to launch credit workflows and risk intelligence.',
    history:
      'Established in 2015, FinBox built API-first underwriting and embedded credit rails empowering Tier-1 banks, NBFCs, and digital marketplaces to ship compliant lending products in weeks rather than years.',
    businessAreas: [
      'Low-code digital Loan Origination Systems (LOS)',
      'Account Aggregator & bank-statement analytics',
      'Embedded BNPL & MSME working capital lines',
      'Machine-learning underwriting & fraud intelligence',
    ],
    products: [
      'Digital Lending Infrastructure',
      'Embedded Finance',
      'AI Credit Decisioning',
      'BankConnect & Account Aggregator',
    ],
    productShowcase: [
      {
        name: 'BankConnect & Account Aggregator',
        category: 'Financial Data Intelligence',
        description:
          'Automated bank statement parser and RBI Account Aggregator integration engine turning raw transaction feeds into risk signals.',
        purpose: 'Accelerate income verification, cash-flow underwriting, and fraud detection for lenders.',
        functionality:
          'Multi-bank PDF/AA ingestion, tampering checks, income regularity scoring, FOIR calculation, and GST reconciliation.',
        applications: 'Personal loans, MSME working capital evaluation, LAP, and digital wealth advisory.',
        useCases: 'NBFC risk teams cutting statement underwriting turnaround time from 45 minutes to under 10 seconds.',
      },
      {
        name: 'Embedded Finance Suite',
        category: 'API Credit Rails',
        description:
          'Drop-in SDKs and APIs allowing B2B marketplaces and consumer apps to embed instant credit lines natively inside checkout.',
        purpose: 'Unlock new transaction conversion and merchant liquidity without building lending stacks from scratch.',
        functionality:
          'White-label KYC journeys, multi-lender marketplace routing, automated e-Mandates, and repayment webhooks.',
        applications: 'B2B procurement portals, SaaS platforms, retailer distributor apps, and consumer checkouts.',
        useCases: 'B2B commerce apps extending 30-day revolving working capital credit lines to verified MSME buyers.',
      },
      {
        name: 'Sentinel — AI Credit Decisioning',
        category: 'Underwriting Engine',
        description:
          'No-code risk policy builder combining bureau pulls, alternative device intelligence, and cash-flow features.',
        purpose: 'Enable risk officers to launch, A/B test, and refine underwriting scorecards without engineering bottlenecks.',
        functionality:
          'Visual rule workflows, ML probability-of-default scoring, champion/challenger routing, and audit trails.',
        applications: 'Credit card issuance, thin-file lending, risk-based interest pricing, and fraud screening.',
        useCases: 'Banks serving new-to-credit borrowers safely using cash-flow and alternative behavioural signals.',
      },
      {
        name: 'OriginX — Digital Lending LOS',
        category: 'Origination Workflow',
        description:
          'Configurable end-to-end Loan Origination System orchestrating onboarding, KYC, co-lending splits, and disbursal.',
        purpose: 'Standardize regulatory compliance while delivering seamless digital borrower journeys.',
        functionality:
          'CKYC/Video-KYC connectors, eSign agreements, RBI Key Fact Statement generation, and LMS connectors.',
        applications: 'Banks, NBFCs, co-lending partnerships, and fintech originators.',
        useCases: 'Multi-lender co-origination teams automating 80:20 bank-NBFC loan book splits.',
      },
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
    headquarters: 'Bengaluru, Karnataka, India',
    operatingLocations: 'Bengaluru, Mumbai, Dubai, Singapore, Kuala Lumpur, Austin (Global 30+ countries)',
    foundedYear: 2008,
    size: '500-1000',
    brandColor: '#6BBF4E',
    logo: capillaryLogo,
    mark: capillaryLogo,
    coverImage: capillaryCover,
    coverAlt: 'Modern omnichannel retail environment and digital customer engagement experience',
    description:
      'Enterprise SaaS platform powering AI-powered customer loyalty programs, omnichannel customer engagement, and customer data platforms for retail and consumer enterprises globally.',
    history:
      'Founded in 2008 in Bengaluru, Capillary Technologies serves over 250 enterprise brands worldwide across fashion, hospitality, healthcare, fuel retail, and CPG, managing over 1 billion consumer loyalty profiles.',
    businessAreas: [
      'Enterprise loyalty program architecture',
      'Unified omnichannel CRM & campaign orchestration',
      'Enterprise Customer Data Platform (CDP)',
      'AI propensity & predictive customer analytics',
    ],
    products: [
      'AI-Powered Customer Loyalty',
      'Omnichannel Customer Engagement',
      'Customer Data Platform (CDP)',
      'Retail & Consumer Analytics',
    ],
    productShowcase: [
      {
        name: 'Loyalty+',
        category: 'Enterprise Loyalty Engine',
        description:
          'Flexible loyalty cloud supporting tiered memberships, coalitions, badges, points ecosystems, and partner rewards.',
        purpose: 'Increase customer lifetime value, repeat purchase frequency, and brand advocacy across every channel.',
        functionality:
          'Real-time POS & web earn/burn APIs, rule-driven tier upgrades, expiry schedules, and fraud guardrails.',
        applications: 'Apparel retail, fuel stations, airlines, quick-service restaurants, and luxury groups.',
        useCases: 'Global retail conglomerates unifying loyalty wallets across 3,000+ physical stores and mobile apps.',
      },
      {
        name: 'Engage+',
        category: 'Omnichannel Automation',
        description:
          'Cross-channel campaign orchestration studio coordinating personalized messaging across WhatsApp, Email, SMS, Push, and RCS.',
        purpose: 'Reach customers at the highest-conversion moment with context-aware offers rather than generic blasts.',
        functionality:
          'Visual journey canvases, AI send-time optimization, dynamic voucher personalization, and holdout attribution.',
        applications: 'Cart abandonment recovery, churn win-back journeys, birthday perks, and VIP launch previews.',
        useCases: 'Omnichannel brands lifting campaign ROI through real-time store-visit triggered offers.',
      },
      {
        name: 'Insights+ & Customer Data Platform',
        category: 'CDP & AI Analytics',
        description:
          'Unified enterprise CDP stitching online browsing, POS transactions, support tickets, and loyalty events into golden profiles.',
        purpose: 'Give marketers and merchandisers an accurate 360-degree view of customer cohorts and churn risk.',
        functionality:
          'Identity resolution, RFM segmentation, predictive CLTV models, and executive revenue attribution boards.',
        applications: 'Audience segmentation, category affinity mining, and store-level cohort benchmarking.',
        useCases: 'Data teams isolating high-LTV omnichannel shoppers and automating lookalike retention triggers.',
      },
      {
        name: 'Rewards+ Ecosystem',
        category: 'Partner Catalog & Gamification',
        description:
          'Pre-integrated merchant rewards marketplace and gamified engagement journeys embedded into brand apps.',
        purpose: 'Make loyalty currencies more aspirational through instant third-party redemptions and milestone quests.',
        functionality:
          'Instant digital voucher fulfillment, streak challenges, spin-the-wheel mechanics, and partner settlement.',
        applications: 'Banking loyalty portals, telecom subscriber rewards, and super-app engagement hubs.',
        useCases: 'Consumer platforms keeping non-transacting users engaged weekly via gamified reward milestones.',
      },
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
    headquarters: 'Noida, Uttar Pradesh, India',
    operatingLocations: 'Noida, Gurugram, Bengaluru, Mumbai, Singapore, Kuala Lumpur, UAE',
    foundedYear: 1998,
    size: '1000+',
    brandColor: '#003434',
    logo: pinelabsLogo,
    mark: pinelabsLogo,
    coverImage: pinelabsCover,
    coverAlt: 'Merchant payment terminal and digital commerce checkout infrastructure',
    description:
      'Digital payments, fintech, and merchant commerce technology provider delivering Android POS payment terminals, Plural online checkout infrastructure, affordability EMI, and Qwikcilver stored-value solutions.',
    history:
      'Starting in 1998 with petrol pump automation, Pine Labs evolved into one of Asia’s premier merchant commerce platforms processing billions in in-store and online payments across hundreds of thousands of merchants.',
    businessAreas: [
      'Smart Android POS & in-store acquiring',
      'Plural online payment gateway & tokenization',
      'No-cost EMI & multi-bank affordability suites',
      'Qwikcilver gift card & prepaid issuing rails',
    ],
    products: [
      'POS Payment Terminals',
      'Plural Online Payment Gateway',
      'Pay Later & Affordability EMI',
      'Qwikcilver Stored Value',
    ],
    productShowcase: [
      {
        name: 'Smart Android POS Terminals',
        category: 'In-Store Acquiring',
        description:
          'Cloud-connected touchscreen payment terminals accepting Cards, UPI dynamic QR, NFC tap-to-pay, and wallet scans.',
        purpose: 'Modernize physical retail billing counters with fast, integrated reconciliation.',
        functionality:
          'Billing software ERP sync, instant settlement reporting, voice payment confirmations, and terminal fleet telemetry.',
        applications: 'Supermarkets, electronics showrooms, healthcare clinics, restaurants, and department stores.',
        useCases: 'High-footfall electronics retailers cutting checkout queue times with integrated invoice-to-POS sync.',
      },
      {
        name: 'Plural Online Payment Gateway',
        category: 'Online Commerce Stack',
        description:
          'Developer-friendly payment gateway and checkout optimizer built for enterprise D2C, travel, and SaaS merchants.',
        purpose: 'Maximize online payment success rates with intelligent bank-router failovers and RBI-compliant tokenization.',
        functionality:
          'Multi-acquirer smart routing, one-click saved cards, UPI Intent flows, and unified settlement dashboards.',
        applications: 'E-commerce checkouts, subscription billing, utility portals, and airline ticketing.',
        useCases: 'Enterprise merchants recovering failed UPI/card transactions automatically via real-time acquirer switching.',
      },
      {
        name: 'Pay Later & Affordability EMI',
        category: 'Consumer Credit at Checkout',
        description:
          'Real-time brand & bank affordability platform powering instant No-Cost EMI, debit card EMI, and cashbacks at checkout.',
        purpose: 'Boost high-ticket conversion by converting large purchases into transparent monthly installments.',
        functionality:
          'Instant issuer eligibility lookup, SKU-level subvention calculation, and automated OEM cashback splits.',
        applications: 'Smartphones, consumer appliances, laptops, healthcare procedures, and luxury fashion.',
        useCases: 'Consumer electronics OEMs co-funding zero-cost EMI schemes across 100,000+ offline and online points of sale.',
      },
      {
        name: 'Qwikcilver Stored Value',
        category: 'Prepaid & Gift Card Tech',
        description:
          'Global prepaid, gift card, and corporate reward issuing platform serving major consumer brands worldwide.',
        purpose: 'Enable secure multi-currency gift card distribution, corporate incentives, and stored-value wallets.',
        functionality:
          'Physical & digital gift card issuance, API balance ledgering, fraud limits, and distributor portals.',
        applications: 'Retail brand gift cards, employee festive rewards, e-commerce store credit, and refund wallets.',
        useCases: 'Global retail and coffee chains managing closed-loop gift cards seamlessly across stores and online.',
      },
    ],
    website: 'https://www.pinelabs.com/',
    careersUrl: 'https://www.pinelabs.com/careers',
    sources: ['https://www.pinelabs.com/', 'https://www.pinelabs.com/careers'],
    isCuratedShowcase: true,
  },
  {
    slug: 'persistent',
    name: 'Persistent Systems',
    aliases: ['persistent', 'persistent systems'],
    legalName: 'Persistent Systems Ltd.',
    industry: 'Digital Engineering & Enterprise Modernisation',
    location: 'Pune, Maharashtra, India',
    headquarters: 'Pune, Maharashtra, India',
    operatingLocations: 'Pune, Nagpur, Bengaluru, Hyderabad, Goa, USA, Europe, UK, Australia, Japan',
    foundedYear: 1990,
    size: '1000+',
    brandColor: '#FD5F07',
    logo: persistentLogo,
    mark: persistentLogo,
    coverImage: persistentCover,
    coverAlt: 'Enterprise cloud engineering campus and software development workspace',
    description:
      'Global digital engineering and enterprise modernisation partner specializing in software product engineering, generative AI platforms, cloud infrastructure, data analytics, and CX transformation.',
    history:
      'Founded in 1990 in Pune, Persistent Systems is a globally listed digital engineering leader partnering with software ISVs, BFSI, healthcare/life-sciences, and industrial enterprises across cloud, AI, and product R&D.',
    businessAreas: [
      'SaaS & software product engineering',
      'Enterprise Generative AI & SASVA platform acceleration',
      'Multi-cloud modernization & SRE operations',
      'Healthcare, BFSI & telecom domain engineering',
    ],
    products: [
      'Digital Engineering',
      'Enterprise Modernisation',
      'AI & Data Engineering',
      'Cloud Infrastructure Services',
    ],
    productShowcase: [
      {
        name: 'SASVA — AI-Driven Software Engineering',
        category: 'Generative AI Engineering',
        description:
          'Persistent’s AI-assisted software lifecycle platform automating legacy code analysis, test generation, and release velocity.',
        purpose: 'Accelerate complex software product engineering while preserving IP security and architectural rigor.',
        functionality:
          'Codebase knowledge graphs, automated unit/regression test synthesis, vulnerability remediation, and PR reviews.',
        applications: 'Legacy monolith refactoring, ISV release acceleration, and enterprise QA automation.',
        useCases: 'Enterprise software teams cutting backlog technical debt and speeding major platform upgrades.',
      },
      {
        name: 'Digital Product Engineering',
        category: 'ISV & SaaS Engineering',
        description:
          'Full-lifecycle architecture, UI/UX, microservices development, and DevSecOps pods built for software companies.',
        purpose: 'Help global technology leaders ship scalable multi-tenant SaaS products faster.',
        functionality:
          'Cloud-native API architecture, automated CI/CD pipelines, telemetry observability, and performance engineering.',
        applications: 'Enterprise SaaS platforms, developer tools, cybersecurity appliances, and fintech cores.',
        useCases: 'High-growth Silicon Valley ISVs expanding R&D velocity through dedicated engineering pods.',
      },
      {
        name: 'Enterprise Cloud & Data Modernisation',
        category: 'Cloud & Analytics',
        description:
          'Data warehouse modernization, lakehouse engineering, and multi-cloud migrations across AWS, Azure, GCP, and Snowflake.',
        purpose: 'Unlock siloed enterprise mainframe/on-prem data into unified real-time analytical foundations.',
        functionality:
          'Zero-downtime database migration, FinOps cost governance, streaming ETL pipelines, and governance catalogs.',
        applications: 'Banking regulatory reporting, clinical research data lakes, and supply-chain forecasting.',
        useCases: 'Healthcare networks consolidating hospital EHR feeds into compliant cloud analytics platforms.',
      },
      {
        name: 'CX & Enterprise Integration Services',
        category: 'CRM & Workflow',
        description:
          'Enterprise Salesforce, ServiceNow, and integration middleware transformation connecting customer workflows.',
        purpose: 'Eliminate manual handoffs between front-office customer service and back-office billing systems.',
        functionality:
          'Omnichannel service portals, API ledgers, AI agent assist, and automated SLA routing.',
        applications: 'Insurance claims processing, wealth management onboarding, and enterprise IT service desks.',
        useCases: 'Financial institutions modernizing advisor desks with unified client servicing views.',
      },
    ],
    website: 'https://www.persistent.com/',
    careersUrl: 'https://careers.persistent.com/',
    sources: ['https://www.persistent.com/', 'https://careers.persistent.com/'],
    isCuratedShowcase: true,
  },
  {
    slug: 'asm-technologies',
    name: 'ASM Technologies',
    aliases: ['asm', 'asm technologies', 'asm technologies ltd'],
    legalName: 'ASM Technologies Ltd.',
    industry: 'Engineering Services & Product R&D',
    location: 'Bengaluru, Karnataka, India',
    headquarters: 'Bengaluru, Karnataka, India',
    operatingLocations: 'Bengaluru, Chennai, Pune, USA, Singapore, UK, Mexico, Japan',
    foundedYear: 1992,
    size: '1000+',
    brandColor: '#0E3F7D',
    logo: asmLogo,
    mark: asmLogo,
    coverImage: asmCover,
    coverAlt: 'Precision semiconductor R&D and hardware product engineering laboratory',
    description:
      'Engineering services, product research and development, digital engineering, and technology consulting provider serving semiconductor, automotive, medical electronics, and high-tech industries.',
    history:
      'Founded in 1992 in Bengaluru, ASM Technologies is a publicly listed engineering R&D specialist trusted by global semiconductor equipment makers, automotive OEMs, and medical device innovators.',
    businessAreas: [
      'Semiconductor capital equipment design & validation',
      'Embedded software, firmware & Board Support Packages',
      'Automotive ADAS, EV & mechanical CAD engineering',
      'Smart manufacturing, Industrial IoT & Robotics',
    ],
    products: [
      'Product Research & Development',
      'Engineering Services',
      'Semiconductor & Embedded Systems',
      'Technology Consulting',
    ],
    productShowcase: [
      {
        name: 'Semiconductor Equipment & Wafer Fab Engineering',
        category: 'Semiconductor R&D',
        description:
          'Specialized mechanical, thermal, robotics, and control systems engineering for semiconductor fabrication equipment.',
        purpose: 'Support global chip-equipment manufacturers with precision tooling, subsystem design, and sustainment.',
        functionality:
          'Cleanroom chamber CAD/FEA simulation, wafer-handling kinematics, PLC control software, and automated test rigs.',
        applications: 'Wafer inspection systems, deposition tools, etching chambers, and chip packaging machinery.',
        useCases: 'Global semiconductor equipment leaders co-developing next-generation wafer alignment subsystems.',
      },
      {
        name: 'Embedded Systems & Firmware Lab',
        category: 'Hardware & IoT',
        description:
          'Bare-metal firmware, RTOS drivers, PCB schematic layout, and verification services for mission-critical hardware.',
        purpose: 'Deliver deterministic real-time reliability and regulatory compliance for connected hardware products.',
        functionality:
          'Linux/Yocto BSP customization, BLE/Wi-Fi/CAN stacks, hardware-in-the-loop (HIL) testing, and EMI/EMC prep.',
        applications: 'Medical diagnostic instruments, EV battery management units, industrial controllers, and edge gateways.',
        useCases: 'Med-tech firms accelerating FDA/CE hardware verification with automated HIL bench testing.',
      },
      {
        name: 'Automotive & EV Digital Engineering',
        category: 'Mobility R&D',
        description:
          'End-to-end vehicle subsystem engineering covering powertrain electronics, AUTOSAR, ADAS validation, and styling.',
        purpose: 'Help automotive OEMs and Tier-1 suppliers transition efficiently to electric and software-defined vehicles.',
        functionality:
          'Model-based Simulink verification, Infotainment QA, battery thermal analysis, and ISO 26262 functional safety.',
        applications: 'Two/four-wheeler EVs, fleet telematics hubs, and in-cabin digital clusters.',
        useCases: 'Automotive suppliers validating connected BMS firmware across extreme thermal profiles.',
      },
      {
        name: 'Industrial Automation & Smart Factory Consulting',
        category: 'Industry 4.0',
        description:
          'Machine-vision quality inspection, digital twins, and robotic cell integration for precision manufacturing lines.',
        purpose: 'Reduce scrap rates and maximize Overall Equipment Effectiveness (OEE) across discrete manufacturing.',
        functionality:
          'Camera defect detection AI, OPC-UA sensor telemetry, predictive maintenance alerts, and ERP traceability.',
        applications: 'Automotive assembly, electronics PCB manufacturing, aerospace tooling, and precision machining.',
        useCases: 'High-volume plants replacing manual visual checks with sub-millimeter automated optical inspection.',
      },
    ],
    website: 'https://asmltd.com/',
    careersUrl: 'https://asmltd.com/careers/',
    sources: ['https://asmltd.com/', 'https://asmltd.com/careers/'],
    isCuratedShowcase: true,
  },
  {
    slug: 'newgen-software-technologies',
    name: 'Newgen Software Technologies',
    aliases: ['newgen', 'newgen software', 'newgen software technologies'],
    legalName: 'Newgen Software Technologies Ltd.',
    industry: 'Enterprise Software & Workflow Automation',
    location: 'New Delhi, India',
    headquarters: 'New Delhi / Noida, India',
    operatingLocations: 'New Delhi, Noida, Chennai, Mumbai, USA, UK, Singapore, Dubai (70+ countries)',
    foundedYear: 1992,
    size: '1000+',
    brandColor: '#F3921F',
    logo: newgenLogo,
    mark: newgenMark,
    coverImage: newgenCover,
    coverAlt: 'Enterprise digital workflow orchestration and intelligent automation workstation',
    description:
      'Enterprise software provider offering intelligent workflow automation, low-code application development, enterprise content management, and omnichannel process orchestration on the NewgenONE platform.',
    history:
      'Founded in 1992 in New Delhi, Newgen Software Technologies is a global digital transformation platform company serving leading banks, insurers, government ministries, and healthcare enterprises across 70+ countries.',
    businessAreas: [
      'Low-code Digital Process Automation (DPA)',
      'Enterprise Content Management (ECM) & IDP',
      'Omnichannel Customer Communications Management (CCM)',
      'AI-enabled banking, lending & insurance accelerators',
    ],
    products: [
      'Intelligent Workflow Automation',
      'Enterprise Content Management',
      'Low-Code Process Orchestration',
      'NewgenONE Platform',
    ],
    productShowcase: [
      {
        name: 'NewgenONE — Low-Code Application Platform',
        category: 'Enterprise Platform',
        description:
          'Unified low-code digital transformation suite combining content, process automation, and AI under one architecture.',
        purpose: 'Empower enterprise IT and business teams to launch complex mission-critical workflows rapidly.',
        functionality:
          'Visual process designer, UI form builder, microservices connectors, role-based security, and cloud deployment.',
        applications: 'Digital account opening, trade finance workflows, insurance claims, and vendor onboarding.',
        useCases: 'Global banks launching new SME loan origination journeys in weeks with configurable compliance stages.',
      },
      {
        name: 'OmniDocs — Enterprise Content Management',
        category: 'Content & Archival',
        description:
          'High-scale ECM platform governing unstructured enterprise documents, records retention, and intelligent document processing.',
        purpose: 'Eliminate paper silos while enforcing strict regulatory compliance, audit logs, and rapid search.',
        functionality:
          'AI OCR data extraction, version control, archival compression, e-Discovery search, and granular ACLs.',
        applications: 'KYC vaults, policy dossiers, contracts repositories, and public-sector citizen records.',
        useCases: 'Insurers digesting millions of policy claims PDFs cleanly with automated field indexing.',
      },
      {
        name: 'iBPS — Intelligent Business Process Management',
        category: 'Workflow Orchestration',
        description:
          'Dynamic BPM & case-management engine orchestrating human tasks, RPA bots, and backend APIs in real time.',
        purpose: 'Remove operational bottlenecks and give supervisors full SLA visibility across distributed teams.',
        functionality:
          'Dynamic case routing, SLA escalation matrices, rule engine integration, and operational heatmaps.',
        applications: 'Shared service centers, customer grievance resolution, compliance audits, and credit underwriting.',
        useCases: 'Operations hubs routing high-priority exceptions to specialist underwriters automatically.',
      },
      {
        name: 'OmniOMS — Customer Communications Management',
        category: 'Customer Experience',
        description:
          'Personalized communication hub generating compliant interactive statements, policies, and alerts across channels.',
        purpose: 'Deliver consistent, pixel-accurate regulatory and customer notifications across print, email, and mobile.',
        functionality:
          'Batch & real-time document composition, multilingual templates, interactive HTML statements, and delivery tracking.',
        applications: 'Monthly credit card statements, insurance policy schedules, utility bills, and welcome kits.',
        useCases: 'Banks delivering passwordless, mobile-friendly interactive account statements to millions of customers.',
      },
    ],
    website: 'http://www.newgensoft.com/',
    careersUrl: 'https://newgensoft.com/company/careers/',
    sources: ['https://newgensoft.com/', 'https://newgensoft.com/company/careers/'],
    isCuratedShowcase: true,
  },
];

export const getCuratedCompanyBySlug = (slug = '') =>
  COMPANY_CATALOGUE.find((item) => item.slug === String(slug).toLowerCase()) || null;

export const getCuratedCompanyByName = (name = '') => {
  const normalized = String(name).trim().toLowerCase();
  if (!normalized) return null;
  return (
    COMPANY_CATALOGUE.find(
      (item) =>
        item.name.toLowerCase() === normalized ||
        normalized.includes(item.name.toLowerCase()) ||
        (item.aliases && item.aliases.some((alias) => normalized.includes(alias)))
    ) || null
  );
};
