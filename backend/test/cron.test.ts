import { describe, expect, it } from 'bun:test';
import { startCronWorker } from '../src/schedule/cron.worker.js';

describe('cron worker lifecycle', () => {
  it('starts without MongoDB and can be stopped cleanly', async () => {
    const worker = startCronWorker(5);
    await Bun.sleep(20);

    expect(() => worker.stop()).not.toThrow();
    expect(() => worker.stop()).not.toThrow();
  });
});
