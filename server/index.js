import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { faker } from '@faker-js/faker';

const app = express();
app.use(cors());
app.use(express.json());

const DATABRICKS_HOST = process.env.DATABRICKS_HOST || 'https://fe-sandbox-serverless-sandbox-et1bwo.cloud.databricks.com';
const DATABRICKS_TOKEN = process.env.DATABRICKS_TOKEN || '';
const WAREHOUSE_ID = process.env.WAREHOUSE_ID || 'b9f12fc2e5776785';
const GENIE_SPACE_ID = process.env.GENIE_SPACE_ID || '01f12222baad19458e62d0363d64c78c';
const CATALOG = process.env.CATALOG || 'serverless_sandbox_et1bwo_catalog';
const SCHEMA = process.env.SCHEMA || 'dbdemos_iot_turbine';

function tbl(name) {
  return `${CATALOG}.${SCHEMA}.${name}`;
}

async function executeSQL(statement) {
  const res = await fetch(`${DATABRICKS_HOST}/api/2.0/sql/statements`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${DATABRICKS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      warehouse_id: WAREHOUSE_ID,
      statement,
      wait_timeout: '50s',
    }),
  });
  const data = await res.json();

  if (data.status?.state === 'SUCCEEDED' && data.result?.data_array) {
    const columns = data.manifest.schema.columns.map(c => c.name);
    const rows = data.result.data_array.map(row => {
      const obj = {};
      columns.forEach((col, i) => { obj[col] = row[i]; });
      return obj;
    });
    return { columns, rows, total: data.manifest.total_row_count };
  }

  if (data.status?.state === 'FAILED') {
    throw new Error(data.status.error?.message || 'SQL execution failed');
  }

  return { columns: [], rows: [], total: 0, raw: data };
}

