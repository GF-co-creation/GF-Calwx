export const HI_LIGHT_CHANNEL_ID = 'hi-light';

const DEFAULT_ACCOUNT_ID = 'default';
const HI_LIGHT_CHANNEL_KEYS = [
  'enabled',
  'wsUrl',
  'authToken',
  'reconnectIntervalMs',
  'maxReconnectIntervalMs',
  'dmPolicy',
  'allowFrom',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function normalizeHiLightChannelSection(
  value: unknown,
  preferredAccountId?: string,
): Record<string, unknown> {
  if (!isRecord(value)) return {};

  const accounts = isRecord(value.accounts) ? value.accounts : undefined;
  const configuredDefault = typeof value.defaultAccount === 'string' && value.defaultAccount.trim()
    ? value.defaultAccount.trim()
    : undefined;
  const candidateIds = [configuredDefault, preferredAccountId, DEFAULT_ACCOUNT_ID]
    .filter((accountId): accountId is string => Boolean(accountId));
  const selectedAccount = candidateIds
    .map((accountId) => accounts?.[accountId])
    .find(isRecord)
    ?? Object.values(accounts ?? {}).find(isRecord)
    ?? {};
  const merged = { ...value, ...selectedAccount };
  const normalized: Record<string, unknown> = {};

  for (const key of HI_LIGHT_CHANNEL_KEYS) {
    if (merged[key] !== undefined) {
      normalized[key] = merged[key];
    }
  }

  return normalized;
}

export function normalizeHiLightConfigInPlace(config: Record<string, unknown>): boolean {
  let modified = false;
  const channels = isRecord(config.channels) ? config.channels : undefined;
  const section = channels?.[HI_LIGHT_CHANNEL_ID];

  if (section !== undefined) {
    const normalized = normalizeHiLightChannelSection(section);
    if (JSON.stringify(normalized) !== JSON.stringify(section)) {
      channels![HI_LIGHT_CHANNEL_ID] = normalized;
      modified = true;
    }
  }

  const plugins = isRecord(config.plugins) ? config.plugins : undefined;
  const allow = Array.isArray(plugins?.allow)
    ? plugins.allow.filter((pluginId): pluginId is string => typeof pluginId === 'string')
    : [];
  if (plugins && allow.length > 0 && plugins.bundledDiscovery === undefined) {
    plugins.bundledDiscovery = 'compat';
    modified = true;
  }

  const entries = isRecord(plugins?.entries) ? plugins.entries : undefined;
  const pluginEntry = entries?.[HI_LIGHT_CHANNEL_ID];
  if (isRecord(pluginEntry)) {
    for (const key of ['accounts', 'defaultAccount']) {
      if (key in pluginEntry) {
        delete pluginEntry[key];
        modified = true;
      }
    }
  }

  return modified;
}
