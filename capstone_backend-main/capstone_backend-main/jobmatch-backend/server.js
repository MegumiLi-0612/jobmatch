// server.js
// Express app bootstrap with CORS (for Railway), Helmet, JSON body parsing,
// healthcheck, error handling, and DB connect-before-listen pattern.

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const { sequelize } = require('./config/database'); // <- make sure this file exports { sequelize }

const app = express();
const PORT = process.env.PORT || 5000; // 使用环境变量PORT（Railway自动设置）或默认5000

// If you use cookies/sessions behind Railway/Proxies
app.set('trust proxy', 1);

// ====== CORS ======
// Helmet should go first
app.use(helmet());

// CORS configuration - 临时使用宽松配置解决跨域问题
const corsOptions = {
  origin: true, // 临时允许所有来源
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization'],
  optionsSuccessStatus: 200
};

// 原来的严格配置（注释掉，等测试通过后再启用）
// const corsOptions = {
//   origin: function (origin, callback) {
//     // 允许的域名列表
//     const allowedOrigins = [
//       'http://localhost:3000',           // 本地开发
//       'http://127.0.0.1:3000',          // 本地开发
//       'https://capstonefrontend-production-4fdf.up.railway.app'  // 生产前端
//     ];
//     
//     // 允许没有origin的请求（如移动应用、Postman等）
//     if (!origin) return callback(null, true);
//     
//     if (allowedOrigins.indexOf(origin) !== -1) {
//       callback(null, true);
//     } else {
//       console.log('Blocked origin:', origin);
//       callback(new Error('Not allowed by CORS'));
//     }
//   },
//   credentials: true,
//   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization'],
//   optionsSuccessStatus: 200
// };

app.use(cors(corsOptions));

// ====== Body parsers ======
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ====== Static file serving ======
app.use('/uploads', express.static('uploads'));

// ====== Health check ======
app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true, uptime: process.uptime() });
});

// ====== API routes ======
// NOTE: Adjust to your actual router entry. If your project organizes routes differently,
// change the require path(s) below accordingly.
//try {
  // Example: an index router that mounts /auth, /jobs, etc.
  // e.g., ./routes/index.js -> module.exports = router;
  //const apiRouter = require('./routes');
  //app.use('/api/v1', apiRouter);
//} catch (err) {
  //console.warn('[WARN] API router not found or failed to load:', err.message);
  // You can comment out this block if your project always has ./routes
//}
try {
  const apiRouter = require('./routes');
  app.use('/api/v1', apiRouter);
  console.log('✅ API routes loaded successfully');
} catch (err) {
  console.error('[ERROR] API router failed to load:', err.message);
}
// ====== 404 handler ======
app.use((req, res, next) => {
  res.status(404).json({ message: 'Not Found' });
});

// ====== Error handler (last) ======
// Keep it last to catch errors from routes/middlewares
// Do NOT leak internal errors in production.
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err && err.stack ? err.stack : err);
  const status = err.status || 500;
  const msg = err.expose ? err.message : (process.env.NODE_ENV === 'development' ? String(err.message || err) : 'Internal Server Error');
  res.status(status).json({ message: msg });
});

// ====== Start server after DB is ready ======
async function startServer() {
  try {
    // Debug DB config (no password) — comment out if noisy
    console.log('[DB CONFIG]', {
      host: process.env.DB_HOST || process.env.MYSQLHOST,
      port: process.env.DB_PORT || process.env.MYSQLPORT,
      name: process.env.DB_NAME || process.env.MYSQLDATABASE,
      user: process.env.DB_USER || process.env.MYSQLUSER
    });

    console.log('🔄 Attempting to connect to database...');
    await sequelize.authenticate();
    console.log('✅ Database connection has been established successfully.');

    // If you rely on Sequelize sync for schema creation (optional)
    // await sequelize.sync({ alter: false });

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Server listening on port ${PORT}`);
      console.log(`🌐 Server accessible at: http://localhost:${PORT}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/healthz`);
    });
  } catch (error) {
    console.error('❌ Unable to start server:', error);
    
    // 如果是数据库连接问题，提供更详细的错误信息
    if (error.name === 'SequelizeConnectionError') {
      console.error('💾 Database connection failed. Please check:');
      console.error('   - Database credentials in environment variables');
      console.error('   - Database server is running');
      console.error('   - Network connectivity');
    }
    
    // 在Railway环境中，不要立即退出，给Railway一些时间来处理
    if (process.env.RAILWAY_ENVIRONMENT) {
      console.log('🚂 Running on Railway - waiting for environment setup...');
      // 等待一段时间后重试
      setTimeout(() => {
        console.log('🔄 Retrying server startup...');
        startServer();
      }, 5000);
    } else {
      process.exit(1);
    }
  }
}

// 添加优雅关闭处理
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  try {
    await sequelize.close();
    console.log('✅ Database connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

startServer();

module.exports = app;


