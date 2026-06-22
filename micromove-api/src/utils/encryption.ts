import crypto from 'crypto';

// Get or derive a 32-byte key
const getSecretKey = (): Buffer => {
  const rawKey = process.env.ENCRYPTION_KEY || 'default_fallback_secret_key_change_in_production';
  return crypto.scryptSync(rawKey, 'micromove-salt', 32);
};

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // Standard IV length for GCM

/**
 * Encrypts cleartext using AES-256-GCM
 * Returns string formatted as: iv:encrypted_content:auth_tag (in hex)
 */
export function encrypt(text: string): string {
  if (!text) return '';
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getSecretKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag().toString('hex');
  
  return `${iv.toString('hex')}:${encrypted}:${authTag}`;
}

/**
 * Decrypts string formatted as: iv:encrypted_content:auth_tag
 */
export function decrypt(encryptedText: string): string {
  if (!encryptedText) return '';
  const parts = encryptedText.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted text format');
  }
  
  const [ivHex, encryptedHex, authTagHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const encrypted = Buffer.from(encryptedHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const key = getSecretKey();
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted as any, undefined, 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
