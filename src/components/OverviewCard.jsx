import { useState } from 'react';
import { RefreshCw, Zap, BarChart3, Clock, Activity, TrendingUp } from 'lucide-react';

export default function OverviewCard({ status, predictions, stats, sensors, onRefresh }) {
  const [refreshing, setRefreshing] = useState(false);

  const latestPrediction = predictions?.find(p =>
    parseInt(p.hour) === new Date().getHours() % 12
  );
  const powerKwh = latestPrediction?.prediction
    ? parseFloat(latestPrediction.prediction).toFixed(0)
    : predictions?.[0]?.prediction
      ? parseFloat(predictions[0].prediction).toFixed(0)
      : '--';

  const avgEnergy = status?.avg_energy ? parseFloat(status.avg_energy) : 0;

  const recentEnergies = (sensors || []).slice(0, 50).map(s => Math.abs(parseFloat(s.energy || 0)));
  const recentAvg = recentEnergies.length > 0
    ? recentEnergies.reduce((a, b) => a + b, 0) / recentEnergies.length
    : avgEnergy;

  const rotorRPM = (recentAvg * 80 + 8).toFixed(1);

  const maxCapacity = 1.2;
  const capacityUtil = ((recentAvg / maxCapacity) * 100).toFixed(1);

  const totalReadings = stats?.total_readings ? parseInt(stats.total_readings) : 0;
  const firstReading = stats?.first_reading ? new Date(stats.first_reading) : null;
  const lastReading = stats?.last_reading ? new Date(stats.last_reading) : null;
  const opHours = firstReading && lastReading
    ? Math.round((lastReading - firstReading) / (1000 * 60 * 60))
    : totalReadings;
  const opHoursDisplay = opHours > 1000
    ? `${(opHours).toLocaleString()}`
    : `${opHours}`;

  const totalEnergy = stats?.total_energy
    ? (parseFloat(stats.total_energy) * 100).toFixed(1)
    : '--';

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setTimeout(() => setRefreshing(false), 1000);
  };

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm flex flex-col h-full min-h-[320px]">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Overview</h3>

      <div className="flex items-center justify-center mb-4">
        <div className="relative">
          <svg viewBox="0 0 120 120" className="w-28 h-28">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#e2e8f0" strokeWidth="6" />
            <circle
              cx="60" cy="60" r="52"
              fill="none"
              stroke={parseFloat(capacityUtil) > 70 ? '#22c55e' : parseFloat(capacityUtil) > 40 ? '#3b82f6' : '#f59e0b'}
              strokeWidth="6"
              strokeDasharray={`${(Math.min(parseFloat(capacityUtil), 100) / 100) * 327} 327`}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[9px] text-slate-400 uppercase tracking-wider">Power</span>
            <span className="text-2xl font-bold text-slate-800">{powerKwh}</span>
            <span className="text-[9px] text-slate-400">kWh</span>
          </div>
        </div>
      </div>

      <button
        onClick={handleRefresh}
        disabled={refreshing}
        className="mx-auto mb-4 flex items-center gap-1.5 bg-red-50 text-red-500 text-xs font-medium px-4 py-1.5 rounded-full hover:bg-red-100 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
      >
        <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
        {refreshing ? 'Refreshing...' : 'Reload'}
      </button>

      <div className="space-y-2.5 text-xs border-t border-slate-100 pt-3">
        <OverviewRow icon={<Zap size={12} className="text-amber-500" />} label="Rotor RPM" value={`${rotorRPM} RPM`} />
        <OverviewRow icon={<BarChart3 size={12} className="text-blue-500" />} label="Capacity" value={`${capacityUtil}%`} />
        <OverviewRow icon={<Clock size={12} className="text-slate-400" />} label="Op. Hours" value={`${opHoursDisplay} hrs`} />
        <OverviewRow icon={<TrendingUp size={12} className="text-emerald-500" />} label="Total Energy" value={`${totalEnergy} kWh`} />
        <OverviewRow icon={<Activity size={12} className="text-purple-500" />} label="Readings" value={totalReadings.toLocaleString()} />
      </div>
    </div>
  );
}

function OverviewRow({ icon, label, value }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-slate-400">{label}</span>
      </div>
      <span className="font-semibold text-slate-700">{value}</span>
    </div>
  );
}
