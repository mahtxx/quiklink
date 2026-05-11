require('dotenv').config();

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const linksRouter = require('./routes/links');
const { errorHandler, notFound } = require('./middleware/errors');
const db = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

// ── Middleware ─────────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Rate limiting: 100 req / 15 min per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use(limiter);

// ── Routes ─────────────────────────────────────────────────────────────────

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// API docs (basic)
app.get('/', (_req, res) => {
  res.json({
    name: 'quiklink API',
    version: '1.0.0',
    base_url: BASE_URL,
    endpoints: {
      'POST   /api/links':          'Create a short link  { url, title?, custom_code? }',
      'GET    /api/links':          'List all links        ?q=search&limit=20&offset=0',
      'GET    /api/links/:code':    'Get link details',
      'DELETE /api/links/:code':    'Delete a link',
      'GET    /:code':              'Redirect to original URL',
    },
  });
});

// Link API
app.use('/api/links', linksRouter);

// ── Redirect ───────────────────────────────────────────────────────────────
// Must come after /api routes so it doesn't catch them
app.get('/:code', (req, res, next) => {
  const { code } = req.params;

  // Ignore common browser/tool requests
  if (['favicon.ico', 'robots.txt', 'sitemap.xml'].includes(code)) {
    return res.status(404).send();
  }

  try {
    const link = db.getLinkByCode(code);
    if (!link) return res.status(404).json({ error: `Short link "${code}" not found.` });

    db.incrementClicks(code);
    res.redirect(301, link.original);
  } catch (err) {
    next(err);
  }
});

// ── Error handling ─────────────────────────────────────────────────────────

app.use(notFound);
app.use(errorHandler);

// ── Start ──────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n  quiklink running at ${BASE_URL}`);
  console.log(`  POST ${BASE_URL}/api/links  →  create a short link`);
  console.log(`  GET  ${BASE_URL}/api/links  →  list all links`);
  console.log(`  GET  ${BASE_URL}/:code      →  redirect\n`);
});

module.exports = app; // for testing
