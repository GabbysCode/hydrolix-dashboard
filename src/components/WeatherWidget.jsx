import { Cloud, Sun, CloudRain, CloudSnow, CloudLightning, CloudDrizzle, MoreHorizontal, Loader2, Wind } from 'lucide-react';

function weatherCodeToIcon(code) {
  if (code <= 1) return Sun;
  if (code <= 3) return Cloud;
  if (code <= 48) return Cloud;
  if (code <= 57) return CloudDrizzle;
  if (code <= 67) return CloudRain;
  if (code <= 77) return CloudSnow;
  if (code <= 82) return CloudRain;
  if (code <= 86) return CloudSnow;
  if (code <= 99) return CloudLightning;
  return Cloud;
}

function weatherCodeToLabel(code) {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Cloudy';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow';
  if (code <= 99) return 'Storm';
  return 'Unknown';
}

export default function WeatherWidget({ weatherData, loading }) {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
            <Cloud size={14} className="text-blue-400" />
            The weather today
          </h3>
        </div>
        <div className="flex items-center justify-center py-6">
          <Loader2 size={20} className="animate-spin text-slate-400" />
        </div>
      </div>
    );
  }

  const now = new Date();
  const currentHour = now.getHours();

  const hourly = weatherData?.hourly;
  const slots = [];

  if (hourly) {
    for (let offset = 0; offset < 4; offset++) {
      const idx = currentHour + offset;
      if (idx < (hourly.time?.length || 0)) {
        const time = new Date(hourly.time[idx]);
        slots.push({
          time: offset === 0 ? 'Now' : time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
          temp: Math.round(hourly.temperature_2m?.[idx] ?? 0),
          wind: (hourly.wind_speed_10m?.[idx] ?? 0).toFixed(1),
          code: hourly.weather_code?.[idx] ?? 0,
          active: offset === 0,
        });
      }
    }
  }

  if (slots.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
            <Cloud size={14} className="text-blue-400" />
            The weather today
          </h3>
        </div>
        <div className="text-xs text-slate-400 text-center py-4">No weather data available for this location</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <Cloud size={14} className="text-blue-400" />
          The weather today
        </h3>
        <button className="text-slate-300 hover:text-slate-500 active:scale-90 transition-all cursor-pointer">
          <MoreHorizontal size={18} />
        </button>
      </div>
      <div className="flex gap-2">
        {slots.map((w, i) => {
          const Icon = weatherCodeToIcon(w.code);
          return (
            <div
              key={i}
              className={`flex-1 rounded-xl p-2.5 flex flex-col items-center gap-1.5 transition-all duration-200 cursor-default ${
                w.active
                  ? 'bg-slate-700 text-white'
                  : 'bg-slate-50 text-slate-600'
              }`}
            >
              <span className="text-[10px] font-medium">{w.time}</span>
              <Icon size={18} className={w.active ? 'text-yellow-300' : 'text-slate-400'} />
              <span className="text-xs font-semibold">{w.temp}°</span>
              <div className={`flex items-center gap-0.5 ${w.active ? 'text-white/70' : 'text-slate-400'}`}>
                <Wind size={8} />
                <span className="text-[9px]">{w.wind}m/s</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
