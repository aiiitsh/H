#!/usr/bin/env node
// Claude Code's own access to Ahmed OS data (see supabase/migrations/007_claude_api.sql). No sign-in needed.
//   node scripts/claude-api.mjs export [days] [--out file.json]   all data for the last N days (default 35)
//   node scripts/claude-api.mjs settings '{"key": value}'        set settings keys (merged into the rest); or settings @file.json
//      Lists of items with an id (companies, tasks, ...) are MERGED by id: send only the rows you changed.
//      The server replaces a whole key, so this reads the current list first. Add --replace to send a full list
//      that drops rows (asks for it on purpose). A copy of the settings is saved to private-data/backups/ first.
//   node scripts/claude-api.mjs mentor                           print your private mentor rules (see 008_mentor_notes.sql)
//   node scripts/claude-api.mjs mentor-set file.md               save/replace the mentor rules from a local file
// Reads .claude-api.json next to package.json (gitignored): { "url": "...", "anon": "sb_publishable_...", "key": "..." }
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cfg = JSON.parse(readFileSync(join(root, '.claude-api.json'), 'utf8'))

async function rpc(fn, body) {
  const res = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: cfg.anon, Authorization: `Bearer ${cfg.anon}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_key: cfg.key, ...body }),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${fn}: ${res.status} ${text}`)
  return JSON.parse(text)
}

const [cmd, arg, ...rest] = process.argv.slice(2)
if (cmd === 'export') {
  const data = await rpc('claude_export', { p_days: Number(arg) || 35 })
  const out = rest[0] === '--out' ? rest[1] : arg === '--out' ? rest[0] : null
  const json = JSON.stringify(data, null, 2)
  if (out) { writeFileSync(out, json); console.log(`saved ${out}`) } else console.log(json)
} else if (cmd === 'settings') {
  // `settings @file.json` reads the patch from a file (large patches don't fit on a command line)
  const patch = JSON.parse(arg.startsWith('@') ? readFileSync(arg.slice(1), 'utf8') : arg)
  const replace = rest.includes('--replace')
  const current = (await rpc('claude_export', { p_days: 1 }))?.app_state?.settings ?? {}
  const dir = join(root, 'private-data', 'backups')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, `settings-${new Date().toISOString().replace(/[:.]/g, '-')}.json`), JSON.stringify(current))
  for (const [k, v] of Object.entries(patch)) {
    const old = current[k]
    const byId = (a) => Array.isArray(a) && a.length > 0 && a.every((x) => x && typeof x === 'object' && 'id' in x)
    if (!byId(old) || !Array.isArray(v) || (v.length && !byId(v))) continue
    if (replace) {
      if (v.length < old.length) console.log(`${k}: replacing ${old.length} rows with ${v.length} (--replace)`)
      continue
    }
    const changed = new Map(v.map((x) => [x.id, x]))
    const merged = old.map((x) => changed.get(x.id) ?? x)
    for (const x of v) if (!old.some((o) => o.id === x.id)) merged.push(x)
    patch[k] = merged
    console.log(`${k}: merged ${v.length} rows by id (${old.length} → ${merged.length})`)
  }
  const settings = await rpc('claude_patch_settings', { p_patch: patch })
  console.log(`saved: ${Object.keys(patch).join(', ')} (settings now has ${Object.keys(settings).length} keys)`)
} else if (cmd === 'mentor') {
  const text = await rpc('claude_get_mentor', {})
  console.log(text ?? '(no mentor rules saved yet: run mentor-set <file>)')
} else if (cmd === 'mentor-set') {
  if (!arg) { console.log('usage: mentor-set <file.md>'); process.exit(1) }
  const r = await rpc('claude_set_mentor', { p_content: readFileSync(arg, 'utf8') })
  console.log(`saved mentor rules (${r.saved_chars} characters)`)
} else {
  console.log('usage: node scripts/claude-api.mjs export [days] [--out file.json] | settings \'{"key": value}\' | mentor | mentor-set <file>')
  process.exit(1)
}
