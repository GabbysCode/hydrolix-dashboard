import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Radio, Pause, Play, Wifi, WifiOff } from 'lucide-react';

const SENSORS = [
  { key: 'sensor_A', name: 'Bearing', color: '#ef4444' },
  { key: 'sensor_B', name: 'Gearbox Temp', color: '#f59e0b' },
  { key: 'sensor_C', name: 'Rotor Speed', color: '#22c55e' },
  { key: 'sensor_D', name: 'Generator Temp', color: '#3b82f6' },
  { key: 'sensor_E', name: 'Wind Speed', color: '#8b5cf6' },
  { key: 'sensor_F', name: 'Yaw System', color: '#ec4899' },
];

const ANOMALY_THRESHOLD = 3.0;
const WARNING_THRESHOLD = 2.5;

export default function LiveMonitorPanel({ streamData, latestPoint, connected, paused, onTogglePause }) {
  const chartData = streamData.map((d, i) => {
    const t = new Date(d.timestamp);
    return {
      time: `${t.getMinutes()}:${String(t.getSeconds()).padStart(2, '0')}`,
      idx: i,
      sensor_A: d.sensor_A,
      sensor_B: d.sensor_B,
      sensor_C: d.sensor_C,
      sensor_D: d.sensor_D,
      sensor_E: d.sensor_E,
      sensor_F: d.sensor_F,
      energy: d.energy,
    };
  });

  const livePower = latestPoint ? Math.abs(latestPoint.energy * 400) : 0;
  const maxCapacity = 480;
  const powerPct = Math.min(100, (livePower / maxCapacity) * 100);

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <Radio size={16} className="text-red-500" />
            Live Turbine Monitor
          </h3>
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${
            connected
              ? 'bg-red-50 text-red-600'
              : 'bg-slate-100 text-slate-400'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-red-500 animate-pulse' : 'bg-slate-400'}`} />
            {connected ? 'LIVE' : 'OFFLINE'}
          </div>
          {connected && (
            <div className="flex items-center gap-1 text-[10px] text-slate-400">
              <Wifi size={10} />
              <span>{streamData.length}pts</span>
            </div>
          )}
        </div>

        <button
          onClick={onTogglePause}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer active:scale-95 ${
            paused
              ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
          {paused ? 'Resume' : 'Pause'}
        </button>
      </div>

      <div className="grid grid-cols-[1fr_200px] gap-4">
        {/* Main scrolling multi-line chart */}
        <div>
          <div className="text-[10px] text-slate-400 font-medium mb-1">Sensor Readings (last 60s)</div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 9, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  interval={Math.max(0, Math.floor(chartData.length / 8) - 1)}
                />
                <YAxis
                  tick={{ fontSize: 9, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[-6, 6]}
                />
                <Tooltip
                  contentStyle={{
                    background: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    fontSize: '10px',
                    padding: '8px 12px',
                  }}
                />
                {SENSORS.map(s => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={s.color}
                    strokeWidth={1.5}
                    dot={false}
                    name={s.name}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div className="flex flex-wrap gap-3 mt-2">
            {SENSORS.map(s => (
              <div key={s.key} className="flex items-center gap-1">
                <div className="w-2.5 h-0.5 rounded-full" style={{ backgroundColor: s.color }} />
                <span className="text-[9px] text-slate-500">{s.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: live power gauge + energy chart */}
        <div className="flex flex-col gap-3">
          {/* Live power gauge */}
          <div className="bg-slate-50 rounded-xl p-3 flex flex-col items-center">
            <div className="text-[10px] text-slate-400 font-medium mb-1">Live Power</div>
            <div className="relative w-full">
              <svg viewBox="0 0 160 90" className="w-full">
                <path
                  d="M 15 80 A 65 65 0 0 1 145 80"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M 15 80 A 65 65 0 0 1 145 80"
                  fill="none"
                  stroke={powerPct > 70 ? '#22c55e' : powerPct > 40 ? '#3b82f6' : '#f59e0b'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(powerPct / 100) * 204} 204`}
                  className="transition-all duration-300"
                />
                <text x="80" y="68" fontSize="22" fontWeight="700" fill="#1e293b" textAnchor="middle">
                  {livePower.toFixed(0)}
                </text>
                <text x="80" y="82" fontSize="9" fill="#94a3b8" textAnchor="middle">kW</text>
              </svg>
            </div>
          </div>

          {/* Energy output sparkline */}
          <div className="bg-slate-50 rounded-xl p-3">
            <div className="text-[10px] text-slate-400 font-medium mb-1">Power Output</div>
            <div className="h-16">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData.slice(-30)}>
                  <defs>
                    <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="energy"
                    stroke="#3b82f6"
                    strokeWidth={1.5}
                    fill="url(#energyGrad)"
                    isAnimationActive={false}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Per-sensor mini sparkline cards */}
      <div className="grid grid-cols-6 gap-2 mt-4">
        {SENSORS.map(s => {
          const currentVal = latestPoint ? latestPoint[s.key] : 0;
          const absVal = Math.abs(currentVal);
          const sensorStatus = absVal > ANOMALY_THRESHOLD ? 'critical' : absVal > WARNING_THRESHOLD ? 'warning' : 'healthy';
          const statusColors = {
            critical: 'border-red-200 bg-red-50',
            warning: 'border-amber-200 bg-amber-50',
            healthy: 'border-slate-200 bg-slate-50',
          };
          const last30 = streamData.slice(-30).map((d, i) => ({ idx: i, val: d[s.key] }));

          return (
            <div key={s.key} className={`rounded-xl p-2 border ${statusColors[sensorStatus]} transition-all`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-medium text-slate-500 truncate">{s.name}</span>
                <div className={`w-1.5 h-1.5 rounded-full ${
                  sensorStatus === 'critical' ? 'bg-red-500 animate-pulse' : sensorStatus === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'
                }`} />
              </div>
              <div className="h-8">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={last30}>
                    <defs>
                      <linearGradient id={`grad_${s.key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={s.color} stopOpacity={0.2} />
                        <stop offset="95%" stopColor={s.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="val"
                      stroke={s.color}
                      strokeWidth={1}
                      fill={`url(#grad_${s.key})`}
                      isAnimationActive={false}
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="text-center">
                <span className={`text-xs font-bold ${
                  sensorStatus === 'critical' ? 'text-red-600' : sensorStatus === 'warning' ? 'text-amber-600' : 'text-slate-700'
                }`}>
                  {currentVal.toFixed(2)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
