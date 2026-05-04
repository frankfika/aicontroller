import { Router } from 'express';
import { aliasManager } from '../services/AliasManager.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    data: aliasManager.listPublic(),
    zshSourceLine: aliasManager.getZshSourceLine(),
  });
});

router.post('/', (req, res) => {
  try {
    const { name, command, env } = req.body || {};
    const saved = aliasManager.upsert({ name, command, env });
    res.json({ success: true, data: { name: saved.name } });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e?.message || 'Invalid alias' });
  }
});

router.delete('/:name', (req, res) => {
  try {
    aliasManager.remove(req.params.name);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e?.message || 'Invalid alias' });
  }
});

router.post('/sync', (req, res) => {
  try {
    aliasManager.generateZsh();
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Sync failed' });
  }
});

export default router;

