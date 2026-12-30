#!/usr/bin/env node
import { main } from '../lib/main.mjs';

main(process.argv.slice(2)).catch((e) => {
  console.error(e.code === 'ENOENT' ? `There is no ${e.path}` : e.message);
  process.exit(1);
});
