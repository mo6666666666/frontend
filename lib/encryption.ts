import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'development-key-32-chars-long!';
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // GCM推荐12字节
const TAG_LENGTH = 16; // GCM标签长度16字节

// 确保密钥长度正确（32字节）
function getValidKey(): Buffer {
  let key = ENCRYPTION_KEY;
  if (key.length < 32) {
    key = key.padEnd(32, '0');
  } else if (key.length > 32) {
    key = key.substring(0, 32);
  }
  return Buffer.from(key, 'utf-8');
}

/**
 * 加密文本
 * @param text 要加密的文本
 * @returns base64编码的加密数据（格式：iv:tag:ciphertext）
 */
export function encrypt(text: string): string {
  const key = getValidKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(text, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  const tag = cipher.getAuthTag();

  // 返回 iv:tag:ciphertext 格式的base64字符串
  const result = `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted}`;
  return result;
}

/**
 * 解密文本
 * @param encryptedData base64编码的加密数据（格式：iv:tag:ciphertext）
 * @returns 解密后的文本
 */
export function decrypt(encryptedData: string): string {
  const key = getValidKey();
  const parts = encryptedData.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted data format');
  }

  const iv = Buffer.from(parts[0], 'base64');
  const tag = Buffer.from(parts[1], 'base64');
  const ciphertext = parts[2];

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * 检查文本是否需要加密/解密
 * 通过检查格式是否为 iv:tag:ciphertext
 */
export function isEncrypted(text: string): boolean {
  const parts = text.split(':');
  if (parts.length !== 3) return false;
  try {
    Buffer.from(parts[0], 'base64');
    Buffer.from(parts[1], 'base64');
    Buffer.from(parts[2], 'base64');
    return true;
  } catch {
    return false;
  }
}