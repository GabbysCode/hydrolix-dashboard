import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, Loader2, Bot, User, Wrench } from 'lucide-react';

const SERVICE_KEYWORDS = [
  'optimal', 'service', 'maintenance', 'schedule', 'when should',
  'best time', 'service time', 'service window', 'next maintenance',
  'when to service', 'repair', 'inspect', 'recommended time',
];

const ANOMALY_THRESHOLD = 3.0;
const WARNING_THRESHOLD = 2.5;

const SENSOR_NAMES = {
  A: 'Bearing Vibration',
  B: 'Gearbox Temperature',
  C: 'Rotor Speed',
  D: 'Generator Temperature',
  E: 'Wind Speed',
  F: 'Yaw System',
};

function buildServiceResponse(forecastData, status) {
  if (!forecastData || !status) {
    return 'I don\'t have enough data for this turbine yet. Please select a turbine and wait for the predictive maintenance data to load.';
  }

  const timeline = forecastData.timeline || [];
  const history = forecastData.history || [];
  const stats = forecastData.stats || {};
  const prediction = status.prediction || 'ok';
  const isHealthy = prediction === 'ok';
  const location = status.location || 'Unknown';
  const turbineId = status.turbine_id?.slice(0, 8) || 'N/A';

  const sensorAvgs = {
    A: parseFloat(stats.avg_std_A || 0),
    B: parseFloat(stats.avg_std_B || 0),
    C: parseFloat(stats.avg_std_C || 0),
    D: parseFloat(stats.avg_std_D || 0),
    E: parseFloat(stats.avg_std_E || 0),
    F: parseFloat(stats.avg_std_F || 0),
  };

  const sensorHealth = Object.entries(sensorAvgs).map(([key, val]) => ({
    sensor: key,
    name: SENSOR_NAMES[key],
    value: val,
    status: val > ANOMALY_THRESHOLD ? 'critical' : val > WARNING_THRESHOLD ? 'warning' : 'healthy',
  }));

  const criticalSensors = sensorHealth.filter(s => s.status === 'critical');
  const warningSensors = sensorHealth.filter(s => s.status === 'warning');

  const degradationTrend = timeline.map((t) => {
    const sensorVals = [
      parseFloat(t.std_sensor_A || 0),
      parseFloat(t.std_sensor_B || 0),
      parseFloat(t.std_sensor_C || 0),
      parseFloat(t.std_sensor_D || 0),
      parseFloat(t.std_sensor_E || 0),
      parseFloat(t.std_sensor_F || 0),
    ];
    const avgStd = sensorVals.reduce((a, b) => a + b, 0) / sensorVals.length;
    return Math.max(0, Math.min(100, 100 - avgStd * 15));
  });

  const currentHealthScore = degradationTrend.length > 0
    ? degradationTrend[degradationTrend.length - 1]
    : 100;

  const failureProb = Math.max(0, Math.min(100, (100 - currentHealthScore) * 1.5 + criticalSensors.length * 15));

  const hoursToMaintenance = criticalSensors.length > 0
    ? Math.max(6, Math.round(24 * (currentHealthScore / 100)))
    : warningSensors.length > 0
      ? Math.max(48, Math.round(72 * (currentHealthScore / 100)))
      : 168;

  const now = new Date();
  const serviceDate = new Date(now.getTime() + hoursToMaintenance * 60 * 60 * 1000);
  serviceDate.setHours(6, 0, 0, 0);
  if (serviceDate <= now) serviceDate.setDate(serviceDate.getDate() + 1);

  const formattedDate = serviceDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  let response = `Service Recommendation for Turbine ${turbineId} (${location})\n\n`;

  response += `Current Health Score: ${currentHealthScore.toFixed(0)}%\n`;
  response += `Failure Probability: ${failureProb.toFixed(0)}%\n`;
  response += `Prediction Status: ${isHealthy ? 'Healthy' : `Fault detected (${prediction.replace('sensor_', 'Sensor ')})`}\n\n`;

  response += `Optimal Service Window\n`;
  response += `${formattedDate} at 06:00 AM\n`;
  response += `(${hoursToMaintenance < 24 ? hoursToMaintenance + ' hours' : Math.round(hoursToMaintenance / 24) + ' days'} from now)\n\n`;

  response += `This window is recommended during early morning low-wind hours to minimize power generation loss.\n\n`;

  if (criticalSensors.length > 0) {
    response += `CRITICAL — Immediate attention required:\n`;
    criticalSensors.forEach(s => {
      response += `  - ${s.name}: std deviation at ${s.value.toFixed(2)} (threshold: ${ANOMALY_THRESHOLD})\n`;
    });
    response += `\n`;
  }

  if (warningSensors.length > 0) {
    response += `WARNING — Monitor closely:\n`;
    warningSensors.forEach(s => {
      response += `  - ${s.name}: std deviation at ${s.value.toFixed(2)} (threshold: ${WARNING_THRESHOLD})\n`;
    });
    response += `\n`;
  }

  if (criticalSensors.length === 0 && warningSensors.length === 0) {
    response += `All sensors are within normal operating parameters. Standard scheduled maintenance applies.\n\n`;
  }

  const recentFaults = history.filter(h => h.maintenance_report);
  if (recentFaults.length > 0) {
    response += `Past Maintenance (${recentFaults.length} record${recentFaults.length > 1 ? 's' : ''}):\n`;
    recentFaults.slice(0, 2).forEach(r => {
      const issue = r.maintenance_report?.split('\n').find(l => l.includes('Issue:'))?.replace('Issue:', '').trim() || 'N/A';
      const sensor = r.abnormal_sensor !== 'ok' ? r.abnormal_sensor.replace('sensor_', 'Sensor ') : 'None';
      response += `  - ${issue} (Affected: ${sensor})\n`;
    });
    response += `\n`;
  }

  response += `Estimated cost if unplanned failure occurs: $1,000/incident + $100/MWh in lost power.`;

  return response;
}

