import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';

const isValidLatLng = (position) => (
  Array.isArray(position)
  && position.length === 2
  && Number.isFinite(Number(position[0]))
  && Number.isFinite(Number(position[1]))
);

const FitBounds = ({ markers = [], pathCoordinates = [] }) => {
  const map = useMap();

  useEffect(() => {
    const markerPoints = markers
      .map((marker) => marker?.position)
      .filter((position) => isValidLatLng(position));

    const pathPoints = Array.isArray(pathCoordinates)
      ? pathCoordinates.filter((position) => isValidLatLng(position))
      : [];

    const points = [...markerPoints, ...pathPoints];
    if (points.length >= 2) {
      map.fitBounds(points, { padding: [36, 36] });
    }
  }, [map, markers, pathCoordinates]);

  return null;
};

const MapComponent = ({
  center = [20, 77],
  zoom = 5,
  markers = [],
  pathCoordinates = [],
  mapService,
  height = "400px"
}) => {
  const [tileUrl, setTileUrl] = useState("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
  const [attribution, setAttribution] = useState("Leaflet | &copy; OpenStreetMap contributors");

  useEffect(() => {
    const activeMapService = mapService || process.env.REACT_APP_MAP_SERVICE || 'openstreetmap';
    const mapboxToken = process.env.REACT_APP_MAPBOX_ACCESS_TOKEN;
    const rapidApiKey = process.env.REACT_APP_RAPIDAPI_KEY;

    switch (activeMapService) {
      case 'mapbox':
        if (mapboxToken) {
          // Preferred: direct Mapbox integration via public access token.
          setTileUrl(`https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`);
          setAttribution("Leaflet | &copy; Mapbox &copy; OpenStreetMap contributors");
        } else if (rapidApiKey) {
          // Backward-compatible fallback for existing env setup.
          setTileUrl(`https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}?access_token=${rapidApiKey}`);
          setAttribution("Leaflet | &copy; Mapbox &copy; OpenStreetMap contributors");
        } else {
          setTileUrl("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
          setAttribution("Leaflet | &copy; OpenStreetMap contributors");
        }
        break;
      case 'here':
        if (rapidApiKey) {
          // Using HERE Maps through RapidAPI
          setTileUrl(`https://maps.hereapi.com/v3/background/mc/{z}/{x}/{y}/png8?apiKey=${rapidApiKey}&style=explore.day`);
          setAttribution("Leaflet | &copy; HERE Maps");
        }
        break;
      case 'openstreetmap':
      default:
        // Fallback to OpenStreetMap
        setTileUrl("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
        setAttribution("Leaflet | &copy; OpenStreetMap contributors");
        break;
    }
  }, [mapService]);

  const safeCenter = isValidLatLng(center)
    ? [Number(center[0]), Number(center[1])]
    : [20, 77];

  const safeMarkers = Array.isArray(markers)
    ? markers
      .filter((marker) => isValidLatLng(marker?.position))
      .map((marker) => ({
        ...marker,
        position: [Number(marker.position[0]), Number(marker.position[1])],
      }))
    : [];

  const safePathCoordinates = Array.isArray(pathCoordinates)
    ? pathCoordinates
      .filter((position) => isValidLatLng(position))
      .map((position) => [Number(position[0]), Number(position[1])])
    : [];

  return (
    <div style={{ height, width: '100%' }}>
      <MapContainer
        center={safeCenter}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url={tileUrl}
          attribution={attribution}
        />
        {safeMarkers.map((marker, index) => (
          <Marker key={index} position={marker.position}>
            <Popup>
              {marker.popup || `Location: ${marker.position.join(', ')}`}
            </Popup>
          </Marker>
        ))}
        {safePathCoordinates.length >= 2 && (
          <Polyline positions={safePathCoordinates} pathOptions={{ color: '#0f766e', weight: 4, opacity: 0.85 }} />
        )}
        <FitBounds markers={safeMarkers} pathCoordinates={safePathCoordinates} />
      </MapContainer>
    </div>
  );
};

export default MapComponent;
