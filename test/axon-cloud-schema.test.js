import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const migration = await readFile(
  new URL('../supabase/migrations/20261213000000_axon_cloud_foundation.sql', import.meta.url),
  'utf8'
);

test('AXON cloud tables enable owner-scoped row-level security', () => {
  for (const table of [
    'axon_projects',
    'axon_assets',
    'axon_render_jobs',
    'axon_campaigns',
    'axon_campaign_revisions'
  ]) {
    assert.match(migration, new RegExp(table), `missing table reference: ${table}`);
    assert.match(migration, /enable row level security/i);
    assert.match(migration, /auth\.uid\(\)/i);
  }
  assert.match(migration, /revoke all on table public\.%I from anon, authenticated/i);
});

test('render job state cannot be forged by an authenticated browser client', () => {
  assert.match(
    migration,
    /grant select, insert, delete on table public\.axon_render_jobs to authenticated/i
  );
  assert.doesNotMatch(
    migration,
    /grant select, insert, update, delete on table public\.axon_render_jobs to authenticated/i
  );
  assert.match(migration, /status = 'queued'/i);
  assert.match(migration, /started_at is null/i);
  assert.match(migration, /finished_at is null/i);
});

test('child rows cannot point to another user project or campaign', () => {
  assert.match(migration, /foreign key \(project_id, owner_id\) references public\.axon_projects\(id, owner_id\)/i);
  assert.match(migration, /foreign key \(campaign_id, owner_id\) references public\.axon_campaigns\(id, owner_id\)/i);
  assert.match(migration, /storage_path like owner_id::text \|\| '\/%'/i);
});

test('uploaded media uses a private bucket and per-user object paths', () => {
  assert.match(migration, /'axon-private',[\s\S]{0,100}'axon-private',[\s\S]{0,100}false/i);
  assert.match(migration, /storage\.foldername\(name\)\)\[1\] = \(select auth\.uid\(\)\)::text/i);
  for (const operation of ['select', 'insert', 'update', 'delete']) {
    assert.match(migration, new RegExp(`axon_private_objects_${operation}`, 'i'));
  }
});

test('migration does not embed provider or administrative secrets', () => {
  assert.doesNotMatch(migration, /service_role\s*[:=]\s*['"][^'"]+/i);
  assert.doesNotMatch(migration, /sk-[A-Za-z0-9]{16,}/);
  assert.doesNotMatch(migration, /eyJ[A-Za-z0-9_-]{20,}\./);
});
