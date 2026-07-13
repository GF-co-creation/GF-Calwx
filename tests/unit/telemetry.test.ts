import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  loggerDebugMock,
  loggerInfoMock,
} = vi.hoisted(() => ({
  loggerDebugMock: vi.fn(),
  loggerInfoMock: vi.fn(),
}));

vi.mock('@electron/utils/logger', () => ({
  logger: {
    debug: loggerDebugMock,
    error: vi.fn(),
    info: loggerInfoMock,
    warn: vi.fn(),
  },
}));

describe('GF-Calwx remote telemetry', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it('does not initialize a remote analytics client', async () => {
    const { captureTelemetryEvent, initTelemetry, shutdownTelemetry } = await import('@electron/utils/telemetry');
    await initTelemetry();
    captureTelemetryEvent('test_event', { source: 'unit-test' });
    await shutdownTelemetry();

    expect(loggerInfoMock).toHaveBeenCalledWith('Remote telemetry is disabled in GF-Calwx');
    expect(loggerDebugMock).toHaveBeenCalledWith(
      '[telemetry-disabled] test_event',
      { source: 'unit-test' },
    );
  });
});
