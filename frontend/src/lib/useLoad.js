import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads data with an async function; reload() fetches again. When the inputs change while an
 * earlier request is still running, only the latest request's result is kept (a slow, older
 * response must not overwrite newer data, e.g. after changing a filter).
 */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const latest = useRef(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  const reload = useCallback(() => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true }));
    return run()
      .then((data) => { if (id === latest.current) setState({ data, error: null, loading: false }); })
      .catch((error) => { if (id === latest.current) setState({ data: null, error, loading: false }); });
  }, [run]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}
