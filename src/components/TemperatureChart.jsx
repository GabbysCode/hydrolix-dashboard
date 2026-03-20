import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Thermometer, MoreHorizontal } from 'lucide-react';

const COLORS = ['#cbd5e1', '#93c5fd', '#60a5fa', '#3b82f6'];

export default function TemperatureChart({ sensors, livePoint }) {
  const latest = livePoint || sensors?.[0];

  const data = [
    { name: 'Bearing', temp: latest ? Math.abs(parseFloat(latest.sensor_A || 0) * 15 + 40).toFixed(0) : 69 },
    { name: 'Ambient', temp: latest ? Math.abs(parseFloat(latest.sensor_B || 0) * 8 + 25).toFixed(0) : 27 },
    { name: 'Rotor', temp: latest ? Math.abs(parseFloat(latest.sensor_C || 0) * 10 + 30).toFixed(0) : 33 },
    { name: 'Storer', temp: latest ? Math.abs(parseFloat(latest.sensor_D || 0) * 6 + 20).toFixed(0) : 29 },
  ];

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
          <Thermometer size={14} className="text-blue-400" />
          Temperature
        </h3>
        <button className="text-slate-300 hover:text-slate-500">
          <MoreHorizontal size={18} />
        </button>
      </div>
      <div className="h-28">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barSize={24}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis hide />
            <Tooltip
              contentStyle={{
                background: 'white',
                border: 'none',
                borderRadius: '10px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                fontSize: '11px',
              }}
              formatter={(val) => [`${val}°C`, 'Temperature']}
            />
            <Bar dataKey="temp" radius={[6, 6, 6, 6]}>
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-center gap-4 mt-1">
        {data.map((d, i) => (
          <span key={i} className="text-[10px] text-slate-400 font-medium">{d.temp}°C</span>
        ))}
      </div>
    </div>
  );
}