function isServiceQuery(text) {
  const lower = text.toLowerCase();
  return SERVICE_KEYWORDS.some(kw => lower.includes(kw));
}

export default function GenieChat({ forecastData, status }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! I\'m the Megacorp AI assistant. Ask me anything about your turbines, sensor data, or maintenance history.\n\nTry asking: "When is the optimal time to service this turbine?"' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage() {
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      if (isServiceQuery(userMsg)) {
        await new Promise(r => setTimeout(r, 500));
        const response = buildServiceResponse(forecastData, status);
        setMessages(prev => [...prev, { role: 'assistant', content: response }]);
        setLoading(false);
        return;
      }

      let data;
      if (!conversationId) {
        const res = await fetch('/api/genie/conversation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: userMsg }),
        });
        data = await res.json();
        setConversationId(data.conversation_id);
      } else {
        const res = await fetch('/api/genie/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId, content: userMsg }),
        });
        data = await res.json();
      }

      const msgId = data.message_id || data.id;
      const convId = data.conversation_id || conversationId;

      if (msgId && convId) {
        let attempts = 0;
        const maxAttempts = 20;
        while (attempts < maxAttempts) {
          await new Promise(r => setTimeout(r, 2000));
          const pollRes = await fetch(`/api/genie/message/${convId}/${msgId}`);
          const pollData = await pollRes.json();

          if (pollData.status === 'COMPLETED' || pollData.status === 'completed') {
            const attachments = pollData.attachments || [];
            const textAttachment = attachments.find(a => a.text);

            const responseContent = textAttachment?.text?.content || 'Query completed.';

            setMessages(prev => [...prev, { role: 'assistant', content: responseContent }]);
            break;
          } else if (pollData.status === 'FAILED' || pollData.status === 'CANCELLED') {
            setMessages(prev => [...prev, {
              role: 'assistant',
              content: 'Sorry, I encountered an error processing your request. Please try again.',
            }]);
            break;
          }
          attempts++;
        }

        if (attempts >= maxAttempts) {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: 'The request is taking longer than expected. Please try a simpler query.',
          }]);
        }
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Conversation started. Your query is being processed...',
        }]);
      }
    } catch (e) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `Error: ${e.message}`,
      }]);
    } finally {
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-slate-700 text-white rounded-full flex items-center justify-center shadow-xl hover:bg-slate-600 transition-all hover:scale-105 z-50"
      >
        <MessageSquare size={22} />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden">
      <div className="bg-slate-700 text-white px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot size={18} />
          <span className="font-semibold text-sm">Genie Assistant</span>
        </div>
        <button onClick={() => setOpen(false)} className="hover:bg-white/10 rounded-lg p-1 transition cursor-pointer active:scale-90">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Bot size={14} className="text-blue-600" />
              </div>
            )}
            <div className={`max-w-[75%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
              msg.role === 'user'
                ? 'bg-slate-700 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}>
              <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 bg-slate-200 rounded-lg flex items-center justify-center flex-shrink-0">
                <User size={14} className="text-slate-600" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-2 items-center">
            <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center">
              <Bot size={14} className="text-blue-600" />
            </div>
            <div className="bg-slate-100 rounded-xl px-4 py-3">
              <Loader2 size={14} className="animate-spin text-blue-500" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick action chips */}
      <div className="px-3 pb-1 flex gap-1.5 flex-wrap">
        <QuickChip label="Optimal service time?" onClick={() => { setInput('When is the optimal time to service this turbine?'); }} />
        <QuickChip label="Turbine health?" onClick={() => { setInput('What is the current health of this turbine?'); }} />
      </div>

      <div className="p-3 border-t border-slate-100">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
            placeholder="Ask about turbine data..."
            className="flex-1 bg-slate-50 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-blue-200 transition"
            disabled={loading}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="w-10 h-10 bg-slate-700 text-white rounded-xl flex items-center justify-center hover:bg-slate-600 transition disabled:opacity-50 cursor-pointer active:scale-95"
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function QuickChip({ label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="text-[10px] text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full hover:bg-blue-100 transition cursor-pointer active:scale-95 flex items-center gap-1"
    >
      <Wrench size={9} />
      {label}
    </button>
  );
}
