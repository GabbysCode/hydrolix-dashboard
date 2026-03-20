import { useState } from 'react';
import { Search, Bell, ChevronDown, Wind, Camera, Box } from 'lucide-react';

export default function Header({ turbines, selectedTurbine, onSelectTurbine, onSearch }) {
  const [viewMode, setViewMode] = useState('camera');
  const [searchValue, setSearchValue] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  const selected = turbines?.find(t => t.turbine_id === selectedTurbine);

  const today = new Date();
  const dateStr = today.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

  const handleSearch = (e) => {
    setSearchValue(e.target.value);
    onSearch?.(e.target.value);
  };

  const handleSearchSubmit = (e) => {
    if (e.key === 'Enter') {
      const match = turbines?.find(t =>
        t.location?.toLowerCase().includes(searchValue.toLowerCase()) ||
        t.turbine_id?.includes(searchValue)
      );
      if (match?.turbine_id) onSelectTurbine(match.turbine_id);
    }
  };

  return (
    <header className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 cursor-pointer select-none">
          <Wind className="text-slate-700" size={28} />
          <span className="text-xl font-bold text-slate-700 tracking-tight">Megacorp</span>
        </div>
        <div className="relative">
          <select
            value={selectedTurbine || ''}
            onChange={(e) => onSelectTurbine(e.target.value)}
            className="appearance-none bg-slate-700 text-white text-sm pl-4 pr-8 py-2 rounded-xl cursor-pointer font-medium focus:ring-2 focus:ring-blue-400 focus:outline-none transition-all"
          >
            <option value="">Select Turbine</option>
            {turbines?.map((t, i) => (
              <option key={t.turbine_id || i} value={t.turbine_id}>
                {t.location} {t.turbine_id ? `(${t.turbine_id.slice(0, 8)})` : ''}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white pointer-events-none" />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-2 shadow-sm">
          <div className="flex items-center gap-1 border-r pr-3 border-slate-200">
            <button
              onClick={() => setViewMode('camera')}
              className={`text-xs font-medium flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-200 cursor-pointer active:scale-95 ${
                viewMode === 'camera'
                  ? 'bg-slate-100 text-slate-700 shadow-sm'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Camera size={12} />
              Camera
            </button>
            <button
              onClick={() => setViewMode('model')}
              className={`text-xs font-medium flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all duration-200 cursor-pointer active:scale-95 ${
                viewMode === 'model'
                  ? 'bg-slate-100 text-slate-700 shadow-sm'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Box size={12} />
              Model
            </button>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search turbines..."
              value={searchValue}
              onChange={handleSearch}
              onKeyDown={handleSearchSubmit}
              className="text-sm bg-transparent outline-none w-32 text-slate-600 placeholder:text-slate-300 focus:w-44 transition-all"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl px-4 py-2 shadow-sm flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">{dateStr}</span>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-9 h-9 bg-white rounded-xl flex items-center justify-center shadow-sm text-slate-400 hover:text-slate-600 active:scale-95 transition-all duration-200 cursor-pointer"
          >
            <Bell size={18} />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] text-white flex items-center justify-center font-bold">3</span>
          </button>
          {showNotifications && (
            <div className="absolute right-0 top-12 w-72 bg-white rounded-xl shadow-xl border border-slate-100 p-3 z-50">
              <div className="text-xs font-semibold text-slate-700 mb-2">Notifications</div>
              <div className="space-y-2">
                <NotifItem color="red" text="Sensor F anomaly detected on current turbine" time="2m ago" />
                <NotifItem color="amber" text="Maintenance window recommended within 48hrs" time="1h ago" />
                <NotifItem color="blue" text="Power prediction model updated" time="3h ago" />
              </div>
            </div>
          )}
        </div>

        <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-blue-600 rounded-xl flex items-center justify-center text-white text-sm font-bold shadow-sm cursor-pointer hover:shadow-md active:scale-95 transition-all">
          G
        </div>
      </div>
    </header>
  );
}

function NotifItem({ color, text, time }) {
  const dotColors = { red: 'bg-red-500', amber: 'bg-amber-500', blue: 'bg-blue-500' };
  return (
    <div className="flex items-start gap-2 p-2 rounded-lg hover:bg-slate-50 cursor-pointer transition">
      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${dotColors[color]}`} />
      <div>
        <div className="text-[11px] text-slate-600">{text}</div>
        <div className="text-[10px] text-slate-400">{time}</div>
      </div>
    </div>
  );
}
