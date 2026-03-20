import { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Navigation, ChevronDown, Wind, Activity, AlertTriangle } from 'lucide-react';

const UK_REGIONS = [
  { id: 'scotland-highlands', name: 'Scottish Highlands', lat: 57.47, lng: -5.0, turbines: 42, power: 84000, added: '12.01.2024' },
  { id: 'scotland-central', name: 'Central Scotland', lat: 56.0, lng: -3.8, turbines: 38, power: 72000, added: '03.05.2024' },
  { id: 'north-sea-uk', name: 'North Sea Offshore UK', lat: 54.5, lng: 0.5, turbines: 65, power: 130000, added: '08.11.2023' },
  { id: 'yorkshire', name: 'Yorkshire & Humber', lat: 53.8, lng: -1.5, turbines: 28, power: 56000, added: '22.07.2024' },
  { id: 'east-anglia', name: 'East Anglia Offshore', lat: 52.5, lng: 2.0, turbines: 55, power: 110000, added: '15.03.2024' },
  { id: 'wales', name: 'North Wales', lat: 53.0, lng: -3.8, turbines: 22, power: 44000, added: '01.09.2024' },
  { id: 'cumbria', name: 'Cumbria', lat: 54.5, lng: -3.0, turbines: 31, power: 62000, added: '18.06.2024' },
  { id: 'cornwall', name: 'Cornwall & Devon', lat: 50.4, lng: -5.0, turbines: 18, power: 36000, added: '05.02.2025' },
  { id: 'irish-sea', name: 'Irish Sea Offshore', lat: 53.5, lng: -4.5, turbines: 48, power: 96000, added: '29.04.2024' },
  { id: 'thames-estuary', name: 'Thames Estuary Offshore', lat: 51.5, lng: 1.5, turbines: 35, power: 70000, added: '11.08.2024' },
  { id: 'northumberland', name: 'Northumberland', lat: 55.3, lng: -1.8, turbines: 24, power: 48000, added: '07.12.2024' },
  { id: 'south-west', name: 'Bristol Channel', lat: 51.2, lng: -3.5, turbines: 15, power: 30000, added: '20.10.2024' },
];

function generateRegionHealth(seed) {
  const rng = (s) => {
    let x = Math.sin(s) * 10000;
    return x - Math.floor(x);
  };
  return UK_REGIONS.map((region, i) => {
    const r = rng(seed + i * 137);
    const health = Math.round(65 + r * 30);
    const activeTurbines = Math.round(region.turbines * (health / 100));
    const alertCount = Math.round((1 - health / 100) * region.turbines * 0.6);
    return {
      ...region,
      health,
      activeTurbines,
      alertCount,
      powerOutput: Math.round(region.power * (health / 100)),
    };
  });
}

function getHealthColor(health) {
  if (health >= 90) return '#10b981';
  if (health >= 75) return '#f59e0b';
  if (health >= 60) return '#f97316';
  return '#ef4444';
}

function getHealthLabel(health) {
  if (health >= 90) return 'Excellent';
  if (health >= 75) return 'Good';
  if (health >= 60) return 'Fair';
  return 'Poor';
}

function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(container);
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    return () => { ro.disconnect(); clearTimeout(t1); clearTimeout(t2); };
  }, [map]);
  return null;
}

