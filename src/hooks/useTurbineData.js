import { useState, useEffect, useCallback, useRef } from 'react';

export function useFetch(url, options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    if (!url) return;
    try {
      setLoading(true);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData };
}

export function useTurbines() {
  return useFetch('/api/turbines');
}

export function useTurbineStatus(turbineId) {
  return useFetch(turbineId ? `/api/turbine/${turbineId}/status` : null);
}

export function useTurbineSensors(turbineId, limit = 100) {
  return useFetch(turbineId ? `/api/turbine/${turbineId}/sensors?limit=${limit}` : null);
}

export function useTurbineHourly(turbineId) {
  return useFetch(turbineId ? `/api/turbine/${turbineId}/hourly` : null);
}

export function useTurbineHistory(turbineId) {
  return useFetch(turbineId ? `/api/turbine/${turbineId}/history` : null);
}

export function usePredictions() {
  return useFetch('/api/predictions');
}

export function useTurbineStats(turbineId) {
  return useFetch(turbineId ? `/api/turbine/${turbineId}/stats` : null);
}

export function useAllTurbineStatuses() {
  return useFetch('/api/turbines/status');
}

export function useWeather(lat, lon) {
  return useFetch(lat && lon ? `/api/weather?lat=${lat}&lon=${lon}` : null);
}

export function useMaintenanceForecast(turbineId) {
  return useFetch(turbineId ? `/api/turbine/${turbineId}/maintenance-forecast` : null);
}

const MAX_STREAM_POINTS = 60;

export function useStreamData(turbineId) {
  const [streamData, setStreamData] = useState([]);
  const [latestPoint, setLatestPoint] = useState(null);
  const [connected, setConnected] = useState(false);
  const [paused, setPaused] = useState(false);
  const esRef = useRef(null);
  const pausedRef = useRef(false);

  pausedRef.current = paused;

  useEffect(() => {
    if (!turbineId) {
      setConnected(false);
      setStreamData([]);
      setLatestPoint(null);
      return;
    }

    const es = new EventSource(`/api/stream/${turbineId}`);
    esRef.current = es;

    es.onopen = () => setConnected(true);

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'connected') return;
        if (pausedRef.current) return;

        setLatestPoint(data);
        setStreamData(prev => {
          const next = [...prev, data];
          return next.length > MAX_STREAM_POINTS ? next.slice(-MAX_STREAM_POINTS) : next;
        });
      } catch {}
    };

    es.onerror = () => setConnected(false);

    return () => {
      es.close();
      esRef.current = null;
      setConnected(false);
    };
  }, [turbineId]);

  const togglePause = useCallback(() => setPaused(p => !p), []);

  return { streamData, latestPoint, connected, paused, togglePause };
}
