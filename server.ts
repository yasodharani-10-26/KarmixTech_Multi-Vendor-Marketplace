import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { apiRouter } from './src/server/api';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Enforce body-parser
  app.use(express.json());

  // Log incoming requests
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Mount API endpoints under /api
  app.use('/api', apiRouter);

  // Healthcheck endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  // Dev or Prod Static Files / Vite Middleware
  if (process.env.NODE_ENV !== 'production') {
    console.log('Starting server in development mode (Vite middleware enabled)...');
    
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT
      },
      appType: 'spa',
    });
    
    app.use(vite.middlewares);
  } else {
    console.log('Starting server in production mode (Serving static compiler assets)...');
    
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    
    // SPA Fallback
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`  PLATFORM STARTUP SUCCESSFUL                       `);
    console.log(`  Web Server: http://0.0.0.0:${PORT}               `);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`====================================================`);
  });
}

// Global exception catcher to prevent container restart loops
process.on('uncaughtException', (err) => {
  console.error('Fatal Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Promise Rejection:', reason);
});

startServer().catch((e) => {
  console.error('Failed to start full-stack server:', e);
});