function RegionMarker({ region, isSelected, onSelect }) {
  const color = getHealthColor(region.health);
  const markerRef = useRef(null);

  return (
    <CircleMarker
      ref={markerRef}
      center={[region.lat, region.lng]}
      radius={Math.max(10, region.turbines / 3)}
      pathOptions={{
        fillColor: color,
        fillOpacity: isSelected ? 0.9 : 0.7,
        color: isSelected ? '#fff' : color,
        weight: isSelected ? 3 : 2,
        opacity: 1,
      }}
      eventHandlers={{
        click: () => onSelect(region.id),
        mouseover: (e) => e.target.openPopup(),
      }}
    >
      <Popup className="region-popup" closeButton={true} autoPan={false}>
        <div className="min-w-[200px] p-0.5">
          <div className="flex items-center gap-1.5 mb-2">
            <Wind size={14} className="text-blue-500" />
            <span className="font-semibold text-sm text-slate-800">{region.name}</span>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-2">
            <div className="text-slate-500">Health:</div>
            <div className="font-bold" style={{ color }}>{region.health}%</div>

            <div className="text-slate-500">Power:</div>
            <div className="font-semibold text-slate-700">
              {(region.powerOutput / 1000).toFixed(0)} kW
            </div>

            <div className="text-slate-500">Turbines:</div>
            <div className="font-semibold text-slate-700">
              {region.activeTurbines}/{region.turbines}
            </div>
          </div>

          <div className="text-[10px] text-slate-400">
            Lat: {region.lat.toFixed(4)} &nbsp; Lng: {region.lng.toFixed(4)}
          </div>
          <div className="text-[10px] text-slate-400">Added: {region.added}</div>

          {region.alertCount > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 rounded px-1.5 py-0.5">
              <AlertTriangle size={10} />
              {region.alertCount} alert{region.alertCount > 1 ? 's' : ''} active
            </div>
          )}

          <button
            className="mt-2 text-[10px] text-blue-500 cursor-pointer hover:text-blue-700 flex items-center gap-0.5 bg-transparent border-none p-0"
            onClick={(e) => {
              e.stopPropagation();
              document.getElementById('risk-assessment')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          >
            <Activity size={10} /> View Risks & Data
          </button>
        </div>
      </Popup>
    </CircleMarker>
  );
}

export default function WindFarmMap() {
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [navOpen, setNavOpen] = useState(false);

  const regions = useMemo(() => generateRegionHealth(42), []);

  const avgHealth = Math.round(regions.reduce((s, r) => s + r.health, 0) / regions.length);
  const totalTurbines = regions.reduce((s, r) => s + r.turbines, 0);

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden h-[200px]">
      <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between shrink-0">
        <div>
          <div className="flex items-center gap-1.5">
            <Wind size={14} className="text-blue-600" />
            <span className="text-xs font-bold text-slate-800">Renewable Energy Installations</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">
            Interactive map showing wind turbine health across {regions.length} UK regions
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-[10px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span className="text-slate-500">{avgHealth}% avg</span>
          </div>
          <div className="text-[10px] text-slate-400">{totalTurbines} turbines</div>
        </div>
      </div>

      <div className="relative" style={{ height: '158px' }}>
        <MapContainer
          center={[54.5, -2.5]}
          zoom={5}
          scrollWheelZoom={true}
          zoomControl={true}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: '#f0f4f8' }}
        >
          <MapResizer />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &amp; <a href="https://carto.com/">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />
          {regions.map((region) => (
            <RegionMarker
              key={region.id}
              region={region}
              isSelected={selectedRegion === region.id}
              onSelect={setSelectedRegion}
            />
          ))}
        </MapContainer>

        <div className="absolute top-2 right-2 z-[1000]">
          <div className="relative">
            <button
              onClick={() => setNavOpen(!navOpen)}
              className="bg-white rounded-lg shadow-md px-2.5 py-1.5 flex items-center gap-1 text-[10px] font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer border border-slate-200"
            >
              <Navigation size={10} className="text-blue-500" />
              Quick Navigation
              <ChevronDown size={10} className={`transition-transform ${navOpen ? 'rotate-180' : ''}`} />
            </button>
            {navOpen && (
              <div className="absolute top-full right-0 mt-1 bg-white rounded-lg shadow-lg border border-slate-200 py-1 max-h-[120px] overflow-y-auto w-48 z-[1001]">
                {regions.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => { setSelectedRegion(r.id); setNavOpen(false); }}
                    className="w-full text-left px-2.5 py-1 text-[10px] hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-slate-700 truncate">{r.name}</span>
                    <span className="font-bold ml-1 shrink-0" style={{ color: getHealthColor(r.health) }}>
                      {r.health}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
