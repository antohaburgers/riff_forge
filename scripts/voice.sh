#!/usr/bin/env bash
set -eu
dest="$PWD/public/chimera.wasm"
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
git clone https://github.com/jamesondh/chimera-vocal-synth.git "$temp/voice"
cp scripts/Cargo.lock "$temp/voice/Cargo.lock"
cd "$temp/voice"
git checkout 7580c2d4a6c3b2c18772b403a181a20bf285afe3 -- crates Cargo.toml
sed -i 's/, "crates\/chimera-cli".*$/]/' Cargo.toml
sed -i '/dev-dependencies/,$d' crates/chimera/Cargo.toml
cargo build --locked --release --target wasm32-unknown-unknown -p chimera-wasm
cp target/wasm32-unknown-unknown/release/chimera_wasm.wasm "$dest"
