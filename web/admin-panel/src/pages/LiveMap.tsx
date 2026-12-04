import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, CarFront, Clock3, MapPin, Navigation, RefreshCw, Signal, ZoomIn, ZoomOut } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';

type DriverRow = { id: string; fullName?: string | null; email?: string | null; isOnline: boolean; approvalStatus: string };
type DriverLocation = { id: string; name: string; lat: number; lng: number; lastLocationAt?: string | null; isOnline: boolean };
type Ride = { id: string; bookingCode: string; status: string; pickupAddress: string; pickupLat: number; pickupLng: number; dropAddress?: string | null; dropLat?: number | null; dropLng?: number | null; driverId?: string | null; scheduledAt?: string };
type MapPoint = { id: string; lat: number; lng: number; kind: 'driver' | 'pickup' | 'drop'; title: string; subtitle: string };
const activeStatuses = new Set(['Assigned', 'DriverArrived', 'Started']);
const valid = (lat: unknown, lng: unknown) => typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0);
const timeAgo = (value?: string | null) => { if (!value) return 'Location time unavailable'; const mins = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000)); return mins < 1 ? 'Updated just now' : mins < 60 ? `Updated ${mins}m ago` : `Updated ${Math.floor(mins / 60)}h ago`; };
const tileX = (lng: number, z: number) => (lng + 180) / 360 * 2 ** z;
const tileY = (lat: number, z: number) => { const r = lat * Math.PI / 180; return (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * 2 ** z; };
const world = (lat: number, lng: number, z: number) => ({ x: tileX(lng, z) * 256, y: tileY(lat, z) * 256 });

export function LiveMap() {
  const [drivers, setDrivers] = useState<DriverLocation[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [zoom, setZoom] = useState(13);
  const [selected, setSelected] = useState<string | null>(null);
  const [mapWidth, setMapWidth] = useState(960);
  const mapRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    try {
      const [driverResponse, bookingResponse] = await Promise.all([
        api.get('/api/admin/drivers?page=1&pageSize=100'),
        api.get('/api/admin/bookings?page=1&pageSize=100'),
      ]);
      const driverRows: DriverRow[] = Array.isArray(driverResponse.data) ? driverResponse.data : driverResponse.data?.items || [];
      const online = driverRows.filter(d => d.isOnline && d.approvalStatus === 'Approved');
      const details = await Promise.all(online.map(async d => {
        try {
          const response = await api.get(`/api/admin/drivers/${d.id}`);
          const raw = response.data?.driver ?? response.data;
          if (!valid(raw?.currentLat, raw?.currentLng)) return null;
          return { id: d.id, name: d.fullName || 'Driver', lat: raw.currentLat, lng: raw.currentLng, lastLocationAt: raw.lastLocationAt, isOnline: true } as DriverLocation;
        } catch { return null; }
      }));
      const allBookings: Ride[] = Array.isArray(bookingResponse.data) ? bookingResponse.data : bookingResponse.data?.items || [];
      setDrivers(details.filter((d): d is DriverLocation => d !== null));
      setRides(allBookings.filter(r => activeStatuses.has(r.status)));
      setError(''); setLastRefresh(new Date());
    } catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { void load(); const timer = window.setInterval(() => void load(true), 10000); return () => window.clearInterval(timer); }, [load]);
  useEffect(() => { const el = mapRef.current; if (!el) return; const observer = new ResizeObserver(entries => setMapWidth(entries[0]?.contentRect.width || 960)); observer.observe(el); return () => observer.disconnect(); }, []);

  const points = useMemo<MapPoint[]>(() => [
    ...drivers.map(d => ({ id: `driver-${d.id}`, lat: d.lat, lng: d.lng, kind: 'driver' as const, title: d.name, subtitle: timeAgo(d.lastLocationAt) })),
    ...rides.flatMap(r => [
      ...(valid(r.pickupLat, r.pickupLng) ? [{ id: `pickup-${r.id}`, lat: r.pickupLat, lng: r.pickupLng, kind: 'pickup' as const, title: `${r.bookingCode || 'Ride'} pickup`, subtitle: r.pickupAddress }] : []),
      ...(valid(r.dropLat, r.dropLng) ? [{ id: `drop-${r.id}`, lat: r.dropLat!, lng: r.dropLng!, kind: 'drop' as const, title: `${r.bookingCode || 'Ride'} drop`, subtitle: r.dropAddress || 'Drop location' }] : []),
    ]),
  ], [drivers, rides]);

  const center = useMemo(() => points.length ? { lat: points.reduce((s, p) => s + p.lat, 0) / points.length, lng: points.reduce((s, p) => s + p.lng, 0) / points.length } : null, [points]);
  const centerWorld = center ? world(center.lat, center.lng, zoom) : null;
  const tileCenterX = centerWorld ? Math.floor(centerWorld.x / 256) : 0;
  const tileCenterY = centerWorld ? Math.floor(centerWorld.y / 256) : 0;
  const offsetX = centerWorld ? centerWorld.x - tileCenterX * 256 : 0;
  const offsetY = centerWorld ? centerWorld.y - tileCenterY * 256 : 0;
  const tileItems = center ? Array.from({ length: 35 }, (_, i) => { const dx = i % 7 - 3; const dy = Math.floor(i / 7) - 2; const n = 2 ** zoom; const x = (tileCenterX + dx + n) % n; const y = tileCenterY + dy; return { key: `${zoom}-${x}-${y}`, src: `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`, left: mapWidth / 2 - offsetX + dx * 256, top: 280 - offsetY + dy * 256 }; }).filter(t => { const y = Number(t.key.split('-')[2]); return y >= 0 && y < 2 ** zoom; }) : [];
  const position = (p: MapPoint) => { const w = world(p.lat, p.lng, zoom); return { left: mapWidth / 2 + w.x - (centerWorld?.x || 0), top: 280 + w.y - (centerWorld?.y || 0) }; };
  const selectedPoint = points.find(p => p.id === selected);

  return <>
    <div className="page-heading live-map-heading"><div><span className="eyebrow">REAL-TIME OPERATIONS</span><h1>Live Map</h1><p>Monitor online drivers and active rides using the latest GPS coordinates.</p></div><button className="outline-btn" onClick={() => void load(true)} disabled={refreshing}><RefreshCw size={16} className={refreshing ? 'spin' : ''}/> Refresh</button></div>
    {error && <div className="error-banner">Unable to refresh live data: {error}<br/><small>Showing the last successfully loaded locations, if available.</small></div>}
    <div className="live-stats">
      <div><span className="live-stat-icon green"><CarFront size={18}/></span><section><b>{drivers.length}</b><small>Drivers with GPS</small></section></div>
      <div><span className="live-stat-icon blue"><Activity size={18}/></span><section><b>{rides.length}</b><small>Active rides</small></section></div>
      <div><span className="live-stat-icon amber"><MapPin size={18}/></span><section><b>{points.length}</b><small>Map locations</small></section></div>
      <div><span className="live-stat-icon green"><Signal size={18}/></span><section><b>10 sec</b><small>Auto refresh</small></section></div>
    </div>
    <div className="live-map-layout">
      <div className="panel live-map-panel">
        <div className="live-map-toolbar"><div><b>Fleet map</b><span className="live-indicator"><i/> Polling enabled</span></div><div className="zoom-controls"><button aria-label="Zoom in" onClick={() => setZoom(z => Math.min(18, z + 1))}><ZoomIn size={16}/></button><button aria-label="Zoom out" onClick={() => setZoom(z => Math.max(3, z - 1))}><ZoomOut size={16}/></button></div></div>
        <div className="map-viewport" ref={mapRef}>
          {center ? <div className="map-canvas">
            {tileItems.map(t => <img key={t.key} className="map-tile" src={t.src} alt="" draggable={false} style={{ left: t.left, top: t.top }} />)}
            {points.map(p => { const pos = position(p); return <button key={p.id} className={`map-marker ${p.kind} ${selected === p.id ? 'selected' : ''}`} style={pos} onClick={() => setSelected(selected === p.id ? null : p.id)} title={p.title}>{p.kind === 'driver' ? <CarFront size={16}/> : p.kind === 'pickup' ? <span>P</span> : <span>D</span>}</button>; })}
            {selectedPoint && <div className="map-popover" style={{ left: Math.min(Math.max(position(selectedPoint).left + 22, 12), Math.max(12, mapWidth - 240)), top: Math.max(12, position(selectedPoint).top - 20) }}><button onClick={() => setSelected(null)}>×</button><b>{selectedPoint.title}</b><small>{selectedPoint.subtitle}</small></div>}
          </div> : <div className="map-empty"><MapPin size={32}/><b>{loading ? 'Loading fleet locations…' : 'No GPS locations available yet'}</b><span>Driver locations appear after an approved driver shares GPS coordinates. Active ride pins appear when bookings contain valid pickup or drop coordinates.</span></div>}
        </div>
        <div className="map-legend"><span><i className="legend-driver"/> Online driver</span><span><i className="legend-pickup"/> Pickup</span><span><i className="legend-drop"/> Drop-off</span><small>© OpenStreetMap contributors</small></div>
      </div>
      <div className="panel live-activity-panel"><div className="activity-head"><div><b>Live activity</b><small>{lastRefresh ? `Updated ${lastRefresh.toLocaleTimeString()}` : 'Waiting for data'}</small></div><Clock3 size={17}/></div>
        <div className="activity-section"><h3>Drivers on map <span>{drivers.length}</span></h3>{drivers.length ? drivers.map(d => <button key={d.id} className={`activity-row ${selected === `driver-${d.id}` ? 'chosen' : ''}`} onClick={() => setSelected(`driver-${d.id}`)}><span className="activity-avatar"><CarFront size={16}/></span><span className="activity-copy"><b>{d.name}</b><small>{timeAgo(d.lastLocationAt)}</small></span><i className="online-dot"/></button>) : <p className="activity-empty">No online driver GPS locations.</p>}</div>
        <div className="activity-section"><h3>Active rides <span>{rides.length}</span></h3>{rides.length ? rides.map(r => <div className="ride-activity" key={r.id}><div className="ride-activity-top"><b>{r.bookingCode || r.id.slice(0, 8)}</b><span className={`ride-status ${r.status.toLowerCase()}`}>{r.status.replace(/([A-Z])/g, ' $1').trim()}</span></div><small><MapPin size={12}/> {r.pickupAddress}</small>{r.dropAddress && <small><Navigation size={12}/> {r.dropAddress}</small>}</div>) : <p className="activity-empty">No active rides right now.</p>}</div>
      </div>
    </div>
    <div className="map-footnote"><Signal size={14}/> {lastRefresh ? `Last checked ${lastRefresh.toLocaleTimeString()}. Next automatic refresh in up to 10 seconds.` : 'Connecting to the admin API…'} <span> {drivers.length} of the online drivers have shared valid GPS coordinates.</span></div>
  </>;
}
