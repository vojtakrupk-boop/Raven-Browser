import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bike,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  Eye,
  Flame,
  Footprints,
  Gauge,
  Heart,
  LocateFixed,
  Mountain,
  Search,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import type { WeatherLocationPref } from '../../core/types';
import {
  describeWeatherCode,
  evaluateActivities,
  formatDayNameCs,
  type ActivitySuitability,
} from '../../core/weatherLogic';
import { RavenLogo } from '../RavenLogo';

interface RavenWeatherAppProps {
  currentLocation?: WeatherLocationPref;
  onUpdateLocation: (loc: WeatherLocationPref) => void;
  onGoHome: () => void;
}

interface GeoSearchCity {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

interface ForecastPayload {
  timezone: string;
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_gusts_10m?: number;
    surface_pressure: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
    uv_index: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    uv_index_max: number[];
    sunrise: string[];
    sunset: string[];
    wind_speed_10m_max: number[];
  };
}

type ChartMetric = 'temp' | 'precip' | 'uv';

const SAVED_CITIES_KEY = 'raven_weather_saved_cities_v1';

const DEFAULT_SAVED_CITIES: WeatherLocationPref[] = [
  { name: 'Praha', country: 'Česko', lat: 50.0755, lon: 14.4378 },
  { name: 'Brno', country: 'Česko', lat: 49.1951, lon: 16.6068 },
  { name: 'Londýn', country: 'Velká Británie', lat: 51.5072, lon: -0.1276 },
  { name: 'Tokio', country: 'Japonsko', lat: 35.6762, lon: 139.6503 },
];

function WeatherIcon({ code, className = 'w-6 h-6' }: { code: number; className?: string }) {
  const { category } = describeWeatherCode(code);
  if (category === 'clear') return <Sun className={`${className} text-amber-400`} />;
  if (category === 'partly-cloudy') return <CloudSun className={`${className} text-amber-300`} />;
  if (category === 'fog') return <CloudFog className={`${className} text-slate-400`} />;
  if (category === 'rain') return <CloudRain className={`${className} text-sky-400`} />;
  if (category === 'snow') return <Snowflake className={`${className} text-cyan-300`} />;
  if (category === 'storm') return <CloudLightning className={`${className} text-indigo-400`} />;
  return <Cloud className={`${className} text-slate-400`} />;
}

function ActivityIcon({ id }: { id: ActivitySuitability['id'] }) {
  if (id === 'running') return <Footprints className="w-4 h-4" />;
  if (id === 'cycling') return <Bike className="w-4 h-4" />;
  if (id === 'hiking') return <Mountain className="w-4 h-4" />;
  if (id === 'swimming') return <Waves className="w-4 h-4" />;
  if (id === 'picnic') return <Flame className="w-4 h-4" />;
  return <Eye className="w-4 h-4" />;
}

