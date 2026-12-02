#!/bin/sh
# Builds the release archives for one version into dist/:
# Windows, macOS (Apple silicon and Intel) and Linux, plus SHA256SUMS.txt.
# Usage: scripts/release.sh v1.0.0
set -eu
version=${1:?podaj wersję, np. v1.0.0}
rm -rf dist
mkdir -p dist/build
for target in windows/amd64 darwin/arm64 darwin/amd64 linux/amd64; do
	os=${target%/*}
	arch=${target#*/}
	label=$os
	[ "$os" = darwin ] && label=macos
	name="heurystyka-$version-$label-$arch"
	exe=heurystyka
	[ "$os" = windows ] && exe=heurystyka.exe
	mkdir -p "dist/build/$name"
	CGO_ENABLED=0 GOOS=$os GOARCH=$arch go build -trimpath \
		-ldflags="-s -w -X main.version=$version" \
		-o "dist/build/$name/$exe" ./cmd/heurystyka
	cp LICENSE README.md "dist/build/$name/"
	if [ "$os" = windows ]; then
		(cd dist/build && zip -qr "../$name.zip" "$name")
	else
		tar -C dist/build -czf "dist/$name.tar.gz" "$name"
	fi
done
rm -rf dist/build
(cd dist && sha256sum heurystyka-* > SHA256SUMS.txt)
ls -l dist
