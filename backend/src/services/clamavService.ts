import net from 'node:net';
import { env } from '../config/env.js';

export type ScanOutcome =
  | { status: 'clean'; detail: string }
  | { status: 'quarantined'; detail: string }
  | { status: 'pending'; detail: string };

export interface MalwareScanner {
  scanBuffer(data: Buffer): Promise<ScanOutcome>;
}

/**
 * Pure-Node ClamAV clamd TCP INSTREAM client (zero shell execution, zero command injection risk).
 * Protocol: send "zINSTREAM\0", length-prefixed chunks (uint32 BE), then zero-length chunk.
 */
class ClamAvScanner implements MalwareScanner {
  async scanBuffer(data: Buffer): Promise<ScanOutcome> {
    if (!env.CLAMAV_HOST) {
      return {
        status: 'pending',
        detail: 'ClamAV host not configured (set CLAMAV_HOST to enable live scanning).',
      };
    }

    return new Promise<ScanOutcome>((resolve) => {
      const socket = net.createConnection({ host: env.CLAMAV_HOST, port: env.CLAMAV_PORT });
      let response = '';
      let settled = false;

      const finish = (outcome: ScanOutcome) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        resolve(outcome);
      };

      socket.setTimeout(10_000, () => {
        finish({ status: 'pending', detail: 'ClamAV scan timed out.' });
      });

      socket.on('error', () => {
        finish({ status: 'pending', detail: 'ClamAV daemon unreachable.' });
      });

      socket.on('data', (chunk) => {
        response += chunk.toString('utf8');
      });

      socket.on('end', () => {
        const cleaned = response.replace(/\0/g, '').trim();
        if (cleaned.includes('OK')) {
          finish({ status: 'clean', detail: 'ClamAV: clean' });
        } else if (cleaned.includes('FOUND')) {
          finish({ status: 'quarantined', detail: `ClamAV threat detected: ${cleaned.slice(0, 120)}` });
        } else {
          finish({ status: 'pending', detail: `ClamAV unexpected response: ${cleaned.slice(0, 120)}` });
        }
      });

      socket.on('connect', () => {
        socket.write('zINSTREAM\0');
        const CHUNK_SIZE = 64 * 1024;
        for (let offset = 0; offset < data.length; offset += CHUNK_SIZE) {
          const slice = data.subarray(offset, offset + CHUNK_SIZE);
          const lenBuf = Buffer.alloc(4);
          lenBuf.writeUInt32BE(slice.length, 0);
          socket.write(lenBuf);
          socket.write(slice);
        }
        const endBuf = Buffer.alloc(4);
        endBuf.writeUInt32BE(0, 0);
        socket.write(endBuf);
      });
    });
  }
}

let activeScanner: MalwareScanner = new ClamAvScanner();

export function getMalwareScanner(): MalwareScanner {
  return activeScanner;
}

/** Used strictly by automated tests to simulate clean / infected / unavailable scans. */
export function setMalwareScannerForTesting(scanner: MalwareScanner): void {
  activeScanner = scanner;
}
