const crypto = require('crypto');
const QRCode = require('qrcode');
const config = require('../config/env');

/**
 * Generates a signed, short-lived QR token payload containing NO PII.
 * Payload format: { t: "QRBUS", tid: student.qrTokenId, v: student.qrVersion, exp: unixMs }
 * Signed with HMAC-SHA256.
 */
function generateSignedQrPayload(student) {
  const exp = Date.now() + config.qrTokenTtlMinutes * 60 * 1000;
  const body = {
    t: 'QRBUS',
    tid: student.qrTokenId,
    v: student.qrVersion || 1,
    exp,
  };
  const encodedBody = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', config.qrHmacSecret)
    .update(encodedBody)
    .digest('base64url');

  return `${encodedBody}.${sig}`;
}

/**
 * Verifies a signed QR token string using timing-safe comparison.
 * Returns { valid: true, tid, v, exp } or { valid: false, reason }.
 */
function verifySignedQrPayload(tokenString) {
  if (!tokenString || typeof tokenString !== 'string') {
    return { valid: false, reason: 'Empty or invalid QR token format.' };
  }

  const parts = tokenString.trim().split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Malformed QR token structure.' };
  }

  const [encodedBody, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', config.qrHmacSecret)
    .update(encodedBody)
    .digest('base64url');

  const bufA = Buffer.from(providedSig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return { valid: false, reason: 'QR signature verification failed. Possible tampering.' };
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedBody, 'base64url').toString('utf8'));
    if (parsed.t !== 'QRBUS' || !parsed.tid || !parsed.exp) {
      return { valid: false, reason: 'Invalid QR payload claims.' };
    }
    if (Date.now() > Number(parsed.exp)) {
      return { valid: false, reason: 'QR token has expired. Please refresh student QR code.' };
    }
    return { valid: true, tid: parsed.tid, v: parsed.v, exp: parsed.exp };
  } catch (_err) {
    return { valid: false, reason: 'Unable to parse QR payload.' };
  }
}

async function generateQrDataUrl(tokenString) {
  return QRCode.toDataURL(tokenString, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 260,
    color: {
      dark: '#0f294a',
      light: '#ffffff',
    },
  });
}

module.exports = {
  generateSignedQrPayload,
  verifySignedQrPayload,
  generateQrDataUrl,
};
