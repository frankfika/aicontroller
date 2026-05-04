const baseUrl = process.env.AIM_BASE_URL || 'http://127.0.0.1:3001';

async function request(path, init) {
  const res = await fetch(`${baseUrl}${path}`, init);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
  }
  return { res, text, json };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const health = await request('/api/health');
  if (!health.res.ok) {
    throw new Error(`/api/health failed: ${health.res.status} ${health.text}`);
  }

  const aliases0 = await request('/api/aliases');
  if (!aliases0.res.ok || !aliases0.json?.success) {
    throw new Error(`/api/aliases failed: ${aliases0.res.status} ${aliases0.text}`);
  }

  const dummyId = '__smoke_dummy__';
  const nodePath = process.execPath;
  const dummyConfig = {
    id: dummyId,
    name: 'Smoke Dummy',
    command: nodePath,
    args: ['-e', "console.log('dummy-ready'); setInterval(() => console.log('dummy-tick'), 200);"],
    webUrl: ''
  };

  const save = await request('/api/tools/configs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dummyConfig)
  });
  if (!save.res.ok) {
    throw new Error(`save dummy config failed: ${save.res.status} ${save.text}`);
  }

  const start = await request(`/api/tools/start/${dummyId}`, { method: 'POST' });
  if (!start.res.ok) {
    throw new Error(`start dummy failed: ${start.res.status} ${start.text}`);
  }

  await sleep(400);

  const statuses1 = await request('/api/tools/statuses');
  if (!statuses1.res.ok || !statuses1.json?.success) {
    throw new Error(`statuses failed: ${statuses1.res.status} ${statuses1.text}`);
  }
  const s1 = statuses1.json.data.find((s) => s.id === dummyId);
  if (!s1 || s1.status !== 'running') {
    throw new Error(`dummy expected running, got: ${JSON.stringify(s1)}`);
  }

  const stop = await request(`/api/tools/stop/${dummyId}`, { method: 'POST' });
  if (!stop.res.ok) {
    throw new Error(`stop dummy failed: ${stop.res.status} ${stop.text}`);
  }

  await sleep(400);

  const statuses2 = await request('/api/tools/statuses');
  if (!statuses2.res.ok || !statuses2.json?.success) {
    throw new Error(`statuses failed: ${statuses2.res.status} ${statuses2.text}`);
  }
  const s2 = statuses2.json.data.find((s) => s.id === dummyId);
  if (!s2 || s2.status !== 'stopped') {
    throw new Error(`dummy expected stopped, got: ${JSON.stringify(s2)}`);
  }

  const del = await request(`/api/tools/configs/${dummyId}`, { method: 'DELETE' });
  if (!del.res.ok) {
    throw new Error(`delete dummy failed: ${del.res.status} ${del.text}`);
  }

  const aliasName = '__smoke_alias__';
  const upsertAlias = await request('/api/aliases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: aliasName,
      command: 'claude --dangerously-skip-permissions',
      env: {
        ANTHROPIC_BASE_URL: 'https://example.invalid',
        ANTHROPIC_AUTH_TOKEN: 'test-token-123',
      }
    })
  });
  if (!upsertAlias.res.ok) {
    throw new Error(`upsert alias failed: ${upsertAlias.res.status} ${upsertAlias.text}`);
  }

  const aliases1 = await request('/api/aliases');
  if (!aliases1.res.ok || !aliases1.json?.success) {
    throw new Error(`/api/aliases failed: ${aliases1.res.status} ${aliases1.text}`);
  }
  const found = (aliases1.json.data || []).find((a) => a.name === aliasName);
  if (!found) {
    throw new Error('smoke alias not found after upsert');
  }

  const delAlias = await request(`/api/aliases/${encodeURIComponent(aliasName)}`, { method: 'DELETE' });
  if (!delAlias.res.ok) {
    throw new Error(`delete alias failed: ${delAlias.res.status} ${delAlias.text}`);
  }

  console.log('smoke-test: OK');
}

main().catch((e) => {
  console.error('smoke-test: FAILED');
  console.error(e);
  process.exit(1);
});
