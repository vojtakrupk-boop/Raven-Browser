import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Bike,
  Bookmark,
  BookmarkCheck,
  Car,
  Compass,
  ExternalLink,
  Footprints,
  Globe,
  Layers,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Route,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  CZECH_DEFAULT_CENTER,
  formatDistanceCs,
  formatDurationCs,
  isQuotaExceededError,
  loadSavedPlaces,
  saveSavedPlaces,
  type MapsTravelMode,
  type SavedMapPlace,
} from '../../core/mapsHelpers';
import { pushToast } from '../../core/toastBus';

type MapTypeIdOption = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';
type PanelMode = 'search' | 'route' | 'saved';

interface PlaceDetailsState {
  placeId: string;
  displayName: string;
  formattedAddress?: string;
  location: google.maps.LatLngLiteral;
  rating?: number;
  websiteURI?: string;
  googleMapsURI?: string;
  nationalPhoneNumber?: string;
  weekdayDescriptions?: string[];
}

interface RouteSummaryState {
  distanceMeters: number;
  durationMillis: number;
  originLabel: string;
  destinationLabel: string;
  travelMode: MapsTravelMode;
}

const NEARBY_CHIPS = [
  { id: 'cafe', label: 'Kavárna', query: 'kavárna' },
  { id: 'restaurant', label: 'Restaurace', query: 'restaurace' },
  { id: 'pharmacy', label: 'Lékárna', query: 'lékárna' },
  { id: 'atm', label: 'Bankomat', query: 'bankomat' },
  { id: 'parking', label: 'Parkování', query: 'parkoviště' },
  { id: 'fuel', label: 'Benzínka', query: 'čerpací stanice' },
];

const MAP_TYPES: Array<{ id: MapTypeIdOption; label: string }> = [
  { id: 'roadmap', label: 'Mapa' },
  { id: 'satellite', label: 'Satelit' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'terrain', label: 'Terén' },
];

function serializeEndpoint(value: string | google.maps.LatLngLiteral): string {
  if (typeof value === 'string') return value.trim();
  return `${value.lat},${value.lng}`;
}

function triggerQuotaBanner() {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}

/** Handles Places API (New) autocomplete suggestions with session token lifecycle */
function usePlacesAutocomplete(inputValue: string, enabled: boolean) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = inputValue.trim();

  useEffect(() => {
    if (!placesLib || !enabled) return;
    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setLoading(false);
      return;
    }

    const requestKey = `${trimmed}::cs::CZ`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        language: 'cs',
        region: 'CZ',
        sessionToken: sessionTokenRef.current,
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions || []);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setLoading(false);
          if (isQuotaExceededError(err)) {
            triggerQuotaBanner();
            setError('Byla dosažena kvóta Google Maps. Zkuste to později.');
          } else {
            setError('Vyhledávání míst je momentálně nedostupné.');
          }
          console.error('Places autocomplete failed:', err);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (!completed && lastFetchedKeyRef.current === requestKey) {
        lastFetchedKeyRef.current = null;
        setLoading(false);
      }
    };
  }, [placesLib, trimmed, enabled]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
    setError(null);
    setLoading(false);
  }, []);

  return { suggestions, loading, error, resetSession };
}

