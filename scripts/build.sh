#!/bin/sh
# Copies only the public site files into dist/ so README, brief, tests and git files are never published.
# Cloudflare Pages: build command "sh scripts/build.sh", build output directory "dist".
set -eu
cd "$(dirname "$0")/.."
rm -rf dist
mkdir -p dist
cp index.html privacy.html 404.html site-config.json robots.txt sitemap.xml _headers dist/
cp -R assets dist/assets
echo "dist/ ready: $(find dist -type f | wc -l) files"
