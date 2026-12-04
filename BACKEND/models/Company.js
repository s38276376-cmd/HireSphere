const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Company description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    logo: {
      type: String,
      default: '',
    },
    coverImage: {
      type: String,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    careersUrl: {
      type: String,
      trim: true,
      default: '',
    },
    legalName: {
      type: String,
      trim: true,
      default: '',
    },
    products: [
      {
        type: String,
        trim: true,
      },
    ],
    sources: [
      {
        type: String,
        trim: true,
      },
    ],
    isCuratedProfile: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDemoRecord: {
      type: Boolean,
      default: false,
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Company location is required'],
      trim: true,
      index: true,
    },
    size: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '500-1000', '501-1000', '1000+'],
      default: '51-200',
    },
    foundedYear: {
      type: Number,
      min: 1800,
      max: 2100,
    },
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    verificationNotes: {
      type: String,
      trim: true,
      default: '',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  {
    timestamps: true,
  }
);

companySchema.pre('validate', function generateSlug(next) {
  if (this.isModified('name') || !this.slug) {
    const base = (this.name || 'company')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const suffix = this._id ? String(this._id).slice(-5) : Math.floor(1000 + Math.random() * 9000);
    this.slug = `${base}-${suffix}`;
  }
  next();
});

companySchema.index({ name: 'text', industry: 'text', location: 'text', description: 'text' });

module.exports = mongoose.model('Company', companySchema);
