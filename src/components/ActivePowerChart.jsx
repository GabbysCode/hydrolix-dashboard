import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { MoreHorizontal } from 'lucide-react';

export default function ActivePowerChart({ hourlyData }) {
  const chartData = (hourlyData || []).map((d) => {
    const ts = new Date(d.hourly_timestamp);
    return {
      name: ts.getHours() + ':00',
      windSpeed: Math.abs(parseFloat(d.std_sensor_E || 0) * 3).toFixed(1),
      power: Math.abs(parseFloat(d.avg_energy || 0) * 400).toFixed(0),
    };
  });

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm h-[200px] flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-700">Active Power Vs Wind Speed</h3>
        <button className="text-slate-300 hover:text-slate-500">
          <MoreHorizontal size={18} />
        </button>
      </div>
      <div className="flex items-center gap-4 mb-2">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-slate-700" />
          <span className="text-[10px] text-slate-500">Wind Speed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm bg-blue-400" />
          <span className="text-[10px] text-slate-500">Power</span>
        </div>
      </div>
      <div className="flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} barGap={1} barSize={8}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              label={{ value: 'm/s', position: 'insideTopLeft', offset: -5, style: { fontSize: 9, fill: '#94a3b8' } }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              label={{ value: 'kW', position: 'insideTopRight', offset: -5, style: { fontSize: 9, fill: '#94a3b8' } }}
            />
            <Tooltip
              contentStyle={{
                background: 'white',
                border: 'none',
                borderRadius: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                fontSize: '11px',
              }}
            />
            <Bar yAxisId="left" dataKey="windSpeed" fill="#334155" radius={[2, 2, 0, 0]} />
            <Bar yAxisId="right" dataKey="power" fill="#60a5fa" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