/** Computes & renders routes using the modern Routes API (`Route.computeRoutes`) */
function RouteLayer({
  origin,
  destination,
  travelMode,
  routeRequestNonce,
  onSummary,
  onError,
  onLoading,
}: {
  origin: string | google.maps.LatLngLiteral | null;
  destination: string | google.maps.LatLngLiteral | null;
  travelMode: MapsTravelMode;
  routeRequestNonce: number;
  onSummary: (summary: RouteSummaryState | null) => void;
  onError: (msg: string | null) => void;
  onLoading: (loading: boolean) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onSummaryRef = useRef(onSummary);
  const onErrorRef = useRef(onError);
  const onLoadingRef = useRef(onLoading);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onSummaryRef.current = onSummary;
    onErrorRef.current = onError;
    onLoadingRef.current = onLoading;
  });

  const originKey = origin ? serializeEndpoint(origin) : '';
  const destKey = destination ? serializeEndpoint(destination) : '';

  useEffect(() => {
    if (!originKey || !destKey || routeRequestNonce === 0) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      onSummaryRef.current(null);
      onErrorRef.current(null);
      onLoadingRef.current(false);
      return;
    }

    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destKey}:${travelMode}#${routeRequestNonce}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: originRef.current!,
        destination: destinationRef.current!,
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);
    onLoadingRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onSummaryRef.current(null);
          onErrorRef.current('Trasu se nepodařilo najít. Zkuste upřesnit místa.');
          return;
        }

        const primaryRoute = routes[0];
        const strokeColor =
          travelMode === 'WALKING' ? '#10B981' : travelMode === 'BICYCLING' ? '#F59E0B' : '#1A73E8';

        const created = primaryRoute.createPolylines();
        created.forEach((line) => {
          line.setOptions({ strokeColor, strokeWeight: 6, strokeOpacity: 0.92 });
          line.setMap(map);
        });
        polylinesRef.current = created;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 60);
        }

        onSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          originLabel: typeof originRef.current === 'string' ? originRef.current : 'Moje poloha',
          destinationLabel: typeof destinationRef.current === 'string' ? destinationRef.current : 'Cíl',
          travelMode,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);
        onSummaryRef.current(null);
        if (isQuotaExceededError(err)) {
          triggerQuotaBanner();
          onErrorRef.current('Byla dosažena kvóta pro výpočet tras.');
        } else {
          onErrorRef.current('Trasu se nepodařilo spočítat. Zkontrolujte zadané adresy.');
        }
        console.error('Error computing routes:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, originKey, destKey, travelMode, routeRequestNonce]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function RavenMapsInner() {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [panelMode, setPanelMode] = useState<PanelMode>('search');
  const [mapTypeId, setMapTypeId] = useState<MapTypeIdOption>('roadmap');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<PlaceDetailsState | null>(null);
  const [nearbyResults, setNearbyResults] = useState<PlaceDetailsState[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [infoOpen, setInfoOpen] = useState(true);
  const [userLocation, setUserLocation] = useState<google.maps.LatLngLiteral | null>(null);
  const [locating, setLocating] = useState(false);

  // Route planner state
  const [routeOrigin, setRouteOrigin] = useState('');
  const [routeDest, setRouteDest] = useState('');
  const [travelMode, setTravelMode] = useState<MapsTravelMode>('DRIVING');
  const [routeNonce, setRouteNonce] = useState(0);
  const [routeSummary, setRouteSummary] = useState<RouteSummaryState | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Saved places (stores place_id + user label)
  const [savedPlaces, setSavedPlaces] = useState<SavedMapPlace[]>(() => loadSavedPlaces());

  const { suggestions, loading: autoLoading, error: autoError, resetSession } = usePlacesAutocomplete(
    searchQuery,
    panelMode === 'search'
  );

  const focusPlace = useCallback(
    (place: PlaceDetailsState, zoom = 15) => {
      setSelectedPlace(place);
      setInfoOpen(true);
      if (map) {
        map.panTo(place.location);
        map.setZoom(zoom);
      }
    },
    [map]
  );

  const fetchAndSelectPlace = useCallback(
    async (placeObj: google.maps.places.Place, clearInput = true) => {
      try {
        await placeObj.fetchFields({
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'viewport',
            'rating',
            'websiteURI',
            'googleMapsURI',
            'nationalPhoneNumber',
            'regularOpeningHours',
          ],
        });
        const loc = placeObj.location;
        if (!loc) return;
        const coords = { lat: loc.lat(), lng: loc.lng() };
        const details: PlaceDetailsState = {
          placeId: placeObj.id || `${coords.lat},${coords.lng}`,
          displayName: placeObj.displayName || 'Vybrané místo',
          formattedAddress: placeObj.formattedAddress || undefined,
          location: coords,
          rating: typeof placeObj.rating === 'number' ? placeObj.rating : undefined,
          websiteURI: placeObj.websiteURI || undefined,
          googleMapsURI: placeObj.googleMapsURI || undefined,
          nationalPhoneNumber: placeObj.nationalPhoneNumber || undefined,
          weekdayDescriptions: placeObj.regularOpeningHours?.weekdayDescriptions || undefined,
        };
        setSelectedPlace(details);
        setInfoOpen(true);
        if (clearInput) {
          setSearchQuery(details.displayName);
          resetSession();
        }
        if (map) {
          if (placeObj.viewport) {
            map.fitBounds(placeObj.viewport, 48);
          } else {
            map.panTo(coords);
            map.setZoom(15);
          }
        }
      } catch (err) {
        if (isQuotaExceededError(err)) {
          triggerQuotaBanner();
          pushToast({ title: 'Dosažena kvóta Google Maps', kind: 'error', durationMs: 3200 });
        } else {
          pushToast({ title: 'Detail místa se nepodařilo načíst', kind: 'error', durationMs: 2500 });
        }
        console.error('Place fetchFields failed:', err);
      }
    },
    [map, resetSession]
  );

  const handleSuggestionClick = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    if (!suggestion.placePrediction) return;
    await fetchAndSelectPlace(suggestion.placePrediction.toPlace());
  };

  const handleNearbySearch = async (queryText: string) => {
    if (!placesLib || !map) return;
    setNearbyLoading(true);
    try {
      const center = map.getCenter();
      const bias = center ? { lat: center.lat(), lng: center.lng() } : CZECH_DEFAULT_CENTER;
      const { places } = await placesLib.Place.searchByText({
        textQuery: queryText,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'googleMapsURI', 'websiteURI'],
        locationBias: bias,
        language: 'cs',
        region: 'CZ',
        maxResultCount: 8,
      });
      const mapped: PlaceDetailsState[] = (places || [])
        .filter((p) => p.location)
        .map((p) => ({
          placeId: p.id || `${p.location!.lat()},${p.location!.lng()}`,
          displayName: p.displayName || queryText,
          formattedAddress: p.formattedAddress || undefined,
          location: { lat: p.location!.lat(), lng: p.location!.lng() },
          rating: typeof p.rating === 'number' ? p.rating : undefined,
          googleMapsURI: p.googleMapsURI || undefined,
          websiteURI: p.websiteURI || undefined,
        }));
      setNearbyResults(mapped);
      if (mapped[0]) {
        focusPlace(mapped[0], 14);
      } else {
        pushToast({ title: `Nenalezeny žádné výsledky pro „${queryText}“`, kind: 'info', durationMs: 2200 });
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        triggerQuotaBanner();
      }
      pushToast({ title: 'Hledání v okolí se nezdařilo', kind: 'error', durationMs: 2500 });
      console.error('Nearby search failed:', err);
    } finally {
      setNearbyLoading(false);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      pushToast({ title: 'Prohlížeč nepodporuje určení polohy', kind: 'error', durationMs: 2400 });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        if (map) {
          map.panTo(coords);
          map.setZoom(14);
        }
        setLocating(false);
      },
      () => {
        setLocating(false);
        pushToast({ title: 'Polohu se nepodařilo určit (povolte přístup v prohlížeči)', kind: 'info', durationMs: 2800 });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const toggleSavePlace = (place: PlaceDetailsState) => {
    const exists = savedPlaces.some((s) => s.placeId === place.placeId);
    const next = exists
      ? savedPlaces.filter((s) => s.placeId !== place.placeId)
      : [{ placeId: place.placeId, label: place.displayName, savedAt: Date.now() }, ...savedPlaces];
    setSavedPlaces(next);
    saveSavedPlaces(next);
    pushToast({
      title: exists ? 'Odebráno z uložených míst' : 'Místo uloženo',
      kind: 'success',
      durationMs: 1800,
    });
  };

  const openSavedPlace = async (saved: SavedMapPlace) => {
    if (!placesLib) return;
    const placeObj = new placesLib.Place({ id: saved.placeId });
    await fetchAndSelectPlace(placeObj, false);
  };

  const isSelectedSaved = selectedPlace ? savedPlaces.some((s) => s.placeId === selectedPlace.placeId) : false;

  const computeRouteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeOrigin.trim() || !routeDest.trim()) return;
    setRouteNonce((n) => n + 1);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 h-full w-full overflow-hidden bg-[#F4F6FA] dark:bg-[#181A1F] text-[#202124] dark:text-[#E8EAED]">
      {/* Left Control Sidebar */}
      <aside className="w-full md:w-[356px] shrink-0 flex flex-col bg-white dark:bg-[#202124] border-b md:border-b-0 md:border-r border-[#E3E6EC] dark:border-[#2E3137] max-h-[46vh] md:max-h-none min-h-0 z-10">
        {/* Header & Mode Tabs */}
        <div className="px-4 pt-3.5 pb-2.5 border-b border-[#E8EAED] dark:border-[#2E3137]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#1A73E8] dark:text-[#8AB4F8]" />
              <h1 className="text-[16px] font-semibold tracking-tight">Raven Mapy</h1>
            </div>
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={locating}
              title="Moje poloha"
              aria-label="Moje poloha"
              className="h-8 px-2.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[11.5px] font-medium inline-flex items-center gap-1.5 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LocateFixed className="w-3.5 h-3.5 text-[#1A73E8] dark:text-[#8AB4F8]" />}
              <span>Moje poloha</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] text-[12px] font-medium">
            {([
              { id: 'search', label: 'Hledat', icon: Search },
              { id: 'route', label: 'Trasa', icon: Route },
              { id: 'saved', label: `Uložené (${savedPlaces.length})`, icon: Bookmark },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const active = panelMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPanelMode(tab.id)}
                  className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#3C4043] text-[#1A73E8] dark:text-[#8AB4F8] shadow-xs'
                      : 'text-[#5F6368] dark:text-[#9AA0A6] hover:text-[#202124] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          {panelMode === 'search' && (
            <>
              <div className="relative">
                <Search className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchQuery.trim()) {
                      e.preventDefault();
                      void handleNearbySearch(searchQuery.trim());
                    }
                  }}
                  placeholder="Hledat město, ulici nebo podnik…"
                  aria-label="Hledat na mapě"
                  className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] border border-transparent focus:border-[#1A73E8] focus:bg-white dark:focus:bg-[#202124] text-[13px] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Vymazat hledání"
                    onClick={() => {
                      setSearchQuery('');
                      resetSession();
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5F6368] hover:text-[#202124] dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Autocomplete dropdown */}
              {autoLoading && (
                <div className="text-[12px] text-[#5F6368] dark:text-[#9AA0A6] flex items-center gap-2 px-1">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Hledám návrhy…
                </div>
              )}
              {autoError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 text-[12px] text-rose-600 dark:text-rose-300">
                  {autoError}
                </div>
              )}
              {suggestions.length > 0 && (
                <div className="rounded-xl border border-[#E3E6EC] dark:border-[#34373D] divide-y divide-[#E8EAED] dark:divide-[#2E3137] overflow-hidden">
                  {suggestions.map((s) => {
                    const pred = s.placePrediction;
                    if (!pred) return null;
                    return (
                      <button
                        key={pred.placeId || pred.text.text}
                        type="button"
                        onClick={() => void handleSuggestionClick(s)}
                        className="w-full px-3 py-2.5 text-left hover:bg-[#F1F3F4] dark:hover:bg-[#2C2F35] flex items-start gap-2.5 cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] mt-0.5 shrink-0" />
                        <span className="text-[12.5px] leading-snug">{pred.text.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Quick nearby chips */}
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6] mb-2">
                  V okolí mapy
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {NEARBY_CHIPS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      disabled={nearbyLoading}
                      onClick={() => void handleNearbySearch(chip.query)}
                      className="px-3 py-1.5 rounded-full bg-[#F1F3F4] hover:bg-[#E1E7F0] dark:bg-[#2C2F35] dark:hover:bg-[#3A3E46] text-[12px] font-medium transition cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Place Card */}
              {selectedPlace && (
                <div className="rounded-2xl border border-[#E3E6EC] dark:border-[#34373D] bg-[#FAFBFD] dark:bg-[#25272C] p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-[14.5px] font-semibold leading-snug">{selectedPlace.displayName}</h2>
                      {selectedPlace.formattedAddress && (
                        <p className="text-[12px] text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                          {selectedPlace.formattedAddress}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSavePlace(selectedPlace)}
                      title={isSelectedSaved ? 'Odebrat z uložených' : 'Uložit místo'}
                      aria-label={isSelectedSaved ? 'Odebrat z uložených' : 'Uložit místo'}
                      className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[#1A73E8] dark:text-[#8AB4F8] shrink-0 cursor-pointer"
                    >
                      {isSelectedSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
                  </div>

                  {typeof selectedPlace.rating === 'number' && (
                    <div className="inline-flex items-center gap-1 text-[12px] font-medium text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span>{selectedPlace.rating.toFixed(1).replace('.', ',')}</span>
                    </div>
                  )}

                  {selectedPlace.nationalPhoneNumber && (
                    <div className="flex items-center gap-2 text-[12px] text-[#5F6368] dark:text-[#9AA0A6]">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{selectedPlace.nationalPhoneNumber}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRouteDest(selectedPlace.formattedAddress || selectedPlace.displayName);
                        if (!routeOrigin && userLocation) {
                          setRouteOrigin(`${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`);
                        }
                        setPanelMode('route');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1A73E8] hover:bg-[#1765CC] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Navigovat sem
                    </button>
                    {selectedPlace.websiteURI && (
                      <a
                        href={selectedPlace.websiteURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[12px] inline-flex items-center gap-1 hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Web
                      </a>
                    )}
                    {selectedPlace.googleMapsURI && (
                      <a
                        href={selectedPlace.googleMapsURI}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg border border-[#DADCE0] dark:border-[#3C4043] text-[12px] inline-flex items-center gap-1 hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Otevřít
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Nearby Results List */}
              {nearbyResults.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#5F6368] dark:text-[#9AA0A6]">
                      Výsledky ({nearbyResults.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNearbyResults([])}
                      className="text-[11px] text-[#5F6368] hover:underline cursor-pointer"
                    >
                      Skrýt
                    </button>
                  </div>
                  {nearbyResults.map((item) => (
                    <button
                      key={item.placeId}
                      type="button"
                      onClick={() => focusPlace(item, 15)}
                      className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                        selectedPlace?.placeId === item.placeId
                          ? 'border-[#1A73E8] bg-[#E8F0FE]/60 dark:bg-[#8AB4F8]/10'
                          : 'border-[#E8EAED] dark:border-[#2E3137] hover:bg-[#F1F3F4] dark:hover:bg-[#2C2F35]'
                      }`}
                    >
                      <div className="text-[12.5px] font-medium truncate">{item.displayName}</div>
                      {item.formattedAddress && (
                        <div className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                          {item.formattedAddress}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {panelMode === 'route' && (
            <form onSubmit={computeRouteSubmit} className="space-y-3">
              <div className="space-y-2">
                <input
                  type="text"
                  value={routeOrigin}
                  onChange={(e) => setRouteOrigin(e.target.value)}
                  placeholder="Odkud (např. Praha, Hlavní nádraží)"
                  aria-label="Výchozí místo"
                  className="w-full h-10 px-3 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] border border-transparent focus:border-[#1A73E8] focus:bg-white dark:focus:bg-[#202124] text-[13px] focus:outline-none"
                />
                <input
                  type="text"
                  value={routeDest}
                  onChange={(e) => setRouteDest(e.target.value)}
                  placeholder="Kam (např. Brno, Náměstí Svobody)"
                  aria-label="Cílové místo"
                  className="w-full h-10 px-3 rounded-xl bg-[#F1F3F4] dark:bg-[#2C2F35] border border-transparent focus:border-[#1A73E8] focus:bg-white dark:focus:bg-[#202124] text-[13px] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'DRIVING', label: 'Auto', icon: Car },
                  { id: 'WALKING', label: 'Pěšky', icon: Footprints },
                  { id: 'BICYCLING', label: 'Kolo', icon: Bike },
                ] as const).map((m) => {
                  const Icon = m.icon;
                  const active = travelMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTravelMode(m.id)}
                      className={`py-2 rounded-xl border text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-[#1A73E8] text-white border-[#1A73E8]'
                          : 'border-[#DADCE0] dark:border-[#3C4043] hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={routeLoading || !routeOrigin.trim() || !routeDest.trim()}
                className="w-full h-10 rounded-xl bg-[#1A73E8] hover:bg-[#1765CC] disabled:opacity-50 text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {routeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Route className="w-4 h-4" />}
                Naplánovat trasu
              </button>

              {routeError && (
                <div className="p-3 rounded-xl bg-rose-500/10 text-[12px] text-rose-600 dark:text-rose-300">
                  {routeError}
                </div>
              )}

              {routeSummary && (
                <div className="rounded-2xl border border-[#E3E6EC] dark:border-[#34373D] bg-[#FAFBFD] dark:bg-[#25272C] p-3.5 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[22px] font-semibold font-mono-tabular text-[#1A73E8] dark:text-[#8AB4F8]">
                      {formatDurationCs(routeSummary.durationMillis)}
                    </span>
                    <span className="text-[14px] font-medium font-mono-tabular">
                      {formatDistanceCs(routeSummary.distanceMeters)}
                    </span>
                  </div>
                  <div className="text-[12px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                    {routeSummary.originLabel} → {routeSummary.destinationLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRouteNonce(0);
                      setRouteSummary(null);
                      setRouteError(null);
                    }}
                    className="text-[11.5px] text-rose-500 hover:underline cursor-pointer"
                  >
                    Zrušit trasu
                  </button>
                </div>
              )}
            </form>
          )}

          {panelMode === 'saved' && (
            <div className="space-y-2">
              {savedPlaces.length === 0 ? (
                <div className="text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6] py-8 text-center">
                  Zatím nemáte uložená místa. Vyhledejte libovolné místo a klikněte na ikonu záložky.
                </div>
              ) : (
                savedPlaces.map((item) => (
                  <div
                    key={item.placeId}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[#E8EAED] dark:border-[#2E3137] hover:bg-[#F1F3F4] dark:hover:bg-[#2C2F35]"
                  >
                    <button
                      type="button"
                      onClick={() => void openSavedPlace(item)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8] shrink-0" />
                      <span className="text-[12.5px] font-medium truncate">{item.label}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Odebrat ${item.label}`}
                      onClick={() => {
                        const next = savedPlaces.filter((s) => s.placeId !== item.placeId);
                        setSavedPlaces(next);
                        saveSavedPlaces(next);
                      }}
                      className="p-1 text-[#9AA0A6] hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Interactive Map Canvas */}
      <div className="flex-1 min-h-[320px] relative h-full w-full">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={CZECH_DEFAULT_CENTER}
          defaultZoom={12}
          mapTypeId={mapTypeId}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={true}
          fullscreenControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          {userLocation && (
            <AdvancedMarker position={userLocation} title="Moje poloha">
              <div className="w-4 h-4 rounded-full bg-[#1A73E8] border-2 border-white shadow-md" />
            </AdvancedMarker>
          )}

          {nearbyResults.map((place) => (
            <AdvancedMarker
              key={place.placeId}
              position={place.location}
              title={place.displayName}
              onClick={() => focusPlace(place, 15)}
            >
              <Pin background="#0EA5E9" glyphColor="#FFFFFF" borderColor="#0369A1" />
            </AdvancedMarker>
          ))}

          {selectedPlace && (
            <AdvancedMarker
              position={selectedPlace.location}
              title={selectedPlace.displayName}
              onClick={() => setInfoOpen(true)}
            >
              <Pin background="#EA4335" glyphColor="#FFFFFF" borderColor="#B91C1C" />
            </AdvancedMarker>
          )}

          {selectedPlace && infoOpen && (
            <InfoWindow
              position={selectedPlace.location}
              onCloseClick={() => setInfoOpen(false)}
            >
              <div className="text-[#202124] max-w-[220px] p-0.5">
                <div className="font-semibold text-[13px] leading-snug">{selectedPlace.displayName}</div>
                {selectedPlace.formattedAddress && (
                  <div className="text-[11.5px] text-[#5F6368] mt-0.5">{selectedPlace.formattedAddress}</div>
                )}
              </div>
            </InfoWindow>
          )}

          <RouteLayer
            origin={routeOrigin.trim() || null}
            destination={routeDest.trim() || null}
            travelMode={travelMode}
            routeRequestNonce={routeNonce}
            onSummary={setRouteSummary}
            onError={setRouteError}
            onLoading={setRouteLoading}
          />
        </GoogleMap>

        {/* Map Type Switcher Pill */}
        <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-[#202124]/95 shadow-md border border-black/10 dark:border-white/10 backdrop-blur-sm">
          <Layers className="w-3.5 h-3.5 ml-1.5 mr-0.5 text-[#5F6368] dark:text-[#9AA0A6]" />
          {MAP_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMapTypeId(t.id)}
              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition cursor-pointer ${
                mapTypeId === t.id
                  ? 'bg-[#1A73E8] text-white'
                  : 'text-[#3C4043] dark:text-[#E8EAED] hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RavenMapsApp() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-[#F4F6FA] dark:bg-[#181A1F] text-[#202124] dark:text-[#E8EAED]">
        <div className="max-w-md text-center space-y-2 p-6 rounded-2xl bg-white dark:bg-[#202124] border border-[#E3E6EC] dark:border-[#2E3137]">
          <Compass className="w-8 h-8 text-[#1A73E8] mx-auto" />
          <h1 className="text-lg font-semibold">Raven Mapy</h1>
          <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
            Mapový klíč není momentálně nakonfigurován. Nastavte proměnnou prostředí{' '}
            <span className="font-mono-tabular">VITE_GOOGLE_MAPS_API_KEY</span> a obnovte stránku.
          </p>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language="cs" region="CZ">
      <RavenMapsInner />
    </APIProvider>
  );
}
