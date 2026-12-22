import { useRef, useState } from 'react';

export type Message = { ok: boolean; text: string } | null;

/**
 * Runs one change at a time: a second click while one is on its way does nothing. The answer, or the
 * server's error, becomes `msg`. The flag is a ref because a disabled button only shows after a render.
 */
export function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Message>(null);
  const run = async (action: () => Promise<unknown>, done?: string) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMsg(null);
    try {
      await action();
      if (done) setMsg({ ok: true, text: done });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return { busy, msg, run };
}
