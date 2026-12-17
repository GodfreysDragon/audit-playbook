#!/usr/bin/env node
// Starts an audit in the folder you are in: node <this file> "<your request>" (--help lists the options). The
// audit-playbook plugin put this file in its data folder, which an update leaves alone. The plugin's own folder has
// another name after each update, so this file finds the current one and runs the start.mjs there.
//
// It looks in one place only, where Claude Code keeps the plugins you installed: cache/<marketplace>/<plugin>/<version>,
// beside the data folder. It does not ask Claude Code for a list, because that list also names a plugin that lies in the
// folder you are in, and someone else who can write to that folder may have put it there.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PLUGIN = 'audit-playbook';
const data = path.dirname(fileURLToPath(import.meta.url));
const folders = (dir) => {
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(dir, e.name)); } catch { return []; }
};
// The data folder is named after the plugin and its marketplace, so only that marketplace's copies count. Claude Code
// marks a copy that an update or an uninstall left behind with a file named .orphaned_at.
const copies = folders(path.resolve(data, '..', '..', 'cache'))
  .filter((dir) => `${PLUGIN}-${path.basename(dir)}`.replace(/[^A-Za-z0-9_-]/g, '-') === path.basename(data))
  .flatMap((dir) => folders(path.join(dir, PLUGIN)))
  .filter((dir) => fs.existsSync(path.join(dir, 'start.mjs')) && !fs.existsSync(path.join(dir, '.orphaned_at')))
  .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
if (!copies.length) {
  console.error('The audit-playbook plugin is not installed any more. Install it again, and type /audit in Claude Code: it prints the\ncommand that starts an audit.');
  process.exit(1);
}
await import(pathToFileURL(path.join(copies[0], 'start.mjs')).href);
