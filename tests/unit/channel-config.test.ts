import { existsSync } from 'fs';
import { mkdir, readFile, rm, writeFile } from 'fs/promises';
import { join } from 'path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { testHome, testUserData, mockLoggerWarn, mockLoggerInfo, mockLoggerError } = vi.hoisted(() => {
  const suffix = Math.random().toString(36).slice(2);
  return {
    testHome: `/tmp/clawx-channel-config-${suffix}`,
    testUserData: `/tmp/clawx-channel-config-user-data-${suffix}`,
    mockLoggerWarn: vi.fn(),
    mockLoggerInfo: vi.fn(),
    mockLoggerError: vi.fn(),
  };
});

vi.mock('os', async () => {
  const actual = await vi.importActual<typeof import('os')>('os');
  const mocked = {
    ...actual,
    homedir: () => testHome,
  };
  return {
    ...mocked,
    default: mocked,
  };
});

vi.mock('electron', () => ({
  app: {
    isPackaged: false,
    getPath: () => testUserData,
    getVersion: () => '0.0.0-test',
    getAppPath: () => '/tmp',
  },
}));

vi.mock('@electron/utils/logger', () => ({
  warn: mockLoggerWarn,
  info: mockLoggerInfo,
  error: mockLoggerError,
}));

async function readOpenClawJson(): Promise<Record<string, unknown>> {
  const content = await readFile(join(testHome, '.openclaw', 'openclaw.json'), 'utf8');
  return JSON.parse(content) as Record<string, unknown>;
}

describe('channel credential normalization and duplicate checks', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    vi.resetModules();
    await rm(testHome, { recursive: true, force: true });
    await rm(testUserData, { recursive: true, force: true });
  });

  it('assertNoDuplicateCredential detects duplicates with different whitespace', async () => {
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig('feishu', { appId: 'bot-123', appSecret: 'secret-a' }, 'agent-a');

    await expect(
      saveChannelConfig('feishu', { appId: '  bot-123  ', appSecret: 'secret-b' }, 'agent-b'),
    ).rejects.toThrow('already bound to another agent');
  });

  it('assertNoDuplicateCredential does NOT detect duplicates with different case', async () => {
    // Case-sensitive credentials (like tokens) should NOT be normalized to lowercase
    // to avoid false positives where different tokens become the same after lowercasing
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig('feishu', { appId: 'Bot-ABC', appSecret: 'secret-a' }, 'agent-a');

    // Should NOT throw - different case is considered a different credential
    await expect(
      saveChannelConfig('feishu', { appId: 'bot-abc', appSecret: 'secret-b' }, 'agent-b'),
    ).resolves.not.toThrow();
  });

  it('normalizes credential values when saving (trim only, preserve case)', async () => {
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig('feishu', { appId: '  BoT-XyZ  ', appSecret: 'secret' }, 'agent-a');

    const config = await readOpenClawJson();
    const channels = config.channels as Record<string, { accounts: Record<string, { appId?: string }> }>;
    // Should trim whitespace but preserve original case
    expect(channels.feishu.accounts['agent-a'].appId).toBe('BoT-XyZ');
  });

  it('emits warning logs when credential normalization (trim) occurs', async () => {
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig('feishu', { appId: '  BoT-Log  ', appSecret: 'secret' }, 'agent-a');

    expect(mockLoggerWarn).toHaveBeenCalledWith(
      'Normalized channel credential value for duplicate check',
      expect.objectContaining({ channelType: 'feishu', accountId: 'agent-a', key: 'appId' }),
    );
    expect(mockLoggerWarn).toHaveBeenCalledWith(
      'Normalizing channel credential value before save',
      expect.objectContaining({ channelType: 'feishu', accountId: 'agent-a', key: 'appId' }),
    );
  });
});