// --- Turbine list ---
app.get('/api/turbines', async (req, res) => {
  try {
    const result = await executeSQL(
      `SELECT DISTINCT turbine_id, country, location, model, state
       FROM ${tbl('turbine')}
       WHERE turbine_id IS NOT NULL
       ORDER BY location
       LIMIT 100`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Turbine current status with prediction ---
app.get('/api/turbine/:id/status', async (req, res) => {
  try {
    const result = await executeSQL(
      `SELECT turbine_id, hourly_timestamp, avg_energy, prediction,
              std_sensor_A, std_sensor_B, std_sensor_C, std_sensor_D, std_sensor_E, std_sensor_F,
              country, lat, location, long, model, state
       FROM ${tbl('turbine_current_status')}
       WHERE turbine_id = '${req.params.id}'
       ORDER BY hourly_timestamp DESC
       LIMIT 1`
    );
    res.json(result.rows[0] || null);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Latest sensor readings ---
app.get('/api/turbine/:id/sensors', async (req, res) => {
  try {
    const limit = req.query.limit || 100;
    const result = await executeSQL(
      `SELECT timestamp, sensor_A, sensor_B, sensor_C, sensor_D, sensor_E, sensor_F, energy, turbine_id
       FROM ${tbl('sensor_bronze')}
       WHERE turbine_id = '${req.params.id}'
       ORDER BY timestamp DESC
       LIMIT ${limit}`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Hourly aggregations ---
app.get('/api/turbine/:id/hourly', async (req, res) => {
  try {
    const result = await executeSQL(
      `SELECT turbine_id, hourly_timestamp, avg_energy,
              std_sensor_A, std_sensor_B, std_sensor_C, std_sensor_D, std_sensor_E, std_sensor_F
       FROM ${tbl('sensor_hourly')}
       WHERE turbine_id = '${req.params.id}'
       ORDER BY hourly_timestamp
       LIMIT 24`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Maintenance history ---
app.get('/api/turbine/:id/history', async (req, res) => {
  try {
    const result = await executeSQL(
      `SELECT abnormal_sensor, end_time, maintenance_report, start_time, turbine_id
       FROM ${tbl('historical_turbine_status')}
       WHERE turbine_id = '${req.params.id}'
       ORDER BY start_time DESC
       LIMIT 20`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Power predictions ---
app.get('/api/predictions', async (req, res) => {
  try {
    const result = await executeSQL(
      `SELECT hour, min, max, prediction
       FROM ${tbl('turbine_power_prediction')}
       ORDER BY hour`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- All turbine statuses (for overview) ---
app.get('/api/turbines/status', async (req, res) => {
  try {
    const result = await executeSQL(
      `SELECT turbine_id, hourly_timestamp, avg_energy, prediction, location, lat, long
       FROM ${tbl('turbine_current_status')}
       WHERE hourly_timestamp = (
         SELECT MAX(hourly_timestamp) FROM ${tbl('turbine_current_status')}
       )
       LIMIT 200`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Aggregated stats for a turbine ---
app.get('/api/turbine/:id/stats', async (req, res) => {
  try {
    const result = await executeSQL(
      `SELECT
         COUNT(*) as total_readings,
         AVG(avg_energy) as mean_energy,
         SUM(avg_energy) as total_energy,
         MIN(hourly_timestamp) as first_reading,
         MAX(hourly_timestamp) as last_reading
       FROM ${tbl('sensor_hourly')}
       WHERE turbine_id = '${req.params.id}'`
    );
    res.json(result.rows[0] || null);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Weather data via Open-Meteo (free, no API key) ---
app.get('/api/weather', async (req, res) => {
  try {
    const { lat, lon } = req.query;
    if (!lat || !lon) return res.status(400).json({ error: 'lat and lon required' });

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,wind_speed_10m,weather_code&current=temperature_2m,wind_speed_10m,weather_code&timezone=auto&forecast_days=1`;
    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Predictive maintenance: full status timeline for a turbine ---
app.get('/api/turbine/:id/maintenance-forecast', async (req, res) => {
  try {
    const statusResult = await executeSQL(
      `SELECT turbine_id, hourly_timestamp, avg_energy, prediction,
              std_sensor_A, std_sensor_B, std_sensor_C, std_sensor_D, std_sensor_E, std_sensor_F
       FROM ${tbl('turbine_current_status')}
       WHERE turbine_id = '${req.params.id}'
       ORDER BY hourly_timestamp`
    );
    const historyResult = await executeSQL(
      `SELECT abnormal_sensor, end_time, maintenance_report, start_time, turbine_id
       FROM ${tbl('historical_turbine_status')}
       WHERE turbine_id = '${req.params.id}'
       ORDER BY start_time DESC
       LIMIT 20`
    );
    const statsResult = await executeSQL(
      `SELECT
         COUNT(*) as total_readings,
         AVG(avg_energy) as mean_energy,
         SUM(avg_energy) as total_energy,
         MIN(hourly_timestamp) as first_reading,
         MAX(hourly_timestamp) as last_reading,
         AVG(std_sensor_A) as avg_std_A,
         AVG(std_sensor_B) as avg_std_B,
         AVG(std_sensor_C) as avg_std_C,
         AVG(std_sensor_D) as avg_std_D,
         AVG(std_sensor_E) as avg_std_E,
         AVG(std_sensor_F) as avg_std_F
       FROM ${tbl('turbine_current_status')}
       WHERE turbine_id = '${req.params.id}'`
    );
    res.json({
      timeline: statusResult.rows,
      history: historyResult.rows,
      stats: statsResult.rows[0] || null,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Genie Space: start conversation ---
app.post('/api/genie/conversation', async (req, res) => {
  try {
    const response = await fetch(
      `${DATABRICKS_HOST}/api/2.0/genie/spaces/${GENIE_SPACE_ID}/start-conversation`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DATABRICKS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: req.body.content }),
      }
    );
    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Genie Space: send follow-up message ---
app.post('/api/genie/message', async (req, res) => {
  try {
    const { conversationId, content } = req.body;
    const response = await fetch(
      `${DATABRICKS_HOST}/api/2.0/genie/spaces/${GENIE_SPACE_ID}/conversations/${conversationId}/messages`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${DATABRICKS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      }
    );
    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Genie Space: poll message result ---
app.get('/api/genie/message/:conversationId/:messageId', async (req, res) => {
  try {
    const { conversationId, messageId } = req.params;
    const response = await fetch(
      `${DATABRICKS_HOST}/api/2.0/genie/spaces/${GENIE_SPACE_ID}/conversations/${conversationId}/messages/${messageId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${DATABRICKS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Genie: get query result ---
app.get('/api/genie/query-result/:conversationId/:messageId/:queryId', async (req, res) => {
  try {
    const { conversationId, messageId, queryId } = req.params;
    const response = await fetch(
      `${DATABRICKS_HOST}/api/2.0/genie/spaces/${GENIE_SPACE_ID}/conversations/${conversationId}/messages/${messageId}/query-result/${queryId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${DATABRICKS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// --- Synthetic live stream via SSE ---
const streamStates = new Map();

function getTurbineStreamState(turbineId) {
  if (!streamStates.has(turbineId)) {
    streamStates.set(turbineId, {
      baselines: {
        A: faker.number.float({ min: -0.5, max: 0.5 }),
        B: faker.number.float({ min: -1, max: 1 }),
        C: faker.number.float({ min: -1.5, max: 1.5 }),
        D: faker.number.float({ min: -1, max: 1 }),
        E: faker.number.float({ min: 1, max: 3 }),
        F: faker.number.float({ min: -1, max: 1 }),
      },
      energyBase: faker.number.float({ min: 0.3, max: 0.8 }),
      drift: 0,
      tick: 0,
    });
  }
  return streamStates.get(turbineId);
}

function generateSensorTick(turbineId) {
  const state = getTurbineStreamState(turbineId);
  state.tick++;

  // Gradual drift to simulate deterioration over time
  if (state.tick % 120 === 0) {
    state.drift += faker.number.float({ min: -0.1, max: 0.25 });
  }

  // Occasional anomaly spike (~3% chance)
  const spikeChance = faker.number.float({ min: 0, max: 1 });
  const spikeSensor = spikeChance < 0.03 ? faker.helpers.arrayElement(['A','B','C','D','E','F']) : null;

  const gaussian = () => {
    const u1 = Math.random();
    const u2 = Math.random();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  const sensors = {};
  for (const key of ['A','B','C','D','E','F']) {
    const base = state.baselines[key] + state.drift * (key === 'C' ? 1.5 : 1);
    const noise = gaussian() * 0.8;
    const spike = spikeSensor === key ? gaussian() * 4 : 0;
    sensors[key] = parseFloat((base + noise + spike).toFixed(4));
  }

  const windFactor = Math.max(0, (sensors.E + 3) / 8);
  const energy = parseFloat(
    Math.max(0, Math.min(1.2, state.energyBase * windFactor + gaussian() * 0.05)).toFixed(4)
  );

  return {
    timestamp: Date.now(),
    sensor_A: sensors.A,
    sensor_B: sensors.B,
    sensor_C: sensors.C,
    sensor_D: sensors.D,
    sensor_E: sensors.E,
    sensor_F: sensors.F,
    energy,
    turbine_id: turbineId,
  };
}

app.get('/api/stream/:turbineId', (req, res) => {
  const { turbineId } = req.params;

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });

  res.write(`data: ${JSON.stringify({ type: 'connected', turbine_id: turbineId })}\n\n`);

  const interval = setInterval(() => {
    const tick = generateSensorTick(turbineId);
    res.write(`data: ${JSON.stringify(tick)}\n\n`);
  }, 1000);

  req.on('close', () => {
    clearInterval(interval);
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Megacorp API server running on port ${PORT}`);
});
