const express = require('express');
const { nanoid } = require('nanoid');

const db = require('../db/database');
const { validateCreateLink } = require('../middleware/validate');

const router = express.Router();

// ── POST /api/links ────────────────────────────────────────────────────────
// Create a new short link
router.post('/', validateCreateLink, (req, res, next) => {
  try {
    const { url, title, custom_code } = req.validated;
    const code = custom_code ?? nanoid(7);

    // Check for custom code collision
    if (custom_code && db.getLinkByCode(custom_code)) {
      return res.status(409).json({ error: `Code "${custom_code}" is already taken.` });
    }

    const link = db.createLink({ code, original: url, title });

    res.status(201).json({
      ...link,
      short_url: `${req.baseUrl.replace('/api/links', '')}/${link.code}`,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/links ─────────────────────────────────────────────────────────
// List all links (paginated) or search
router.get('/', (req, res, next) => {
  try {
    const { q, limit = '20', offset = '0' } = req.query;

    if (q) {
      const results = db.searchLinks(String(q));
      return res.json({ links: results, total: results.length });
    }

    const lim = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const off = Math.max(parseInt(offset, 10) || 0, 0);

    res.json(db.getAllLinks({ limit: lim, offset: off }));
  } catch (err) {
    next(err);
  }
});

// ── GET /api/links/:code ───────────────────────────────────────────────────
// Get info about a single link (does NOT increment click count)
router.get('/:code', (req, res, next) => {
  try {
    const link = db.getLinkByCode(req.params.code);
    if (!link) return res.status(404).json({ error: 'Link not found.' });
    res.json(link);
  } catch (err) {
    next(err);
  }
});

// ── DELETE /api/links/:code ────────────────────────────────────────────────
// Delete a link
router.delete('/:code', (req, res, next) => {
  try {
    const deleted = db.deleteLinkByCode(req.params.code);
    if (!deleted) return res.status(404).json({ error: 'Link not found.' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
