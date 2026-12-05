const express = require('express');
const { authenticate } = require('../middleware/auth');
const { addClient } = require('../utils/sse');

const router = express.Router();

router.get('/stream', authenticate, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  addClient({
    res,
    userId: req.user.id,
    role: req.user.role,
  });
});

module.exports = router;
