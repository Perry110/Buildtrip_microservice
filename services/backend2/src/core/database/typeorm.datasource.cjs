const path = require('path');
const { config } = require('dotenv');

const websitePlatformRoot = process.env.WEBSITE_PLATFORM_ROOT
  ? path.resolve(process.env.WEBSITE_PLATFORM_ROOT)
  : path.resolve(process.cwd(), '..', '..');

config({ path: path.join(websitePlatformRoot, '.env.local') });
const nodeEnv = process.env.NODE_ENV;
if (nodeEnv) {
  config({ path: path.join(websitePlatformRoot, `.env.${nodeEnv}`) });
}
config({ path: path.join(websitePlatformRoot, '.env.backend2') });
config({ path: path.join(websitePlatformRoot, '.env') });

const { DataSource } = require('typeorm');

const isProduction = process.env.NODE_ENV === 'production';

module.exports = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '15432', 10),
  username: process.env.DB_USERNAME || process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '123',
  database: process.env.DB_DATABASE || process.env.DB_NAME || 'buildtrip',
  synchronize: false,
  logging: process.env.DB_LOGGING === 'true',
  ssl: isProduction ? { rejectUnauthorized: false } : false,
  entities: ['dist/**/*.orm-entity.js'],
  migrations: ['dist/core/database/migrations/*.js'],
});
