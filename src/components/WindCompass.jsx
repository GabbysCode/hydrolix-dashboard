import { MoreHorizontal } from 'lucide-react';

export default function WindCompass({ sensors, livePoint }) {
  const latest = livePoint || sensors?.[0];
  const windSpeed = latest ? Math.abs(parseFloat(latest.sensor_E || 0) * 4).toFixed(1) : '0.0';
  const windDir = latest ? ((parseFloat(latest.sensor_F || 0) + 3) * 30) : 0;
  const roomTemp = latest ? (12 + Math.abs(parseFloat(latest.sensor_A || 0))).toFixed(1) : '0.0';
  const activePower = latest ? Math.abs(parseFloat(latest.energy || 0) * 400).toFixed(0) : '0';

  const dirRad = (windDir * Math.PI) / 180;
  const arrowLen = 55;
  const cx = 100, cy = 100;
  const ax = cx + Math.sin(dirRad) * arrowLen;
  const ay = cy - Math.cos(dirRad) * arrowLen;

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <span className="text-blue-500">&#9679;</span> Wind Information
        </h3>
        <button className="text-slate-300 hover:text-slate-500">
          <MoreHorizontal size={18} />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <svg viewBox="0 0 200 200" className="w-40 h-40">
          {/* Compass circles */}
          <circle cx="100" cy="100" r="80" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
          <circle cx="100" cy="100" r="60" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
          <circle cx="100" cy="100" r="40" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
          <circle cx="100" cy="100" r="20" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />

          {/* Crosshairs */}
          <line x1="100" y1="15" x2="100" y2="185" stroke="#e2e8f0" strokeWidth="0.5" />
          <line x1="15" y1="100" x2="185" y2="100" stroke="#e2e8f0" strokeWidth="0.5" />
          <line x1="43" y1="43" x2="157" y2="157" stroke="#e2e8f0" strokeWidth="0.3" />
          <line x1="157" y1="43" x2="43" y2="157" stroke="#e2e8f0" strokeWidth="0.3" />

          {/* Direction labels */}
          <text x="100" y="12" fontSize="9" fill="#94a3b8" textAnchor="middle">0°</text>
          <text x="190" y="103" fontSize="9" fill="#94a3b8" textAnchor="middle">90°</text>
          <text x="100" y="196" fontSize="9" fill="#94a3b8" textAnchor="middle">180°</text>
          <text x="10" y="103" fontSize="9" fill="#94a3b8" textAnchor="middle">270°</text>

          {/* Wind direction arrow */}
          <line
            x1={cx}
            y1={cy}
            x2={ax}
            y2={ay}
            stroke="#3b82f6"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx={ax} cy={ay} r="4" fill="#3b82f6" />
          <circle cx={cx} cy={cy} r="3" fill="#3b82f6" />

          {/* Secondary direction indicator */}
          <line
            x1={cx}
            y1={cy}
            x2={cx - Math.sin(dirRad) * 30}
            y2={cy + Math.cos(dirRad) * 30}
            stroke="#93c5fd"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-2 text-center border-t border-slate-100 pt-3">
        <div>
          <div className="text-[10px] text-slate-400">Room Speed</div>
          <div className="text-sm font-semibold text-slate-700">{roomTemp}°c</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Wind Speed</div>
          <div className="text-sm font-semibold text-slate-700">{windSpeed}m/s</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Active Power</div>
          <div className="text-sm font-semibold text-slate-700">{activePower}kW</div>
        </div>
      </div>
    </div>
  );
}
