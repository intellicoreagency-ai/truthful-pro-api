/** Which probe a scanner request must wait for before it may run.
 *  - /scan needs ClamAV itself ready (/ready runs a real clamd scan), so a verdict is never faked.
 *  - /inspect only needs the bridge process listening (/health): reading document text does not use
 *    ClamAV, so it must not wait for clamd signature loading. (Upload still scans before inspecting;
 *    the instant check at pick-time is unchanged in that respect.)
 *  - /warm waits for nothing: it only starts the container and answers. */
export const probeFor = (path: string): '/ready' | '/health' | null =>
  path === '/scan' ? '/ready' : path === '/inspect' ? '/health' : null
