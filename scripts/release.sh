#!/bin/sh
# Builds the release archives for one version into dist/: Windows and Linux,
# each for x64 and ARM, plus SHA256SUMS.txt.
# The Windows program gets the version stamped into its properties first
# (winres/make.sh, needs llvm-windres) and is built without a console window.
# Usage: scripts/release.sh v1.0.0
set -eu
version=${1:?give a version, e.g. v1.0.0}
winres/make.sh "$version"
rm -rf dist
mkdir -p dist/build
for target in windows/amd64 windows/arm64 linux/amd64 linux/arm64; do
	os=${target%/*}
	arch=${target#*/}
	name="heurystyka-$version-$os-$arch"
	exe=heurystyka
	flags="-s -w -X main.version=$version"
	if [ "$os" = windows ]; then
		exe=heurystyka.exe
		flags="$flags -H=windowsgui"
	fi
	mkdir -p "dist/build/$name"
	CGO_ENABLED=0 GOOS=$os GOARCH=$arch go build -trimpath -ldflags="$flags" \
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
