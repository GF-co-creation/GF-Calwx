const supportedPlatforms = new Set(['win32', 'linux']);

if (!supportedPlatforms.has(process.platform)) {
  console.error(
    `GF-Calwx packaging is supported only on Windows and Linux (current platform: ${process.platform}).`,
  );
  process.exit(1);
}
