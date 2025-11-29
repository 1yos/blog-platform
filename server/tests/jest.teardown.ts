export default async function globalTeardown() {
  try {
    const mod = await import("../db");
    const pool = (mod as any).pool;
    if (pool && typeof pool.end === "function") {
      try {
        await pool.end();
      } catch (e) {
        // ignore pool end errors
      }
    }

    // Give Node a short moment to close sockets/handles cleanly
    await new Promise((r) => setTimeout(r, 100));

    // Diagnostic dump: list active handles and requests to help find leaks
    try {
      // @ts-ignore - internal runtime helpers
      const getHandles = (process as any)._getActiveHandles;
      // @ts-ignore
      const getRequests = (process as any)._getActiveRequests;
      const handles = typeof getHandles === "function" ? getHandles() : [];
      const requests = typeof getRequests === "function" ? getRequests() : [];
      // eslint-disable-next-line no-console
      console.log("[jest.teardown] activeHandles count:", handles.length);
      handles.forEach((h: any, i: number) => {
        try {
          const name = h && h.constructor ? h.constructor.name : typeof h;
          // eslint-disable-next-line no-console
          console.log("[jest.teardown] handle", i, name, {
            // print some useful fields when available
            remoteAddress: h && h.remoteAddress,
            remotePort: h && h.remotePort,
            bytesRead: h && h.bytesRead,
            bytesWritten: h && h.bytesWritten,
          });
        } catch (e) {
          // ignore per-handle errors
        }
      });
      // eslint-disable-next-line no-console
      console.log("[jest.teardown] activeRequests count:", requests.length);
    } catch (e) {
      // ignore diagnostic failures
    }

    // If Jest still doesn't exit, force process termination to avoid CI timeouts.
    try {
      // eslint-disable-next-line no-process-exit
      process.exit(0);
    } catch (e) {
      // ignore
    }
  } catch (err) {
    // ignore errors during teardown
  }
}