describe('parseDoctorValidationOutput', () => {
  it('extracts channel error and warning lines', async () => {
    const { parseDoctorValidationOutput } = await import('@electron/utils/channel-config');

    const out = parseDoctorValidationOutput(
      'feishu',
      'feishu error: token invalid\nfeishu warning: fallback enabled\n',
    );

    expect(out.undetermined).toBe(false);
    expect(out.errors).toEqual(['feishu error: token invalid']);
    expect(out.warnings).toEqual(['feishu warning: fallback enabled']);
  });

  it('falls back with hint when output has no channel signal', async () => {
    const { parseDoctorValidationOutput } = await import('@electron/utils/channel-config');

    const out = parseDoctorValidationOutput('feishu', 'all good, no channel details');

    expect(out.undetermined).toBe(true);
    expect(out.errors).toEqual([]);
    expect(out.warnings.some((w: string) => w.includes('falling back to local channel config checks'))).toBe(true);
  });

  it('falls back with hint when output is empty', async () => {
    const { parseDoctorValidationOutput } = await import('@electron/utils/channel-config');

    const out = parseDoctorValidationOutput('feishu', '   ');

    expect(out.undetermined).toBe(true);
    expect(out.errors).toEqual([]);
    expect(out.warnings.some((w: string) => w.includes('falling back to local channel config checks'))).toBe(true);
  });
});

