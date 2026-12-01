const express = require('express');
const { verifyToken } = require('../middleware/auth');
const { requireOwner } = require('../middleware/owner');
const SystemMonitor = require('../models/SystemMonitor');
const { getSummary, enrichNodes } = require('../utils/powerwatch');

const router = express.Router();
const monitor = new SystemMonitor();

router.get('/stats', verifyToken, requireOwner, async (req, res) => {
  try {
    const stats = await monitor.getStats();
    res.json(stats);
  } catch (e) {
    res.status(500).json({ error: 'Failed to get system stats' });
  }
});

router.get('/nodes', verifyToken, async (req, res) => {
  try {
    const nodes = await monitor.getNodes();
    // The nodes endpoint is available to all authenticated users. PowerWatch is not.
    if (req.user?.role === 'owner') {
      const summary = await getSummary();
      return res.json(enrichNodes(nodes, summary));
    }
    res.json(nodes);
  } catch (e) {
    res.status(500).json({ error: 'Failed to get server nodes' });
  }
});

module.exports = router;
