import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../services/api';

// Small data-loading hook: { data, loading, error, reload }. Re-fetches when url changes.
export default function useFetch(url) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const load = useCallback(async () => {
    if (!url) return;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const { data } = await api.get(url);
      setState({ data, loading: false, error: '' });
    } catch (e) {
      setState({ data: null, loading: false, error: errMsg(e) });
    }
  }, [url]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
