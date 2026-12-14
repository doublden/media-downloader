# Loaded by the macOS entry points. No system installation or PATH changes outside this shell.
runtime="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node"
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 22 ? 1 : 0)'; then
  export PATH="$runtime/bin:$PATH"
fi
if ! command -v node >/dev/null || ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 22 ? 1 : 0)'; then
  echo "Нужен Node.js 22+ / Install Node.js 22+ (24 LTS recommended)"
  exit 1
fi
run_pnpm() {
  if command -v pnpm >/dev/null; then pnpm "$@"
  elif [ -f "$runtime/node_modules/pnpm/bin/pnpm.cjs" ]; then node "$runtime/node_modules/pnpm/bin/pnpm.cjs" "$@"
  elif command -v corepack >/dev/null; then corepack pnpm "$@"
  else echo "Нужен pnpm / Install pnpm 9.6.0"; return 1
  fi
}
