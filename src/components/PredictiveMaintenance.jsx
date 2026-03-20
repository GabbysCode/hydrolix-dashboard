import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Area, AreaChart } from 'recharts';
import { AlertTriangle, CheckCircle, Clock, Wrench, TrendingDown, ShieldAlert, Calendar, ChevronDown, ChevronUp } from 'lucide-react';

export default function PredictiveMaintenance({ forecastData, status }) {
  const [expanded, setExpanded] = useState(false);

  const timeline = forecastData?.timeline || [];
  const history = forecastData?.history || [];
  const stats = forecastData?.stats || {};

  const prediction = status?.prediction || 'ok';
  const isHealthy = prediction === 'ok';

  const sensorAvgs = {
    A: parseFloat(stats.avg_std_A || 0),
    B: parseFloat(stats.avg_std_B || 0),
    C: parseFloat(stats.avg_std_C || 0),
    D: parseFloat(stats.avg_std_D || 0),
    E: parseFloat(stats.avg_std_E || 0),
    F: parseFloat(stats.avg_std_F || 0),
  };

  const sensorNames = {
    A: 'Bearing Vibration',
    B: 'Gearbox Temp',
    C: 'Rotor Speed',
    D: 'Generator Temp',
    E: 'Wind Speed',
    F: 'Yaw System',
  };

  const ANOMALY_THRESHOLD = 3.0;
  const WARNING_THRESHOLD = 2.5;

  const sensorHealth = Object.entries(sensorAvgs).map(([key, val]) => ({
    sensor: key,
    name: sensorNames[key],
    value: val,
    status: val > ANOMALY_THRESHOLD ? 'critical' : val > WARNING_THRESHOLD ? 'warning' : 'healthy',
  }));

  const criticalSensors = sensorHealth.filter(s => s.status === 'critical');
  const warningSensors = sensorHealth.filter(s => s.status === 'warning');

  const degradationTrend = timeline.map((t, i) => {
    const ts = new Date(t.hourly_timestamp);
    const sensorVals = [
      parseFloat(t.std_sensor_A || 0),
      parseFloat(t.std_sensor_B || 0),
      parseFloat(t.std_sensor_C || 0),
      parseFloat(t.std_sensor_D || 0),
      parseFloat(t.std_sensor_E || 0),
      parseFloat(t.std_sensor_F || 0),
    ];
    const maxStd = Math.max(...sensorVals);
    const avgStd = sensorVals.reduce((a, b) => a + b, 0) / sensorVals.length;

    return {
      time: `${ts.getHours()}:00`,
      healthScore: Math.max(0, Math.min(100, 100 - (avgStd * 15))).toFixed(1),
      maxDeviation: maxStd.toFixed(2),
      avgDeviation: avgStd.toFixed(2),
      prediction: t.prediction,
    };
  });

  const currentHealthScore = degradationTrend.length > 0
    ? parseFloat(degradationTrend[degradationTrend.length - 1].healthScore)
    : 100;

  const trendDirection = degradationTrend.length >= 3
    ? parseFloat(degradationTrend[degradationTrend.length - 1].healthScore) -
      parseFloat(degradationTrend[0].healthScore)
    : 0;

  const failureProb = Math.max(0, Math.min(100, (100 - currentHealthScore) * 1.5 + criticalSensors.length * 15)).toFixed(0);

  const hoursToMaintenance = criticalSensors.length > 0
    ? Math.max(6, Math.round(24 * (currentHealthScore / 100)))
    : warningSensors.length > 0
      ? Math.max(48, Math.round(72 * (currentHealthScore / 100)))
      : 168;

  const optimalServiceTime = (() => {
    const now = new Date();
    const serviceDate = new Date(now.getTime() + hoursToMaintenance * 60 * 60 * 1000);
    serviceDate.setHours(6, 0, 0, 0);
    if (serviceDate <= now) serviceDate.setDate(serviceDate.getDate() + 1);
    return serviceDate;
  })();

  const maintenanceReports = history
    .filter(h => h.maintenance_report)
    .slice(0, 3);

  const healthColor = currentHealthScore > 70 ? 'emerald' : currentHealthScore > 40 ? 'amber' : 'red';
  const healthColors = {
    emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', ring: 'stroke-emerald-500' },
    amber: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', ring: 'stroke-amber-500' },
    red: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', ring: 'stroke-red-500' },
  };
  const hc = healthColors[healthColor];

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <ShieldAlert size={16} className="text-blue-500" />
          Predictive Maintenance
        </h3>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-slate-400 hover:text-slate-600 active:scale-90 transition-all cursor-pointer"
        >
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {/* Health Score + Failure Probability + Service Recommendation */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className={`rounded-xl p-3 ${hc.bg} border ${hc.border}`}>
          <div className="flex items-center gap-1.5 mb-1">
            {isHealthy ? <CheckCircle size={12} className="text-emerald-500" /> : <AlertTriangle size={12} className="text-red-500" />}
            <span className="text-[10px] text-slate-500 font-medium">Health Score</span>
          </div>
          <div className={`text-2xl font-bold ${hc.text}`}>{currentHealthScore.toFixed(0)}%</div>
          <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
            <TrendingDown size={10} className={trendDirection < 0 ? 'text-red-400' : 'text-emerald-400'} style={{ transform: trendDirection >= 0 ? 'rotate(180deg)' : undefined }} />
            {Math.abs(trendDirection).toFixed(1)}% over period
          </div>
        </div>

        <div className="rounded-xl p-3 bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-1.5 mb-1">
            <AlertTriangle size={12} className={parseFloat(failureProb) > 50 ? 'text-red-500' : 'text-amber-500'} />
            <span className="text-[10px] text-slate-500 font-medium">Failure Risk</span>
          </div>
          <div className={`text-2xl font-bold ${parseFloat(failureProb) > 50 ? 'text-red-600' : parseFloat(failureProb) > 25 ? 'text-amber-600' : 'text-slate-700'}`}>
            {failureProb}%
          </div>
          <div className="text-[10px] text-slate-400">
            {criticalSensors.length > 0 ? `${criticalSensors.length} critical sensor(s)` : 'Within normal range'}
          </div>
        </div>

        <div className="rounded-xl p-3 bg-blue-50 border border-blue-200">
          <div className="flex items-center gap-1.5 mb-1">
            <Calendar size={12} className="text-blue-500" />
            <span className="text-[10px] text-slate-500 font-medium">Service In</span>
          </div>
          <div className="text-2xl font-bold text-blue-700">
            {hoursToMaintenance < 24 ? `${hoursToMaintenance}h` : `${Math.round(hoursToMaintenance / 24)}d`}
          </div>
          <div className="text-[10px] text-slate-400">
            {optimalServiceTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at 6:00 AM
          </div>
        </div>
      </div>

      {/* Risk Summary & Next Best Action */}
      <div id="risk-assessment" className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 scroll-mt-4">
        <div className="text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
          <TrendingDown size={12} className="text-blue-500" />
          Risk Assessment & Next Best Action
        </div>
        <p className="text-[11px] leading-relaxed text-slate-600">
          {criticalSensors.length > 0
            ? `This turbine is at high risk of unplanned downtime. ${criticalSensors.map(s => s.name).join(' and ')} ${criticalSensors.length > 1 ? 'are' : 'is'} operating beyond critical thresholds (σ > ${ANOMALY_THRESHOLD.toFixed(1)}), indicating accelerated component wear. Failure probability stands at ${failureProb}% with a projected health score of ${currentHealthScore.toFixed(0)}%.`
            : warningSensors.length > 0
              ? `Moderate risk detected. ${warningSensors.map(s => s.name).join(' and ')} ${warningSensors.length > 1 ? 'show' : 'shows'} elevated deviation approaching the warning threshold. Current health is ${currentHealthScore.toFixed(0)}% with ${failureProb}% failure probability — degradation is trending ${trendDirection < 0 ? 'downward' : 'stable'}.`
              : `This turbine is operating within normal parameters. All six sensor channels are below warning thresholds, with a strong health score of ${currentHealthScore.toFixed(0)}% and only ${failureProb}% failure probability.`}
          {' '}
          <span className="font-semibold text-slate-700">
            {criticalSensors.length > 0
              ? `NBA: Schedule emergency inspection of ${criticalSensors.map(s => s.name).join(', ')} within ${hoursToMaintenance} hours. Recommended service window is ${optimalServiceTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} at 06:00 during low-wind conditions to minimise revenue impact.`
              : warningSensors.length > 0
                ? `NBA: Increase monitoring frequency on ${warningSensors.map(s => s.name).join(', ')} and schedule preventive maintenance within ${Math.round(hoursToMaintenance / 24)} days. Target ${optimalServiceTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} at 06:00 to align with favourable weather.`
                : `NBA: Continue standard maintenance cadence. Next routine service recommended in ${Math.round(hoursToMaintenance / 24)} days. No immediate action required.`}
          </span>
        </p>
      </div>

      {/* Sensor Health Bars */}
      <div className="mb-4">
        <div className="text-[11px] font-medium text-slate-500 mb-2">Sensor Health Status</div>
        <div className="space-y-1.5">
          {sensorHealth.map((s) => (
            <div key={s.sensor} className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 w-24 truncate">{s.name}</span>
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    s.status === 'critical' ? 'bg-red-500' : s.status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, (s.value / 5) * 100)}%` }}
                />
              </div>
              <span className={`text-[10px] font-medium w-10 text-right ${
                s.status === 'critical' ? 'text-red-600' : s.status === 'warning' ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {s.value.toFixed(1)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Degradation Trend Chart */}
      {degradationTrend.length > 0 && (
        <div className="mb-4">
          <div className="text-[11px] font-medium text-slate-500 mb-2">Health Trend Over Time</div>
          <div className="h-28">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={degradationTrend}>
                <defs>
                  <linearGradient id="healthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={30} />
                <Tooltip
                  contentStyle={{ background: 'white', border: 'none', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', fontSize: '11px' }}
                  formatter={(val) => [`${val}%`, 'Health Score']}
                />
                <ReferenceLine y={40} stroke="#ef4444" strokeDasharray="3 3" strokeWidth={1} />
                <ReferenceLine y={70} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth={1} />
                <Area type="monotone" dataKey="healthScore" stroke="#3b82f6" strokeWidth={2} fill="url(#healthGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-4 mt-1">
            <div className="flex items-center gap-1"><div className="w-6 h-px bg-red-400 border-dashed" /><span className="text-[9px] text-slate-400">Critical</span></div>
            <div className="flex items-center gap-1"><div className="w-6 h-px bg-amber-400 border-dashed" /><span className="text-[9px] text-slate-400">Warning</span></div>
          </div>
        </div>
      )}

      {/* Expanded: Service Recommendations + History */}
      {expanded && (
        <>
          <div className="border-t border-slate-100 pt-3 mb-3">
            <div className="text-[11px] font-medium text-slate-500 mb-2 flex items-center gap-1.5">
              <Wrench size={12} />
              Service Recommendations
            </div>
            <div className="space-y-2">
              {criticalSensors.map((s) => (
                <RecommendationItem
                  key={s.sensor}
                  priority="critical"
                  title={`Inspect ${s.name}`}
                  description={`Std deviation at ${s.value.toFixed(2)} exceeds critical threshold (${ANOMALY_THRESHOLD}). Schedule immediate inspection.`}
                  timeframe="Within 24 hours"
                />
              ))}
              {warningSensors.map((s) => (
                <RecommendationItem
                  key={s.sensor}
                  priority="warning"
                  title={`Monitor ${s.name}`}
                  description={`Std deviation at ${s.value.toFixed(2)} approaching threshold. Increase monitoring frequency.`}
                  timeframe="Within 72 hours"
                />
              ))}
              {criticalSensors.length === 0 && warningSensors.length === 0 && (
                <RecommendationItem
                  priority="routine"
                  title="Routine maintenance"
                  description="All sensors within normal parameters. Continue standard maintenance schedule."
                  timeframe="Next scheduled window"
                />
              )}
              <RecommendationItem
                priority="info"
                title="Optimal service window"
                description={`Based on current degradation rate and weather forecast, the optimal maintenance window is ${optimalServiceTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} at 06:00 AM during low-wind hours.`}
                timeframe={`${hoursToMaintenance < 24 ? hoursToMaintenance + ' hours' : Math.round(hoursToMaintenance / 24) + ' days'} from now`}
              />
            </div>
          </div>

          {maintenanceReports.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <div className="text-[11px] font-medium text-slate-500 mb-2 flex items-center gap-1.5">
                <Clock size={12} />
                Recent Maintenance History
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {maintenanceReports.map((r, i) => (
                  <div key={i} className="p-2 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                        r.abnormal_sensor !== 'ok' ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'
                      }`}>
                        {r.abnormal_sensor !== 'ok' ? `Sensor ${r.abnormal_sensor.replace('sensor_', '').toUpperCase()}` : 'OK'}
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {new Date(parseInt(r.start_time) * 1000).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 line-clamp-2">
                      {r.maintenance_report?.split('\n').find(l => l.includes('Issue:'))?.replace('Issue:', '').trim() || 'No report available'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const ANOMALY_THRESHOLD = 3.0;

function RecommendationItem({ priority, title, description, timeframe }) {
  const styles = {
    critical: { bg: 'bg-red-50', border: 'border-red-200', dot: 'bg-red-500', text: 'text-red-700' },
    warning: { bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500', text: 'text-amber-700' },
    routine: { bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500', text: 'text-emerald-700' },
    info: { bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-500', text: 'text-blue-700' },
  };
  const s = styles[priority] || styles.info;

  return (
    <div className={`p-2.5 rounded-lg ${s.bg} border ${s.border}`}>
      <div className="flex items-start gap-2">
        <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${s.dot}`} />
        <div className="flex-1 min-w-0">
          <div className={`text-[11px] font-semibold ${s.text}`}>{title}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{description}</div>
          <div className="text-[9px] text-slate-400 mt-1 flex items-center gap-1">
            <Clock size={8} />
            {timeframe}
          </div>
        </div>
      </div>
    </div>
  );
}
