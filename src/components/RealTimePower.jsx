import { MoreHorizontal } from 'lucide-react';

export default function RealTimePower({ sensors, status, livePoint }) {
  const source = livePoint || sensors?.[0];
  const latestEnergy = source?.energy;
  const gaugeValue = latestEnergy ? Math.abs(parseFloat(latestEnergy) * 400) : 0;
  const displayValue = Math.round(gaugeValue);
  const maxCapacity = 1200;
  const percentage = ((gaugeValue / maxCapacity) * 100).toFixed(1);

  const recentEnergies = (sensors || []).slice(0, 15).map(s => Math.abs(parseFloat(s.energy || 0)) * 400);
  const avgPower = recentEnergies.length > 0
    ? (recentEnergies.reduce((a, b) => a + b, 0) / recentEnergies.length).toFixed(1)
    : '0.0';

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <span className="text-blue-500">&#9679;</span> Real-Time Power
        </h3>
        <button className="text-slate-300 hover:text-slate-500">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="relative w-48 h-32">
          <svg viewBox="0 0 200 120" className="w-full h-full">
            <defs>
              <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#e2e8f0" />
                <stop offset="50%" stopColor="#60a5fa" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
            <path
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 20 100 A 80 80 0 0 1 180 100"
              fill="none"
              stroke="url(#gaugeGrad)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${(gaugeValue / maxCapacity) * 251} 251`}
            />
            {/* Tick labels */}
            <text x="10" y="112" fontSize="8" fill="#94a3b8" textAnchor="middle">0</text>
            <text x="40" y="55" fontSize="8" fill="#94a3b8" textAnchor="middle">200</text>
            <text x="75" y="30" fontSize="8" fill="#94a3b8" textAnchor="middle">400</text>
            <text x="100" y="22" fontSize="8" fill="#94a3b8" textAnchor="middle">600</text>
            <text x="130" y="30" fontSize="8" fill="#94a3b8" textAnchor="middle">800</text>
            <text x="160" y="55" fontSize="8" fill="#94a3b8" textAnchor="middle">1000</text>
            <text x="192" y="112" fontSize="8" fill="#94a3b8" textAnchor="middle">1.2k</text>
            {/* Center text */}
            <text x="100" y="85" fontSize="28" fontWeight="700" fill="#1e293b" textAnchor="middle">{displayValue}</text>
            <text x="100" y="102" fontSize="10" fill="#3b82f6" textAnchor="middle">{percentage}%</text>
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-2 mt-2 text-xs border-t border-slate-100 pt-3">
        <StatItem label="Gauge Value" value={`${(gaugeValue / 1000).toFixed(0)}k W`} />
        <StatItem label="Capacity Percentage" value={`${percentage}%`} />
        <StatItem label="Gauge Range" value="0 - 1.2MW" />
        <StatItem label="Avg Power (15 min)" value={`${avgPower}kW`} />
      </div>
    </div>
  );
}

function StatItem({ label, value }) {
  return (
    <div>
      <div className="text-slate-400 text-[10px]">{label}</div>
      <div className="font-semibold text-slate-700">{value}</div>
    </div>
  );
}
