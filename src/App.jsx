import { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import ActivePowerChart from './components/ActivePowerChart';
import RealTimePower from './components/RealTimePower';
import WeatherWidget from './components/WeatherWidget';
import WindCompass from './components/WindCompass';
import TemperatureChart from './components/TemperatureChart';
import OverviewCard from './components/OverviewCard';
import GenieChat from './components/GenieChat';
import PredictiveMaintenance from './components/PredictiveMaintenance';
import TurbineStatusPanel from './components/TurbineStatusPanel';
import LiveMonitorPanel from './components/LiveMonitorPanel';
import WindFarmMap from './components/WindFarmMap';
import {
  useTurbines,
  useTurbineStatus,
  useTurbineSensors,
  useTurbineHourly,
  usePredictions,
  useTurbineStats,
  useWeather,
  useMaintenanceForecast,
  useStreamData,
} from './hooks/useTurbineData';

export default function App() {
  const [selectedTurbine, setSelectedTurbine] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');

  const { data: turbines, loading: turbinesLoading } = useTurbines();
  const { data: status, refetch: refetchStatus } = useTurbineStatus(selectedTurbine);
  const { data: sensors, refetch: refetchSensors } = useTurbineSensors(selectedTurbine);
  const { data: hourly, refetch: refetchHourly } = useTurbineHourly(selectedTurbine);
  const { data: predictions } = usePredictions();
  const { data: stats, refetch: refetchStats } = useTurbineStats(selectedTurbine);
  const { data: forecastData } = useMaintenanceForecast(selectedTurbine);
  const { streamData, latestPoint, connected, paused, togglePause } = useStreamData(selectedTurbine);

  const lat = status?.lat;
  const lon = status?.long;
  const { data: weatherData, loading: weatherLoading } = useWeather(lat, lon);

  useEffect(() => {
    if (turbines?.length && !selectedTurbine) {
      const withId = turbines.find(t => t.turbine_id);
      if (withId) setSelectedTurbine(withId.turbine_id);
    }
  }, [turbines, selectedTurbine]);

  const handleRefresh = useCallback(() => {
    refetchStatus();
    refetchSensors();
    refetchHourly();
    refetchStats();
  }, [refetchStatus, refetchSensors, refetchHourly, refetchStats]);

  const handlePrevTurbine = useCallback(() => {
    if (!turbines?.length) return;
    const validTurbines = turbines.filter(t => t.turbine_id);
    const currentIndex = validTurbines.findIndex(t => t.turbine_id === selectedTurbine);
    const prevIndex = (currentIndex - 1 + validTurbines.length) % validTurbines.length;
    setSelectedTurbine(validTurbines[prevIndex].turbine_id);
  }, [turbines, selectedTurbine]);

  const handleNextTurbine = useCallback(() => {
    if (!turbines?.length) return;
    const validTurbines = turbines.filter(t => t.turbine_id);
    const currentIndex = validTurbines.findIndex(t => t.turbine_id === selectedTurbine);
    const nextIndex = (currentIndex + 1) % validTurbines.length;
    setSelectedTurbine(validTurbines[nextIndex].turbine_id);
  }, [turbines, selectedTurbine]);

  if (turbinesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#d5dfe8]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-[3px] border-slate-300 border-t-slate-700 rounded-full animate-spin" />
          <span className="text-sm text-slate-500">Loading turbine data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#d5dfe8] p-4">
      <div className="flex gap-4 max-w-[1440px] mx-auto">
        <Sidebar activeView={activeView} onViewChange={setActiveView} />

        <div className="flex-1 min-w-0">
          <Header
            turbines={turbines}
            selectedTurbine={selectedTurbine}
            onSelectTurbine={setSelectedTurbine}
          />

          {/* Turbine Status Bar */}
          <div className="mb-4">
            <TurbineStatusPanel status={status} sensors={sensors} />
          </div>

          {/* Live Monitor Panel */}
          <div className="mb-4">
            <LiveMonitorPanel
              streamData={streamData}
              latestPoint={latestPoint}
              connected={connected}
              paused={paused}
              onTogglePause={togglePause}
            />
          </div>

          {/* Top row: Hero + Map | Active Power Chart */}
          <div className="grid grid-cols-[1fr_380px] gap-4 mb-4">
            <div className="grid grid-cols-2 gap-4">
              <HeroSection
                status={status}
                sensors={sensors}
                turbines={turbines}
                selectedTurbine={selectedTurbine}
                onPrev={handlePrevTurbine}
                onNext={handleNextTurbine}
              />
              <WindFarmMap />
            </div>
            <ActivePowerChart hourlyData={hourly} />
          </div>

          {/* Middle row: 4-column grid */}
          <div className="grid grid-cols-4 gap-4 mb-4">
            <RealTimePower sensors={sensors} status={status} livePoint={latestPoint} />

            <div className="flex flex-col gap-4">
              <WeatherWidget weatherData={weatherData} loading={weatherLoading} />
              <TemperatureChart sensors={sensors} livePoint={latestPoint} />
            </div>

            <WindCompass sensors={sensors} livePoint={latestPoint} />

            <OverviewCard
              status={status}
              predictions={predictions}
              stats={stats}
              sensors={sensors}
              onRefresh={handleRefresh}
            />
          </div>

          {/* Bottom row: Predictive Maintenance */}
          <div className="mb-4">
            <PredictiveMaintenance forecastData={forecastData} status={status} />
          </div>
        </div>
      </div>

      <GenieChat forecastData={forecastData} status={status} />
    </div>
  );
}
