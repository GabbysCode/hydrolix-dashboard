import { useState } from 'react';
import { ChevronLeft, ChevronRight, X, Eye, EyeOff } from 'lucide-react';

const turbineImages = [
  'https://images.unsplash.com/photo-1532601224476-15c79f2f7a51?w=1200&q=80',
  'https://images.unsplash.com/photo-1548337138-e87d889cc369?w=1200&q=80',
  'https://images.unsplash.com/photo-1558449028-b53a39d100fc?w=1200&q=80',
];

export default function HeroSection({ status, sensors, turbines, selectedTurbine, onPrev, onNext }) {
  const [imageIndex, setImageIndex] = useState(0);
  const [showStatus, setShowStatus] = useState(true);

  const currentTurbine = turbines?.find(t => t.turbine_id === selectedTurbine);
  const turbineName = currentTurbine?.location || currentTurbine?.model || selectedTurbine;

  const latestEnergy = sensors?.[0]?.energy;
  const powerKw = latestEnergy ? (Math.abs(parseFloat(latestEnergy)) * 200).toFixed(1) : '0.0';

  const totalEnergyGWh = sensors
    ? (sensors.reduce((sum, s) => sum + Math.abs(parseFloat(s.energy || 0)), 0) * 0.05).toFixed(1)
    : '0.0';

  const prediction = status?.prediction || 'ok';
  const isActive = prediction === 'ok';
  const energyPct = latestEnergy ? Math.min(95, Math.floor(Math.abs(parseFloat(latestEnergy)) * 100 + 60)) : 86;

  const sensorStds = status ? {
    A: parseFloat(status.std_sensor_A || 0),
    B: parseFloat(status.std_sensor_B || 0),
    C: parseFloat(status.std_sensor_C || 0),
    D: parseFloat(status.std_sensor_D || 0),
    E: parseFloat(status.std_sensor_E || 0),
    F: parseFloat(status.std_sensor_F || 0),
  } : null;

  const highVarianceSensor = sensorStds
    ? Object.entries(sensorStds).sort((a, b) => b[1] - a[1])[0]
    : null;

  const converterStatus = isActive
    ? (sensorStds && sensorStds.F > 3 ? 'Degraded' : 'Running')
    : 'Stopped';

  const warningCount = sensorStds
    ? Object.values(sensorStds).filter(v => v > 3).length
    : 0;

  const handlePrevImage = () => {
    setImageIndex((prev) => (prev - 1 + turbineImages.length) % turbineImages.length);
  };

  const handleNextImage = () => {
    setImageIndex((prev) => (prev + 1) % turbineImages.length);
  };

  const handlePrevTurbine = () => {
    if (onPrev) onPrev();
    else handlePrevImage();
  };

  const handleNextTurbine = () => {
    if (onNext) onNext();
    else handleNextImage();
  };

  return (
    <div className="relative rounded-2xl overflow-hidden h-[200px] bg-gradient-to-br from-sky-200 via-sky-300 to-blue-400 shadow-sm">
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-700"
        style={{ backgroundImage: `url('${turbineImages[imageIndex]}')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-sky-400/40 via-transparent to-white/10" />

      <div className="relative z-10 p-4 h-full flex flex-col justify-between">
        <div className="flex gap-2 self-start">
          <div className="bg-white/20 backdrop-blur-md rounded-lg px-3 py-1.5">
            <div className="text-[9px] text-white/80 uppercase tracking-wider">Power (10m)</div>
            <div className="text-lg font-bold text-white">{powerKw}kw</div>
          </div>
          <div className="bg-white/20 backdrop-blur-md rounded-lg px-3 py-1.5">
            <div className="text-[9px] text-white/80 uppercase tracking-wider">Total Energy</div>
            <div className="text-lg font-bold text-white">{totalEnergyGWh}GWh</div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            onClick={handlePrevTurbine}
            className="w-8 h-8 bg-white/20 backdrop-blur-md rounded-lg flex items-center justify-center text-white hover:bg-white/40 active:scale-90 transition-all cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={handleNextTurbine}
            className="w-8 h-8 bg-white/20 backdrop-blur-md rounded-lg flex items-center justify-center text-white hover:bg-white/40 active:scale-90 transition-all cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
          {selectedTurbine && (
            <div className="bg-white/20 backdrop-blur-md rounded-lg px-2.5 py-1 ml-1">
              <span className="text-[10px] text-white/80 font-medium tracking-wide">
                {turbineName || selectedTurbine}
              </span>
            </div>
          )}
          <div className="flex gap-1 ml-2">
            {turbineImages.map((_, i) => (
              <button
                key={i}
                onClick={() => setImageIndex(i)}
                className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                  i === imageIndex ? 'bg-white scale-125' : 'bg-white/40 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {showStatus && (
        <div className="absolute right-3 top-3 bottom-3 w-48 bg-white/95 backdrop-blur-sm rounded-xl p-3 shadow-lg z-10">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-700">Status</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                isActive
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-red-100 text-red-700'
              }`}>
                {isActive ? 'Active' : 'Fault'}
              </span>
            </div>
            <button
              onClick={() => setShowStatus(false)}
              className="text-slate-300 hover:text-slate-500 active:scale-90 transition-all cursor-pointer"
            >
              <X size={12} />
            </button>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <StatusRow label="Energy Received" value={`${energyPct}%`} />
            <StatusRow label="Rotor" value={sensorStds && sensorStds.C > 3 ? 'Variable Pitch' : 'Pitch Control'} />
            <StatusRow label="Nacelle" value={sensorStds && sensorStds.E > 2.5 ? 'Yaw Adjusting' : 'On Wind'} />
            <StatusRow label="Converter" value={converterStatus} valueColor={converterStatus === 'Degraded' ? 'text-amber-600' : undefined} />
            <StatusRow
              label="Warnings"
              value={warningCount > 0 ? `${String(warningCount).padStart(2, '0')}` : '00'}
              valueColor={warningCount > 0 ? 'text-amber-600' : undefined}
            />
            {!isActive && (
              <div className="mt-1 p-1.5 bg-red-50 rounded-lg">
                <div className="text-[9px] text-red-600 font-medium">
                  Anomaly: Sensor {prediction.replace('sensor_', '').toUpperCase()}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!showStatus && (
        <button
          onClick={() => setShowStatus(true)}
          className="absolute right-3 top-3 w-8 h-8 bg-white/80 backdrop-blur-sm rounded-lg flex items-center justify-center z-10 text-slate-500 hover:bg-white active:scale-90 transition-all cursor-pointer shadow-md"
        >
          <Eye size={14} />
        </button>
      )}
    </div>
  );
}

function StatusRow({ label, value, valueColor }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-400">{label}</span>
      <span className={`font-medium ${valueColor || 'text-slate-700'}`}>{value}</span>
    </div>
  );
}
