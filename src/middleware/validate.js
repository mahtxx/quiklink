const validator = require('validator');

/**
 * Validate POST /api/links body.
 * Expects: { url, title? }
 */
function validateCreateLink(req, res, next) {
  const { url, title, custom_code } = req.body ?? {};

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'url is required and must be a string.' });
  }

  const trimmed = url.trim();
  if (!validator.isURL(trimmed, { require_protocol: true })) {
    return res.status(400).json({ error: 'url must be a valid URL including http:// or https://.' });
  }

  if (trimmed.length > 2048) {
    return res.status(400).json({ error: 'url must be 2048 characters or fewer.' });
  }

  if (title !== undefined && typeof title !== 'string') {
    return res.status(400).json({ error: 'title must be a string.' });
  }

  if (title && title.length > 200) {
    return res.status(400).json({ error: 'title must be 200 characters or fewer.' });
  }

  if (custom_code !== undefined) {
    if (typeof custom_code !== 'string') {
      return res.status(400).json({ error: 'custom_code must be a string.' });
    }
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(custom_code)) {
      return res.status(400).json({
        error: 'custom_code must be 3–20 characters using only letters, numbers, hyphens, and underscores.',
      });
    }
  }

  // Attach sanitised values for the route handler
  req.validated = {
    url: trimmed,
    title: title ? validator.escape(title.trim()) : null,
    custom_code: custom_code?.trim() ?? null,
  };

  next();
}

module.exports = { validateCreateLink };
