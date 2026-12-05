const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: Number(process.env.PORT || 5001),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'solarconnect_dev_jwt_secret_2026_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  dbPath: path.resolve(__dirname, '../../', process.env.DB_PATH || './data/solarconnect.db'),
  uploadDir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || './uploads'),
  enableDemoMode: String(process.env.ENABLE_DEMO_MODE || 'true').toLowerCase() === 'true',
  demoAdminEmail: process.env.DEMO_ADMIN_EMAIL || 'admin@solarconnect.in',
  demoAdminPassword: process.env.DEMO_ADMIN_PASSWORD || 'Admin@Solar2026',
  demoCustomerEmail: process.env.DEMO_CUSTOMER_EMAIL || 'aarav.sharma@example.com',
  demoCustomerPassword: process.env.DEMO_CUSTOMER_PASSWORD || 'Solar@User2026',
};

module.exports = config;
