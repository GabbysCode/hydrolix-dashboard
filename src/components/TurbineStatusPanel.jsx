import { Activity, Wifi, WifiOff, ThermometerSun, Wind, Zap, MapPin, Cpu } from 'lucide-react';

export default function TurbineStatusPanel({ status, sensors }) {
  if (!status) return null;

  const prediction = status.prediction || 'ok';
  const isHealthy = prediction === 'ok';
  const faultSensor = !isHealthy ? prediction.replace('sensor_', '').toUpperCase() : null;

  const latestSensor = sensors?.[0];
  const currentPower = latestSensor
    ? Math.abs(parseFloat(latestSensor.energy || 0) * 400).toFixed(1)
    : '0.0';

  const sensorValues = {
    A: { label: 'Bearing', value: latestSensor ? parseFloat(latestSensor.sensor_A || 0) : 0 },
    B: { label: 'Gearbox Temp', value: latestSensor ? parseFloat(latestSensor.sensor_B || 0) : 0 },
    C: { label: 'Rotor Speed', value: latestSensor ? parseFloat(latestSensor.sensor_C || 0) : 0 },
    D: { label: 'Generator Temp', value: latestSensor ? parseFloat(latestSensor.sensor_D || 0) : 0 },
    E: { label: 'Wind Speed', value: latestSensor ? parseFloat(latestSensor.sensor_E || 0) : 0 },
    F: { label: 'Yaw System', value: latestSensor ? parseFloat(latestSensor.sensor_F || 0) : 0 },
  };

  const statusColor = isHealthy ? 'emerald' : 'red';
  const statusBg = isHealthy ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200';
  const statusText = isHealthy ? 'text-emerald-700' : 'text-red-700';
  const statusDot = isHealthy ? 'bg-emerald-500' : 'bg-red-500';

  return (
    <div className={`rounded-2xl p-4 border shadow-sm ${statusBg}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${statusDot} animate-pulse`} />
          <span className={`text-sm font-semibold ${statusText}`}>
            {isHealthy ? 'Turbine Operational' : 'Turbine Alert'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin size={11} className="text-slate-400" />
          <span className="text-[10px] text-slate-500">{status.location || 'Unknown'}</span>
        </div>
      </div>

      {!isHealthy && (
        <div className="mb-3 p-2 bg-red-100 rounded-lg flex items-center gap-2">
          <WifiOff size={14} className="text-red-600 flex-shrink-0" />
          <div>
            <div className="text-[11px] font-semibold text-red-700">Sensor {faultSensor} Anomaly Detected</div>
            <div className="text-[10px] text-red-600">
              {sensorValues[faultSensor]?.label || 'Unknown'} sensor reporting abnormal readings.
              Immediate inspection recommended.
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <MiniStat
          icon={<Zap size={12} className="text-amber-500" />}
          label="Power Output"
          value={`${currentPower} kW`}
        />
        <MiniStat
          icon={<Wind size={12} className="text-blue-500" />}
          label="Wind Speed"
          value={`${Math.abs(sensorValues.E.value * 4).toFixed(1)} m/s`}
        />
        <MiniStat
          icon={<ThermometerSun size={12} className="text-orange-500" />}
          label="Bearing Temp"
          value={`${(Math.abs(sensorValues.A.value) * 15 + 40).toFixed(0)}°C`}
        />
        <MiniStat
          icon={<Cpu size={12} className="text-purple-500" />}
          label="Model"
          value={status.model || '--'}
        />
        <MiniStat
          icon={<Activity size={12} className="text-emerald-500" />}
          label="Avg Energy"
          value={`${(parseFloat(status.avg_energy || 0) * 400).toFixed(0)} kW`}
        />
        <MiniStat
          icon={<Wifi size={12} className={isHealthy ? 'text-emerald-500' : 'text-red-500'} />}
          label="Connectivity"
          value={isHealthy ? 'Online' : 'Degraded'}
        />
      </div>

      {/* Live sensor readings strip */}
      <div className="mt-3 pt-3 border-t border-slate-200/50">
        <div className="text-[10px] text-slate-500 font-medium mb-1.5">Live Sensor Readings</div>
        <div className="flex gap-1.5">
          {Object.entries(sensorValues).map(([key, { label, value }]) => {
            const isFault = faultSensor === key;
            const absVal = Math.abs(value);
            const intensity = Math.min(1, absVal / 5);
            return (
              <div
                key={key}
                className={`flex-1 rounded-lg p-1.5 text-center transition-all ${
                  isFault
                    ? 'bg-red-200 border border-red-300'
                    : absVal > 3
                      ? 'bg-amber-100 border border-amber-200'
                      : 'bg-white/60 border border-slate-200/50'
                }`}
              >
                <div className={`text-[9px] font-medium ${isFault ? 'text-red-600' : 'text-slate-400'}`}>{label}</div>
                <div className={`text-[11px] font-bold ${isFault ? 'text-red-700' : 'text-slate-700'}`}>
                  {value.toFixed(1)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function MiniStat({ icon, label, value }) {
  return (
    <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-white/50">
      {icon}
      <div>
        <div className="text-[9px] text-slate-400">{label}</div>
        <div className="text-[11px] font-semibold text-slate-700">{value}</div>
      </div>
    </div>
  );
}