function ratingColorClass(rating: ActivitySuitability['rating']): string {
  if (rating === 'Skvělé') return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
  if (rating === 'Vhodné') return 'bg-sky-500/12 text-sky-700 dark:text-sky-300';
  if (rating === 'S opatrností') return 'bg-amber-500/12 text-amber-700 dark:text-amber-300';
  return 'bg-rose-500/12 text-rose-700 dark:text-rose-300';
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function RavenWeatherApp({
  currentLocation,
  onUpdateLocation,
  onGoHome,
}: RavenWeatherAppProps) {
  const [selectedLoc, setSelectedLoc] = useState<WeatherLocationPref>(
    currentLocation || { name: 'Praha', country: 'Česko', lat: 50.0755, lon: 14.4378 }
  );
  const [savedCities, setSavedCities] = useState<WeatherLocationPref[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_CITIES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WeatherLocationPref[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_SAVED_CITIES;
  });

  const [metric, setMetric] = useState<ChartMetric>('temp');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeoSearchCity[]>([]);
  const [searching, setSearching] = useState(false);
  const [forecast, setForecast] = useState<ForecastPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_CITIES_KEY, JSON.stringify(savedCities));
    } catch {
      // ignore
    }
  }, [savedCities]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          q
        )}&count=6&language=cs&format=json`,
        { signal: controller.signal }
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { results?: GeoSearchCity[] } | null) => {
          setSearchResults(json?.results || []);
        })
        .catch(() => {})
        .finally(() => setSearching(false));
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${selectedLoc.lat}&longitude=${selectedLoc.lon}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,surface_pressure,is_day` +
      `&hourly=temperature_2m,precipitation_probability,weather_code,uv_index` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset,wind_speed_10m_max` +
      `&timezone=auto&forecast_days=7`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('Nepodařilo se načíst data o počasí.');
        return res.json();
      })
      .then((data: ForecastPayload) => {
        setForecast(data);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError('Nepodařilo se načíst aktuální předpověď. Zkontrolujte prosím připojení.');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [selectedLoc.lat, selectedLoc.lon]);

  const selectCity = (loc: WeatherLocationPref) => {
    setSelectedLoc(loc);
    onUpdateLocation(loc);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleDetectMyLocation = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let name = 'Moje poloha';
        let country = '';
        try {
          const rev = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=cs`
          );
          if (rev.ok) {
            const data = (await rev.json()) as {
              address?: {
                city?: string;
                town?: string;
                village?: string;
                municipality?: string;
                country?: string;
              };
            };
            name =
              data.address?.city ||
              data.address?.town ||
              data.address?.village ||
              data.address?.municipality ||
              'Moje poloha';
            country = data.address?.country || '';
          }
        } catch {
          // keep fallback name
        }
        selectCity({ name, country, lat, lon, isAutoDetected: true });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { timeout: 6000 }
    );
  };

  const isSaved = savedCities.some(
    (c) => Math.abs(c.lat - selectedLoc.lat) < 0.05 && Math.abs(c.lon - selectedLoc.lon) < 0.05
  );

  const toggleSaveCity = () => {
    if (isSaved) {
      setSavedCities((prev) =>
        prev.filter(
          (c) => !(Math.abs(c.lat - selectedLoc.lat) < 0.05 && Math.abs(c.lon - selectedLoc.lon) < 0.05)
        )
      );
    } else {
      setSavedCities((prev) => [selectedLoc, ...prev].slice(0, 10));
    }
  };

  const next24Hours = useMemo(() => {
    if (!forecast?.hourly) return [];
    const nowHourIso = new Date().toISOString().slice(0, 13);
    const startIdx = Math.max(
      0,
      forecast.hourly.time.findIndex((t) => t.slice(0, 13) >= nowHourIso)
    );
    return forecast.hourly.time.slice(startIdx, startIdx + 24).map((time, idx) => {
      const i = startIdx + idx;
      return {
        time,
        hourLabel: idx === 0 ? 'Teď' : time.slice(11, 16),
        temp: Math.round(forecast.hourly.temperature_2m[i] ?? 0),
        precip: forecast.hourly.precipitation_probability[i] ?? 0,
        code: forecast.hourly.weather_code[i] ?? 1,
        uv: Math.round((forecast.hourly.uv_index[i] ?? 0) * 10) / 10,
      };
    });
  }, [forecast]);

  const chartData = useMemo(() => {
    const slice = next24Hours.slice(0, 12);
    if (slice.length === 0) return { points: [], linePath: '', areaPath: '', stroke: '#F9AB00', fill: '#F9AB00' };
    const values = slice.map((h) => (metric === 'temp' ? h.temp : metric === 'precip' ? h.precip : h.uv));
    const minV = metric === 'temp' ? Math.min(...values) - 1 : 0;
    const maxV = metric === 'temp' ? Math.max(...values) + 1 : Math.max(metric === 'precip' ? 100 : 8, ...values);
    const span = Math.max(1, maxV - minV);
    const width = 760;
    const topY = 26;
    const baseY = 92;
    const points = slice.map((h, i) => {
      const x = slice.length > 1 ? 28 + (i / (slice.length - 1)) * (width - 56) : width / 2;
      const raw = metric === 'temp' ? h.temp : metric === 'precip' ? h.precip : h.uv;
      const y = baseY - ((raw - minV) / span) * (baseY - topY);
      const label = metric === 'temp' ? `${h.temp}°` : metric === 'precip' ? `${h.precip}%` : `${h.uv}`;
      return { x, y, label, hour: h.hourLabel };
    });
    const linePath = buildSmoothPath(points);
    const areaPath = `${linePath} L ${points[points.length - 1].x} 106 L ${points[0].x} 106 Z`;
    const stroke = metric === 'temp' ? '#F9AB00' : metric === 'precip' ? '#4285F4' : '#EA8600';
    return { points, linePath, areaPath, stroke, fill: stroke };
  }, [next24Hours, metric]);

  const activities = useMemo(() => {
    if (!forecast) return [];
    return evaluateActivities({
      tempC: forecast.current.temperature_2m,
      windKmh: forecast.current.wind_speed_10m,
      precipProb: forecast.daily.precipitation_probability_max[0] ?? 0,
      uvIndex: forecast.daily.uv_index_max[0] ?? 0,
      weatherCode: forecast.current.weather_code,
    });
  }, [forecast]);

  const weeklyRange = useMemo(() => {
    if (!forecast?.daily) return { min: 0, max: 30 };
    const min = Math.min(...forecast.daily.temperature_2m_min);
    const max = Math.max(...forecast.daily.temperature_2m_max);
    return { min, max: Math.max(min + 1, max) };
  }, [forecast]);

  return (
    <main className="flex-1 overflow-y-auto bg-[#F8F9FA] dark:bg-[#202124] text-[#202124] dark:text-[#E8EAED]">
      <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {/* Google Weather Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              title="Zpět na domovskou stránku Raven"
              className="w-9 h-9 rounded-full bg-[#F1F3F4] dark:bg-[#303134] hover:bg-[#E8EAED] dark:hover:bg-[#3C4043] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <RavenLogo className="w-5 h-5 text-[#202124] dark:text-[#E8EAED]" />
            </button>
            <h1 className="text-[20px] font-normal tracking-[-0.015em]">Počasí</h1>
          </div>

          <div className="relative flex-1 max-w-[420px] min-w-[220px]">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Vyhledat město"
                  aria-label="Vyhledat město v Raven Počasí"
                  className="w-full h-10 pl-10 pr-8 rounded-full bg-[#E8EAED]/70 dark:bg-[#303134] text-sm placeholder:text-[#5F6368] dark:placeholder:text-[#9AA0A6] focus:outline-none focus:bg-white dark:focus:bg-[#292A2D] focus:ring-1 focus:ring-[#1A73E8] dark:focus:ring-[#8AB4F8] transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                    aria-label="Vymazat hledání"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5F6368] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleDetectMyLocation}
                disabled={locating}
                title="Použít moji aktuální polohu"
                className="h-10 w-10 rounded-full bg-white hover:bg-[#F1F3F4] dark:bg-[#303134] dark:hover:bg-[#3C4043] border border-[#DADCE0] dark:border-transparent inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <LocateFixed className={`w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] ${locating ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {(searchResults.length > 0 || searching) && (
              <div className="absolute left-0 right-0 top-full mt-2 py-2 rounded-2xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-xl z-30 animate-[raven-pop_140ms_cubic-bezier(0.2,0,0,1)]">
                {searching && searchResults.length === 0 ? (
                  <div className="px-4 py-2.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">Hledám města…</div>
                ) : (
                  searchResults.map((city) => (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() =>
                        selectCity({
                          name: city.name,
                          country: [city.admin1, city.country].filter(Boolean).join(', '),
                          lat: city.latitude,
                          lon: city.longitude,
                        })
                      }
                      className="w-full px-4 py-2.5 text-left hover:bg-[#F1F3F4] dark:hover:bg-[#303134] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{city.name}</div>
                        <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate">
                          {[city.admin1, city.country].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </header>

        {/* Saved Cities Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {savedCities.map((city) => {
            const active =
              Math.abs(city.lat - selectedLoc.lat) < 0.05 &&
              Math.abs(city.lon - selectedLoc.lon) < 0.05;
            return (
              <button
                key={`${city.name}-${city.lat.toFixed(2)}`}
                type="button"
                onClick={() => selectCity(city)}
                className={`px-4 py-1.5 rounded-full text-[13px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C2E7FF] text-[#001D35] font-medium dark:bg-[#004A77] dark:text-[#C2E7FF]'
                    : 'bg-white hover:bg-[#F1F3F4] dark:bg-[#292A2D] dark:hover:bg-[#303134] border border-[#DADCE0] dark:border-[#3C4043] text-[#5F6368] dark:text-[#9AA0A6]'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>

        {loading && !forecast ? (
          <div className="space-y-4">
            <div className="h-56 rounded-3xl bg-white dark:bg-[#292A2D] raven-shimmer" />
            <div className="h-48 rounded-3xl bg-white dark:bg-[#292A2D] raven-shimmer" />
          </div>
        ) : error ? (
          <div className="p-6 rounded-3xl bg-white dark:bg-[#292A2D] border border-rose-300/60 dark:border-rose-900/50 text-sm">
            {error}
          </div>
        ) : forecast ? (
          <motion.div
            key={`${selectedLoc.lat}-${selectedLoc.lon}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="space-y-5"
          >
            {/* Google Weather Hero Card */}
            <section className="rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="flex items-center gap-5 sm:gap-6">
                  <WeatherIcon code={forecast.current.weather_code} className="w-16 h-16 sm:w-20 sm:h-20 shrink-0" />
                  <div className="flex items-start">
                    <span className="text-[56px] sm:text-[68px] font-normal leading-none tracking-[-0.04em] font-mono-tabular">
                      {Math.round(forecast.current.temperature_2m)}
                    </span>
                    <span className="text-2xl font-normal text-[#5F6368] dark:text-[#9AA0A6] mt-1.5 ml-0.5">
                      °C
                    </span>
                  </div>
                  <div className="hidden sm:block pl-5 border-l border-[#E8EAED] dark:border-[#3C4043] text-[13px] space-y-1 text-[#5F6368] dark:text-[#9AA0A6]">
                    <div>Srážky: {forecast.daily.precipitation_probability_max[0] ?? 0} %</div>
                    <div>Vlhkost: {Math.round(forecast.current.relative_humidity_2m)} %</div>
                    <div>Vítr: {Math.round(forecast.current.wind_speed_10m)} km/h</div>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="flex items-center sm:justify-end gap-2">
                    <h2 className="text-[22px] sm:text-[26px] font-normal tracking-[-0.015em]">
                      {selectedLoc.name}
                    </h2>
                    <button
                      type="button"
                      onClick={toggleSaveCity}
                      title={isSaved ? 'Odebrat město' : 'Uložit město'}
                      className={`p-1.5 rounded-full transition cursor-pointer ${
                        isSaved
                          ? 'text-rose-500 bg-rose-500/10'
                          : 'text-[#5F6368] hover:text-rose-500 hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <p className="text-[14px] text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                    {describeWeatherCode(forecast.current.weather_code).label}
                  </p>
                  <p className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] mt-1">
                    Pocitově {Math.round(forecast.current.apparent_temperature)}° · Max{' '}
                    {Math.round(forecast.daily.temperature_2m_max[0])}° / Min{' '}
                    {Math.round(forecast.daily.temperature_2m_min[0])}°
                  </p>
                </div>
              </div>

              {/* Metric Tabs */}
              <div className="mt-7 flex items-center gap-6 border-b border-[#E8EAED] dark:border-[#3C4043]">
                {[
                  { id: 'temp' as const, label: 'Teplota' },
                  { id: 'precip' as const, label: 'Srážky' },
                  { id: 'uv' as const, label: 'UV index' },
                ].map((tab) => {
                  const active = metric === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMetric(tab.id)}
                      className={`relative pb-2.5 text-[13.5px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'text-[#1A73E8] dark:text-[#8AB4F8]'
                          : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-[#E8EAED]'
                      }`}
                    >
                      {tab.label}
                      {active && (
                        <motion.span
                          layoutId="raven-weather-metric-underline"
                          className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#1A73E8] dark:bg-[#8AB4F8]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Smooth Hourly SVG Curve */}
              <div className="mt-4 overflow-x-auto no-scrollbar">
                <svg viewBox="0 0 760 128" className="w-full min-w-[580px] h-[142px] overflow-visible">
                  <defs>
                    <linearGradient id="raven-weather-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={chartData.fill} stopOpacity="0.28" />
                      <stop offset="100%" stopColor={chartData.fill} stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  <path d={chartData.areaPath} fill="url(#raven-weather-fill)" />
                  <path
                    d={chartData.linePath}
                    fill="none"
                    stroke={chartData.stroke}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {chartData.points.map((pt, idx) => (
                    <g key={`${pt.hour}-${idx}`}>
                      <circle cx={pt.x} cy={pt.y} r="3" fill={chartData.stroke} />
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        className="fill-[#202124] dark:fill-[#E8EAED] text-[11px] font-medium font-mono-tabular"
                      >
                        {pt.label}
                      </text>
                      <text
                        x={pt.x}
                        y="122"
                        textAnchor="middle"
                        className="fill-[#5F6368] dark:fill-[#9AA0A6] text-[11px] font-mono-tabular"
                      >
                        {pt.hour}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              {/* Compact Hourly Strip */}
              <div className="mt-2 pt-4 border-t border-[#E8EAED] dark:border-[#3C4043] flex items-stretch gap-1 overflow-x-auto no-scrollbar">
                {next24Hours.slice(0, 14).map((hr) => (
                  <div
                    key={hr.time}
                    className="min-w-[60px] py-2 px-1.5 rounded-2xl hover:bg-[#F1F3F4] dark:hover:bg-[#303134] flex flex-col items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <span className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
                      {hr.hourLabel}
                    </span>
                    <WeatherIcon code={hr.code} className="w-5 h-5" />
                    <span className="text-[13px] font-medium font-mono-tabular">{hr.temp}°</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 7-Day Forecast + 2x2 Atmospheric Details */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <section
                aria-label="Předpověď na 7 dní"
                className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-6"
              >
                <h2 className="text-[15px] font-medium mb-3">7denní předpověď</h2>
                <div className="divide-y divide-[#F1F3F4] dark:divide-[#3C4043]">
                  {forecast.daily.time.map((dateStr, idx) => {
                    const minT = Math.round(forecast.daily.temperature_2m_min[idx] ?? 0);
                    const maxT = Math.round(forecast.daily.temperature_2m_max[idx] ?? 0);
                    const precip = forecast.daily.precipitation_probability_max[idx] ?? 0;
                    const code = forecast.daily.weather_code[idx] ?? 1;
                    const span = weeklyRange.max - weeklyRange.min;
                    const leftPct = ((minT - weeklyRange.min) / span) * 100;
                    const widthPct = Math.max(10, ((maxT - minT) / span) * 100);

                    return (
                      <div key={dateStr} className="py-3 grid grid-cols-12 items-center gap-2 text-[13.5px]">
                        <div className="col-span-4 font-medium">
                          {formatDayNameCs(dateStr, idx)}
                        </div>
                        <div className="col-span-3 flex items-center gap-2">
                          <WeatherIcon code={code} className="w-5 h-5 shrink-0" />
                          <span className="text-[12px] text-sky-600 dark:text-sky-400 font-mono-tabular">
                            {precip > 0 ? `${precip}%` : ''}
                          </span>
                        </div>
                        <div className="col-span-5 flex items-center gap-2.5">
                          <span className="w-7 text-right text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] font-mono-tabular">
                            {minT}°
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-[#E8EAED] dark:bg-[#3C4043] relative overflow-hidden">
                            <div
                              className="absolute inset-y-0 rounded-full bg-gradient-to-r from-[#4285F4] via-[#FBBC04] to-[#EA4335]"
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            />
                          </div>
                          <span className="w-7 text-[12.5px] font-medium font-mono-tabular">{maxT}°</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-5 grid grid-cols-2 gap-3 content-start">
                <div className="rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-5">
                  <div className="flex items-center gap-1.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    <Wind className="w-4 h-4 text-sky-500" />
                    Vítr
                  </div>
                  <div className="mt-3 text-2xl font-normal font-mono-tabular">
                    {Math.round(forecast.current.wind_speed_10m)}{' '}
                    <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">km/h</span>
                  </div>
                  <div className="mt-1 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Nárazy až {Math.round(forecast.current.wind_gusts_10m ?? forecast.current.wind_speed_10m)} km/h
                  </div>
                </div>

                <div className="rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-5">
                  <div className="flex items-center gap-1.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    <Droplets className="w-4 h-4 text-blue-500" />
                    Vlhkost
                  </div>
                  <div className="mt-3 text-2xl font-normal font-mono-tabular">
                    {Math.round(forecast.current.relative_humidity_2m)}{' '}
                    <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">%</span>
                  </div>
                  <div className="mt-1 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Aktuální rosný komfort
                  </div>
                </div>

                <div className="rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-5">
                  <div className="flex items-center gap-1.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    <Thermometer className="w-4 h-4 text-amber-500" />
                    UV index
                  </div>
                  <div className="mt-3 text-2xl font-normal font-mono-tabular">
                    {(forecast.daily.uv_index_max[0] ?? 0).toFixed(1)}
                  </div>
                  <div className="mt-1 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Denní maximum
                  </div>
                </div>

                <div className="rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-5">
                  <div className="flex items-center gap-1.5 text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                    <Gauge className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                    Tlak
                  </div>
                  <div className="mt-3 text-2xl font-normal font-mono-tabular">
                    {Math.round(forecast.current.surface_pressure)}{' '}
                    <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">hPa</span>
                  </div>
                  <div className="mt-1 text-[11.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    Na úrovni stanice
                  </div>
                </div>

                <div className="col-span-2 rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] px-5 py-4 flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2.5">
                    <Sunrise className="w-5 h-5 text-amber-500" />
                    <div>
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">Východ slunce</div>
                      <div className="font-medium font-mono-tabular">{forecast.daily.sunrise[0]?.slice(11, 16) || '—'}</div>
                    </div>
                  </div>
                  <div className="h-7 w-px bg-[#E8EAED] dark:bg-[#3C4043]" />
                  <div className="flex items-center gap-2.5">
                    <Sunset className="w-5 h-5 text-orange-500" />
                    <div>
                      <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">Západ slunce</div>
                      <div className="font-medium font-mono-tabular">{forecast.daily.sunset[0]?.slice(11, 16) || '—'}</div>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Secondary Row: Activity Suitability */}
            <section
              aria-label="Vhodnost počasí pro aktivity"
              className="rounded-3xl bg-white dark:bg-[#292A2D] border border-[#E8EAED] dark:border-[#3C4043] p-6"
            >
              <h2 className="text-[15px] font-medium mb-4">Aktivity na dnešek</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {activities.map((act) => (
                  <div
                    key={act.id}
                    className="p-4 rounded-2xl bg-[#F8F9FA] dark:bg-[#202124] flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[13px] font-medium">
                        <span className="text-[#1A73E8] dark:text-[#8AB4F8]">
                          <ActivityIcon id={act.id} />
                        </span>
                        <span>{act.name}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${ratingColorClass(act.rating)}`}>
                        {act.rating}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#5F6368] dark:text-[#9AA0A6] leading-relaxed">
                      {act.tip}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>
        ) : null}
      </div>
    </main>
  );
}