describe('WeCom plugin configuration', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    vi.resetModules();
    await rm(testHome, { recursive: true, force: true });
    await rm(testUserData, { recursive: true, force: true });
  });

  it('sets plugins.entries.wecom.enabled when saving wecom config', async () => {
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig('wecom', { botId: 'test-bot', secret: 'test-secret' }, 'agent-a');

    const config = await readOpenClawJson();
    const plugins = config.plugins as { allow: string[], entries: Record<string, { enabled?: boolean }> };
    
    expect(plugins.allow).toContain('wecom');
    expect(plugins.entries['wecom'].enabled).toBe(true);
  });

  it('normalizes feishu plugin registration to openclaw-lark and removes built-in feishu on save', async () => {
    const { saveChannelConfig, writeOpenClawConfig } = await import('@electron/utils/channel-config');

    await writeOpenClawConfig({
      plugins: {
        enabled: true,
        allow: ['custom-plugin', 'feishu', 'feishu-openclaw-plugin'],
        entries: {
          'custom-plugin': { enabled: true },
          feishu: { enabled: true },
          'feishu-openclaw-plugin': { enabled: true },
        },
      },
    });

    await saveChannelConfig('feishu', { appId: 'test-app', appSecret: 'test-secret' }, 'default');

    const config = await readOpenClawJson();
    const plugins = config.plugins as { allow: string[]; entries: Record<string, { enabled?: boolean }> };

    expect(plugins.allow).toContain('custom-plugin');
    expect(plugins.allow).toContain('openclaw-lark');
    expect(plugins.allow).not.toContain('feishu');
    expect(plugins.allow).not.toContain('feishu-openclaw-plugin');
    expect(plugins.entries['openclaw-lark']).toEqual({ enabled: true });
    expect(plugins.entries.feishu).toBeUndefined();
    expect(plugins.entries['feishu-openclaw-plugin']).toBeUndefined();
  });

  it('saves whatsapp as an external plugin-backed channel', async () => {
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig('whatsapp', { enabled: true }, 'default');

    const config = await readOpenClawJson();
    const channels = config.channels as Record<string, { enabled?: boolean; defaultAccount?: string; accounts?: Record<string, { enabled?: boolean }> }>;
    const plugins = config.plugins as { allow: string[]; entries: Record<string, { enabled?: boolean; defaultAccount?: string; accounts?: Record<string, { enabled?: boolean }> }> };

    expect(channels.whatsapp.enabled).toBe(true);
    expect(channels.whatsapp.defaultAccount).toBe('default');
    expect(channels.whatsapp.accounts?.default?.enabled).toBe(true);
    expect(plugins.allow).toContain('whatsapp');
    expect(plugins.entries.whatsapp.enabled).toBe(true);
    expect(plugins.entries.whatsapp.accounts?.default?.enabled).toBe(true);
  });

  it('keeps whatsapp plugin registration when saving plugin-backed config', async () => {
    const { saveChannelConfig, writeOpenClawConfig } = await import('@electron/utils/channel-config');

    await writeOpenClawConfig({
      plugins: {
        enabled: true,
        allow: ['whatsapp'],
        entries: {
          whatsapp: { enabled: true },
        },
      },
    });

    await saveChannelConfig('whatsapp', { enabled: true }, 'default');

    const config = await readOpenClawJson();
    const channels = config.channels as Record<string, { enabled?: boolean }>;
    const plugins = config.plugins as { allow?: string[]; entries?: Record<string, { enabled?: boolean }> };

    expect(channels.whatsapp.enabled).toBe(true);
    expect(plugins.allow).toContain('whatsapp');
    expect(plugins.entries?.whatsapp?.enabled).toBe(true);
  });

  it('saves qqbot and discord as external plugin-backed channels', async () => {
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig('discord', { token: 'discord-token' }, 'default');
    await saveChannelConfig('whatsapp', { enabled: true }, 'default');
    await saveChannelConfig('qqbot', { appId: 'qq-app', token: 'qq-token', appSecret: 'qq-secret' }, 'default');

    const config = await readOpenClawJson();
    const channels = config.channels as Record<string, { accounts?: Record<string, unknown> }>;
    const plugins = config.plugins as { entries?: Record<string, { accounts?: Record<string, unknown> }> };

    expect(channels.qqbot.accounts?.default).toBeDefined();
    expect(plugins.entries?.discord?.accounts?.default).toBeDefined();
    expect(plugins.entries?.qqbot?.accounts?.default).toBeDefined();
    expect(plugins.entries?.whatsapp?.accounts?.default).toBeDefined();
  });

  it('saves discord guild channel allowlist without schema-invalid allow flags', async () => {
    const { saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig(
      'discord',
      { token: 'discord-token', guildId: '1438451181474287618', channelId: '1438452657525100686' },
      'default',
    );

    const config = await readOpenClawJson();
    const channels = config.channels as Record<string, {
      guilds?: Record<string, { channels?: Record<string, Record<string, unknown>> }>;
      accounts?: Record<string, {
        guilds?: Record<string, { channels?: Record<string, Record<string, unknown>> }>;
      }>;
    }>;

    const topLevelChannel = channels.discord.guilds?.['1438451181474287618'].channels?.['1438452657525100686'];
    const accountChannel = channels.discord.accounts?.default.guilds?.['1438451181474287618'].channels?.['1438452657525100686'];

    expect(topLevelChannel).toEqual({ requireMention: true });
    expect(accountChannel).toEqual({ requireMention: true });
  });

  it('persists Hi-Light as the flat single-account shape required by the plugin', async () => {
    const { getChannelFormValues, saveChannelConfig } = await import('@electron/utils/channel-config');

    await saveChannelConfig(
      'hi-light',
      { wsUrl: 'wss://example.test/socket', authToken: '  test-token  ' },
      'agent-a',
    );

    const config = await readOpenClawJson();
    const channels = config.channels as Record<string, Record<string, unknown>>;
    const plugins = config.plugins as {
      allow?: string[];
      bundledDiscovery?: string;
      entries?: Record<string, Record<string, unknown>>;
    };

    expect(channels['hi-light']).toEqual({
      enabled: true,
      wsUrl: 'wss://example.test/socket',
      authToken: 'test-token',
      dmPolicy: 'open',
      allowFrom: ['*'],
    });
    expect(channels['hi-light']).not.toHaveProperty('accounts');
    expect(channels['hi-light']).not.toHaveProperty('defaultAccount');
    expect(plugins.allow).toContain('hi-light');
    expect(plugins.bundledDiscovery).toBe('compat');
    expect(plugins.entries?.['hi-light']).toEqual({ enabled: true });
    await expect(getChannelFormValues('hi-light', 'agent-a')).resolves.toEqual({
      wsUrl: 'wss://example.test/socket',
      authToken: 'test-token',
      dmPolicy: 'open',
    });
  });

  it('migrates the old Hi-Light account map before Gateway restart', async () => {
    const { normalizeHiLightConfigInPlace } = await import('@electron/utils/hi-light-config');
    const config: Record<string, unknown> = {
      channels: {
        'hi-light': {
          enabled: true,
          wsUrl: 'wss://stale.example/socket',
          authToken: 'stale-token',
          defaultAccount: 'agent-a',
          accounts: {
            default: {
              enabled: true,
              wsUrl: 'wss://default.example/socket',
              authToken: 'default-token',
            },
            'agent-a': {
              enabled: true,
              wsUrl: 'wss://example.test/socket',
              authToken: 'test-token',
            },
          },
        },
      },
      plugins: {
        allow: ['hi-light'],
        entries: {
          'hi-light': {
            enabled: true,
            defaultAccount: 'agent-a',
            accounts: { 'agent-a': { authToken: 'test-token' } },
          },
        },
      },
    };

    expect(normalizeHiLightConfigInPlace(config)).toBe(true);
    expect((config.channels as Record<string, unknown>)['hi-light']).toEqual({
      enabled: true,
      wsUrl: 'wss://example.test/socket',
      authToken: 'test-token',
    });
    expect(config.plugins).toEqual({
      allow: ['hi-light'],
      bundledDiscovery: 'compat',
      entries: { 'hi-light': { enabled: true } },
    });
  });

  it('normalizes legacy Hi-Light data at the shared config writer boundary', async () => {
    const { writeOpenClawConfig } = await import('@electron/utils/channel-config');

    await writeOpenClawConfig({
      channels: {
        'hi-light': {
          enabled: true,
          wsUrl: 'wss://stale.example/socket',
          authToken: 'stale-token',
          defaultAccount: 'agent-a',
          accounts: {
            default: {
              enabled: true,
              wsUrl: 'wss://default.example/socket',
              authToken: 'default-token',
            },
            'agent-a': {
              enabled: true,
              wsUrl: 'wss://selected.example/socket',
              authToken: 'selected-token',
            },
          },
        },
      },
      plugins: {
        allow: ['hi-light'],
        entries: {
          'hi-light': {
            enabled: true,
            defaultAccount: 'agent-a',
            accounts: { 'agent-a': { authToken: 'selected-token' } },
          },
        },
      },
    });

    const config = await readOpenClawJson();
    expect((config.channels as Record<string, unknown>)['hi-light']).toEqual({
      enabled: true,
      wsUrl: 'wss://selected.example/socket',
      authToken: 'selected-token',
    });
    expect(config.plugins).toEqual({
      allow: ['hi-light'],
      entries: { 'hi-light': { enabled: true } },
      bundledDiscovery: 'compat',
    });
  });

  it('removes the Hi-Light plugin registration when deleting the whole channel', async () => {
    const { deleteChannelConfig, writeOpenClawConfig } = await import('@electron/utils/channel-config');

    await writeOpenClawConfig({
      channels: {
        'hi-light': {
          enabled: true,
          wsUrl: 'wss://example.test/socket',
          authToken: 'test-token',
        },
      },
      plugins: {
        allow: ['hi-light'],
        bundledDiscovery: 'compat',
        entries: { 'hi-light': { enabled: true } },
      },
    });

    await deleteChannelConfig('hi-light');

    const config = await readOpenClawJson();
    expect((config.channels as Record<string, unknown>)?.['hi-light']).toBeUndefined();
    const plugins = config.plugins as { allow?: string[]; entries?: Record<string, unknown> } | undefined;
    expect(plugins?.allow ?? []).not.toContain('hi-light');
    expect(plugins?.entries?.['hi-light']).toBeUndefined();
  });

  it('sanitizes legacy discord guild channel allow flags before writing', async () => {
    const { saveChannelConfig, writeOpenClawConfig } = await import('@electron/utils/channel-config');

    await writeOpenClawConfig({
      channels: {
        discord: {
          enabled: true,
          defaultAccount: 'default',
          token: 'discord-token',
          guilds: {
            '1438451181474287618': {
              channels: {
                '*': { allow: true, requireMention: true },
              },
            },
          },
          accounts: {
            default: {
              token: 'discord-token',
              guilds: {
                '1438451181474287618': {
                  channels: {
                    '*': { allow: true, requireMention: true },
                  },
                },
              },
            },
          },
        },
      },
    });

    await saveChannelConfig('discord', { token: 'discord-token', guildId: '1438451181474287618' }, 'default');

    const config = await readOpenClawJson();
    const channels = config.channels as Record<string, {
      guilds?: Record<string, { channels?: Record<string, Record<string, unknown>> }>;
      accounts?: Record<string, {
        guilds?: Record<string, { channels?: Record<string, Record<string, unknown>> }>;
      }>;
    }>;

    expect(channels.discord.guilds?.['1438451181474287618'].channels?.['*']).not.toHaveProperty('allow');
    expect(channels.discord.accounts?.default.guilds?.['1438451181474287618'].channels?.['*']).not.toHaveProperty('allow');
  });
});

