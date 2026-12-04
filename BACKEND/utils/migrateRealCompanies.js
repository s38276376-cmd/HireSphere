const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const FEATURED_COMPANIES = require('../config/featuredCompanies');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

/**
 * Replaces legacy demonstration company records (RetailPulse Cloud, LedgerStack Labs,
 * Meridian Mobility) IN PLACE while preserving their MongoDB _ids, jobs, applications,
 * and recruiter links, and upserts the remaining four real companies from the
 * centralised featuredCompanies catalogue without duplicates.
 */
const migrateRealCompanies = async () => {
  await connectDB();

  const bySlug = new Map(FEATURED_COMPANIES.map((c) => [c.slug, c]));

  const inPlaceReplacements = [
    {
      match: {
        $or: [
          { name: /RetailPulse Cloud/i },
          { slug: /^codehouse/i },
          { slug: 'porter' },
        ],
      },
      data: bySlug.get('porter'),
    },
    {
      match: {
        $or: [
          { name: /LedgerStack Labs/i },
          { slug: /^pixelcraft/i },
          { slug: 'finbox' },
        ],
      },
      data: bySlug.get('finbox'),
    },
    {
      match: {
        $or: [
          { name: /Meridian Mobility/i },
          { slug: /^apextech/i },
          { slug: 'capillary-technologies' },
        ],
      },
      data: bySlug.get('capillary-technologies'),
    },
  ];

  const preservedCompanyIds = [];

  for (const item of inPlaceReplacements) {
    const { data } = item;
    const existing = await Company.findOne(item.match);
    const updateFields = {
      name: data.name,
      slug: data.slug,
      legalName: data.legalName,
      industry: data.industry,
      location: data.location,
      website: data.website,
      careersUrl: data.careersUrl,
      size: data.size,
      foundedYear: data.foundedYear,
      description: data.description,
      products: data.products,
      sources: data.sources,
      isCuratedProfile: true,
      isDemoRecord: false,
      verificationStatus: 'pending',
      verificationNotes:
        'Featured company profile; not a verified third-party HireSphere employer account.',
    };

    if (existing) {
      await Company.updateOne(
        { _id: existing._id },
        {
          $set: updateFields,
          $unset: { verifiedBy: '', verifiedAt: '' },
        }
      );
      preservedCompanyIds.push(existing._id);
      console.log(`Updated in place: ${existing._id} -> ${data.name}`);
    } else {
      const created = await Company.create(updateFields);
      preservedCompanyIds.push(created._id);
      console.log(`Inserted missing curated record: ${data.name}`);
    }
  }

  // Add/upsert the four additional featured real companies without duplicates
  const additionalSlugs = [
    'pine-labs',
    'persistent',
    'asm-technologies',
    'newgen-software-technologies',
  ];

  for (const slug of additionalSlugs) {
    const data = bySlug.get(slug);
    const existing = await Company.findOne({
      $or: [{ slug: data.slug }, { name: new RegExp(`^${data.name}$`, 'i') }],
    });
    const payload = {
      name: data.name,
      slug: data.slug,
      legalName: data.legalName,
      industry: data.industry,
      location: data.location,
      website: data.website,
      careersUrl: data.careersUrl,
      size: data.size,
      foundedYear: data.foundedYear,
      description: data.description,
      products: data.products,
      sources: data.sources,
      isCuratedProfile: true,
      isDemoRecord: false,
      verificationStatus: 'pending',
      verificationNotes:
        'Featured company profile; not a verified third-party HireSphere employer account.',
    };

    if (existing) {
      await Company.updateOne(
        { _id: existing._id },
        { $set: payload, $unset: { verifiedBy: '', verifiedAt: '' } }
      );
      console.log(`Synchronized existing curated record: ${data.name}`);
    } else {
      const created = await Company.create(payload);
      console.log(`Added curated company record: ${created._id} (${data.name})`);
    }
  }

  // Mark existing sample jobs on migrated workspaces as demonstration listings & clean legacy text
  const legacyReplacements = [
    [/Meridian Mobility\s*\(Demo Employer\)/gi, 'HireSphere demonstration ATS workspace'],
    [/LedgerStack Labs\s*\(Demo Employer\)/gi, 'HireSphere demonstration ATS workspace'],
    [/RetailPulse Cloud\s*\(Demo Employer\)/gi, 'HireSphere demonstration ATS workspace'],
    [/Meridian Mobility’s|Meridian Mobility's|Meridian Mobility/gi, 'HireSphere’s demonstration suite'],
    [/LedgerStack Labs’|LedgerStack Labs's|LedgerStack Labs/gi, 'HireSphere’s demonstration suite'],
    [/RetailPulse Cloud’s|RetailPulse Cloud's|RetailPulse Cloud/gi, 'HireSphere’s demonstration suite'],
    [/\bApexTech\b|\bPixelCraft\b|\bCodehouse\b/gi, 'HireSphere demonstration ATS'],
  ];

  const cleanText = (str = '') =>
    legacyReplacements.reduce((acc, [pattern, repl]) => acc.replace(pattern, repl), str);

  const jobs = await Job.find({ companyId: { $in: preservedCompanyIds } });
  for (const job of jobs) {
    job.isDemoListing = true;
    job.description = cleanText(job.description);
    await job.save();
  }
  console.log(`Marked ${jobs.length} existing sample jobs as demonstration listings.`);

  const notifications = await Notification.find({
    message: /Meridian|LedgerStack|RetailPulse|ApexTech|PixelCraft|Codehouse/i,
  });
  for (const n of notifications) {
    n.message = cleanText(n.message);
    await n.save();
  }

  const logs = await ActivityLog.find({
    description: /Meridian|LedgerStack|RetailPulse|ApexTech|PixelCraft|Codehouse/i,
  });
  for (const log of logs) {
    log.description = cleanText(log.description);
    await log.save();
  }

  const finalCompanies = await Company.find()
    .select('name slug verificationStatus isCuratedProfile')
    .lean();
  console.log('Final companies in DB:', JSON.stringify(finalCompanies, null, 2));

  await mongoose.connection.close();
};

migrateRealCompanies().catch((err) => {
  console.error('Real companies migration error:', err);
  process.exit(1);
});
