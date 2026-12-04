const crypto = require('crypto');
const mongoose = require('mongoose');

const ALGORITHM = 'aes-256-gcm';

const getEncryptionKey = () => {
  const secret =
    process.env.GOOGLE_TOKEN_SECRET ||
    process.env.JWT_SECRET ||
    'hiresphere-dev-google-token-secret';
  return crypto.createHash('sha256').update(secret).digest();
};

const encryptToken = (plainText) => {
  if (!plainText) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(plainText), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
};

const decryptToken = (payload) => {
  if (!payload || !payload.includes(':')) return '';
  const parts = payload.split(':');
  if (parts.length !== 3) return '';
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
};

const googleOAuthTokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    googleEmail: {
      type: String,
      trim: true,
      default: '',
    },
    encryptedAccessToken: {
      type: String,
      default: '',
      select: false,
    },
    encryptedRefreshToken: {
      type: String,
      default: '',
      select: false,
    },
    tokenType: {
      type: String,
      default: 'Bearer',
    },
    scope: {
      type: String,
      default: '',
    },
    expiresAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['connected', 'expired', 'revoked', 'missing_scope'],
      default: 'connected',
    },
    lastRefreshedAt: {
      type: Date,
    },
    lastError: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

googleOAuthTokenSchema.statics.encryptToken = encryptToken;
googleOAuthTokenSchema.statics.decryptToken = decryptToken;

module.exports = mongoose.model('GoogleOAuthToken', googleOAuthTokenSchema);
