import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker } from 'react-leaflet';
import L from 'leaflet';

function createBusIcon(label, isAlert = false) {
  return L.divIcon({
    className: 'custom-bus-marker',
    html: `<div style="
      background:${isAlert ? '#dc2626' : '#0f294a'};
      color:#ffffff;
      border:2px solid #14b8a6;
      border-radius:10px;
      padding:4px 8px;
      font-size:11px;
      font-weight:700;
      white-space:nowrap;
      box-shadow:0 4px 12px rgba(0,0,0,0.25);
    ">🚌 ${label}</div>`,
    iconSize: [74, 28],
    iconAnchor: [37, 14],
  });
}

export default function BusMap({ buses = [], routes = [], height = 380, focusCenter = [12.9716, 77.5946] }) {
  const firstBusWithLoc = buses.find((b) => b.lastKnownLocation?.lat && b.lastKnownLocation?.lng);
  const center = firstBusWithLoc
    ? [firstBusWithLoc.lastKnownLocation.lat, firstBusWithLoc.lastKnownLocation.lng]
    : focusCenter;

  const routeList = routes.length > 0 ? routes : buses.map((b) => b.route).filter(Boolean);

  return (
    <div style={{ width: '100%', height, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border-color)' }}>
      <MapContainer center={center} zoom={11} style={{ width: '100%', height: '100%' }}>
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {routeList.map((route) => (
          <div key={route._id}>
            {Array.isArray(route.pathCoordinates) && route.pathCoordinates.length >= 2 && (
              <Polyline
                positions={route.pathCoordinates}
                pathOptions={{ color: '#0d9488', weight: 4, opacity: 0.75, dashArray: '6 4' }}
              />
            )}
            {(route.stops || []).map((stop) => (
              <CircleMarker
                key={`${route._id}-${stop.order}`}
                center={[stop.lat, stop.lng]}
                radius={6}
                pathOptions={{ color: '#0f294a', fillColor: '#14b8a6', fillOpacity: 0.9 }}
              >
                <Popup>
                  <strong>{stop.name}</strong>
                  <br />
                  Route: {route.routeName}
                  <br />
                  Est. Time: {stop.estimatedTime || 'Scheduled'}
                </Popup>
              </CircleMarker>
            ))}
          </div>
        ))}

        {buses
          .filter((b) => b.lastKnownLocation?.lat && b.lastKnownLocation?.lng)
          .map((b) => (
            <Marker
              key={b.busId || b._id}
              position={[b.lastKnownLocation.lat, b.lastKnownLocation.lng]}
              icon={createBusIcon(b.busCode || 'BUS', b.status === 'breakdown')}
            >
              <Popup>
                <div style={{ minWidth: 170 }}>
                  <strong>{b.busNumber} ({b.busCode})</strong>
                  <br />
                  Driver: {b.driverName || 'Assigned'}
                  <br />
                  Occupancy: {b.currentOccupancy}/{b.capacity}
                  <br />
                  Speed: {b.lastKnownLocation.speed || 0} km/h
                  <br />
                  Status: {b.activeTrip ? `Active (${b.activeTrip.tripType})` : b.status}
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}
