const PDFDocument = require('pdfkit');

/**
 * Generates a clean editorial PDF Offer Letter stream using PDFKit
 * for selected candidates.
 */
const streamOfferLetterPdf = (res, { application, candidate, job, company, recruiter }) => {
  const doc = new PDFDocument({ margin: 54, size: 'A4' });
  const safeName = (candidate?.name || 'Candidate').replace(/[^a-z0-9]+/gi, '_');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="HireSphere_Offer_Letter_${safeName}.pdf"`
  );

  doc.pipe(res);

  // Header accent bar
  doc.rect(0, 0, doc.page.width, 10).fill('#F7882F');

  // Company & Platform branding
  doc
    .fillColor('#132033')
    .fontSize(22)
    .font('Helvetica-Bold')
    .text(company?.name || 'HireSphere Partner Company', 54, 48);

  doc
    .fillColor('#6B7A8F')
    .fontSize(10)
    .font('Helvetica')
    .text(
      `${company?.industry || 'Technology'}  |  ${company?.location || ''}  |  ${company?.website || ''}`,
      54,
      78
    );

  doc.moveTo(54, 104).lineTo(doc.page.width - 54, 104).strokeColor('#DCC7AA').lineWidth(1).stroke();

  const today = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  doc.fillColor('#6B7A8F').fontSize(10).text(`Date: ${today}`, 54, 122);

  doc
    .fillColor('#132033')
    .fontSize(18)
    .font('Helvetica-Bold')
    .text('OFFICIAL OFFER OF EMPLOYMENT', 54, 150);

  doc
    .fillColor('#132033')
    .fontSize(11)
    .font('Helvetica')
    .text(`Dear ${candidate?.name || 'Candidate'},`, 54, 188);

  doc.moveDown(0.8);
  doc.text(
    `We are delighted to offer you the position of ${job?.title || 'Team Member'} at ${
      company?.name || 'our company'
    }. Following your interviews and evaluation through HireSphere, our team is confident that your skills and experience will make a strong impact.`,
    { align: 'left', lineGap: 4 }
  );

  // Summary box
  const boxTop = doc.y + 18;
  doc
    .roundedRect(54, boxTop, doc.page.width - 108, 128, 6)
    .fillAndStroke('#FAF7F2', '#DCC7AA');

  const offer = application?.offerDetails || {};
  const rawSalary = offer.salary || job?.salaryDisplay || 'Competitive INR package';
  const salaryText = String(rawSalary).replace(/₹/g, 'INR ').replace(/\$/g, 'INR ');
  const joiningText = offer.joiningDate || 'To be mutually confirmed';
  const employmentText = offer.employmentType || job?.jobType || 'Full-time';
  const workModeText = job?.workMode ? `${job.workMode} — ${job.location}` : job?.location || 'Remote';

  doc.fillColor('#132033').font('Helvetica-Bold').fontSize(11);
  doc.text('Offer Summary', 72, boxTop + 16);

  doc.font('Helvetica').fontSize(10.5).fillColor('#132033');
  doc.text(`Role Title: ${job?.title || ''}`, 72, boxTop + 40);
  doc.text(`Compensation: ${salaryText}`, 72, boxTop + 58);
  doc.text(`Employment Type: ${employmentText}`, 72, boxTop + 76);
  doc.text(`Work Location: ${workModeText}`, 72, boxTop + 94);
  doc.text(`Proposed Joining Date: ${joiningText}`, 310, boxTop + 40);

  doc.y = boxTop + 148;

  if (offer.notes) {
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#132033').text('Additional Terms & Notes');
    doc.moveDown(0.4);
    doc.font('Helvetica').fontSize(10.5).fillColor('#3B495B').text(offer.notes, { lineGap: 4 });
    doc.moveDown(1);
  }

  doc
    .font('Helvetica')
    .fontSize(10.5)
    .fillColor('#132033')
    .text(
      'This offer is contingent upon standard onboarding verification and acceptance of company policies. Please reply to confirm your acceptance.',
      { lineGap: 4 }
    );

  doc.moveDown(2);
  doc.font('Helvetica-Bold').text('Warm regards,');
  doc.moveDown(0.4);
  doc.font('Helvetica-Bold').fillColor('#132033').text(recruiter?.name || 'Hiring Team');
  doc.font('Helvetica').fillColor('#6B7A8F').text(`${company?.name || ''} • Issued via HireSphere ATS`);

  doc.end();
};

module.exports = { streamOfferLetterPdf };
