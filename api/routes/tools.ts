import { Router } from 'express';
import { processManager } from '../services/ProcessManager.js';

const router = Router();

router.get('/configs', (req, res) => {
  res.json({ success: true, data: processManager.getConfigs() });
});

router.get('/statuses', async (req, res) => {
  try {
    const statuses = await processManager.computeStatuses();
    res.json({ success: true, data: statuses });
  } catch {
    res.json({ success: true, data: processManager.getAllStatuses() });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const statuses = await processManager.refreshStatusesAndBroadcast();
    res.json({ success: true, data: statuses });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to refresh statuses' });
  }
});

router.post('/configs', (req, res) => {
  const config = req.body;
  processManager.updateConfig(config);
  res.json({ success: true, data: config });
});

router.delete('/configs/:id', (req, res) => {
  processManager.deleteConfig(req.params.id);
  res.json({ success: true });
});

router.post('/start/:id', (req, res) => {
  const result = processManager.startProcess(req.params.id);
  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

router.post('/stop/:id', (req, res) => {
  const result = processManager.stopProcess(req.params.id);
  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

export default router;