describe('WeChat dangling plugin cleanup', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    vi.resetModules();
    await rm(testHome, { recursive: true, force: true });
    await rm(testUserData, { recursive: true, force: true });
  });

  it('removes dangling openclaw-weixin plugin registration and state when no channel config exists', async () => {
    const { cleanupDanglingWeChatPluginState, writeOpenClawConfig } = await import('@electron/utils/channel-config');

    await writeOpenClawConfig({
      plugins: {
        enabled: true,
        allow: ['openclaw-weixin'],
        entries: {
          'openclaw-weixin': { enabled: true },
        },
      },
    });

    const staleStateDir = join(testHome, '.openclaw', 'openclaw-weixin', 'accounts');
    await mkdir(staleStateDir, { recursive: true });
    await writeFile(join(staleStateDir, 'bot-im-bot.json'), JSON.stringify({ token: 'stale-token' }), 'utf8');
    await writeFile(join(testHome, '.openclaw', 'openclaw-weixin', 'accounts.json'), JSON.stringify(['bot-im-bot']), 'utf8');

    const result = await cleanupDanglingWeChatPluginState();
    expect(result.cleanedDanglingState).toBe(true);

    const config = await readOpenClawJson();
    expect(config.plugins).toBeUndefined();
    expect(existsSync(join(testHome, '.openclaw', 'openclaw-weixin'))).toBe(false);
  });
});

