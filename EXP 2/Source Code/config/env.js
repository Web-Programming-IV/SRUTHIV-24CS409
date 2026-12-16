const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const config = {
  port: parseInt(process.env.PORT, 10) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/qr_bus_management',
  enableMemoryDbFallback: process.env.ENABLE_MEMORY_DB_FALLBACK !== 'false',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  qrHmacSecret: process.env.QR_HMAC_SECRET,
  qrTokenTtlMinutes: parseInt(process.env.QR_TOKEN_TTL_MINUTES, 10) || 30,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  routeDeviationThresholdMeters: parseInt(process.env.ROUTE_DEVIATION_THRESHOLD_METERS, 10) || 500,
  strictTimeWindow: process.env.STRICT_TIME_WINDOW !== 'false',
};

if (!config.jwtSecret) {
  throw new Error('FATAL: JWT_SECRET environment variable is required.');
}
if (!config.qrHmacSecret) {
  throw new Error('FATAL: QR_HMAC_SECRET environment variable is required.');
}

module.exports = config;
