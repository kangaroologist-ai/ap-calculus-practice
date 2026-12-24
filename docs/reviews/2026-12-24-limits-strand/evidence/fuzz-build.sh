#!/bin/bash
# Bundles the storage, account and sync code of two checkouts for three-tabs-fuzz.mjs: build.sh <new checkout> <checkout of 1.6.0> <folder>
new=$1 old=$2 out=$3; here=$(cd "$(dirname "$0")" && pwd)
for v in new old; do
  root=${!v}
  { echo "export { loadState, saveState, replaceState, restoreBackup, resetState, validateLocalState, commitMigration, loadAccount, saveAccount, saveBackup, clearDevice } from \"$root/src/storage\";"
    echo "export { createSyncController } from \"$root/src/account\"; export { freshProgress } from \"$root/src/progress\"; export { encodeProgress, decodeProgress, makePortableProgress } from \"$root/src/transfer\";"
    [ $v = new ] && echo "export { OWN } from \"$root/src/storage\"; export { followNews } from \"$root/src/follow-tab\";"; } > "$out/entry-$v.ts"
  "$new/node_modules/.bin/esbuild" "$out/entry-$v.ts" --bundle --format=esm --platform=node "--banner:js=import { createRequire as makeRequire } from 'node:module'; const require = makeRequire(import.meta.url);" --alias:idb="$here/idb-in-memory.mjs" --outfile="$out/$v.mjs" --log-level=warning
done