describe('configured channel account extraction', () => {
  beforeEach(async () => {
    vi.resetAllMocks();
    vi.resetModules();
    await rm(testHome, { recursive: true, force: true });
    await rm(testUserData, { recursive: true, force: true });
  });

  it('ignores malformed array-shaped accounts and falls back to default account', async () => {
    const { listConfiguredChannelAccountsFromConfig } = await import('@electron/utils/channel-config');

    const result = listConfiguredChannelAccountsFromConfig({
      channels: {
        feishu: {
          enabled: true,
          defaultAccount: 'default',
          accounts: [null, null, { appId: 'ghost-account' }],
          appId: 'cli_real_app',
          appSecret: 'real_secret',
        },
      },
    });

    expect(result.feishu).toEqual({
      defaultAccountId: 'default',
      accountIds: ['default'],
    });
    expect(result.feishu.accountIds).not.toContain('2');
  });

  it('keeps intentionally configured numeric account ids from object-shaped accounts', async () => {
    const { listConfiguredChannelAccountsFromConfig } = await import('@electron/utils/channel-config');

    const result = listConfiguredChannelAccountsFromConfig({
      channels: {
        feishu: {
          enabled: true,
          defaultAccount: '2',
          accounts: {
            '2': { enabled: true, appId: 'cli_numeric' },
          },
        },
      },
    });

    expect(result.feishu).toEqual({
      defaultAccountId: '2',
      accountIds: ['2'],
    });
  });
});
