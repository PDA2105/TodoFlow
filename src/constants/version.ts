declare const __APP_VERSION__: string | undefined;

/**
 * Reads the live extension version from manifest.json at runtime (via chrome.runtime.getManifest),
 * falling back to build-time __APP_VERSION__ in local Vite preview / test environments.
 */
export function getAppVersion(): string {
  if (
    typeof chrome !== 'undefined' &&
    typeof chrome.runtime?.getManifest === 'function'
  ) {
    const manifestVersion = chrome.runtime.getManifest()?.version;
    if (manifestVersion) {
      return manifestVersion;
    }
  }
  return typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.0';
}
