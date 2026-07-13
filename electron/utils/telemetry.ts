import { logger } from './logger';

/** Initialize local-only metrics logging. GF-Calwx does not upload telemetry. */
export async function initTelemetry(): Promise<void> {
    logger.info('Remote telemetry is disabled in GF-Calwx');
}

export function trackMetric(event: string, properties: Record<string, unknown> = {}): void {
    logger.info(`[metric] ${event}`, properties);
}

export function captureTelemetryEvent(event: string, properties: Record<string, unknown> = {}): void {
    logger.debug(`[telemetry-disabled] ${event}`, properties);
}

/** Best-effort local telemetry shutdown. */
export async function shutdownTelemetry(): Promise<void> {
    return;
}
