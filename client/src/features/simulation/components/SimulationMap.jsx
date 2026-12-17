import 'leaflet/dist/leaflet.css';
import { Fragment, useEffect } from 'react';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { MAP_CENTER, MAP_ZOOM } from '../constants.js';
import { cityIcon, getTruckIcon, warehouseIcon } from './markerIcons.js';

const ROUTE_STYLE = { color: '#a3a3a3', weight: 2, dashArray: '4 6' };
const SELECTED_ROUTE_STYLE = { color: '#0a0a0a', weight: 3 };

function FocusOnTruck({ truck }) {
  const map = useMap();
  const lat = truck?.position.lat;
  const lng = truck?.position.lng;
  const id = truck?.shipmentId;

  useEffect(() => {
    if (id == null) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.flyTo([lat, lng], Math.max(map.getZoom(), 7), { animate: !reduceMotion, duration: 0.8 });
    // Re-center only when the selection changes, not on every position tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, map]);

  return null;
}

function TruckLayer({ trucks, selectedId, onSelect }) {
  return trucks.map((truck) => {
    const isSelected = truck.shipmentId === selectedId;
    return (
      <Fragment key={truck.shipmentId}>
        <Polyline
          positions={[
            [truck.origin.lat, truck.origin.lng],
            [truck.destination.lat, truck.destination.lng],
          ]}
          pathOptions={isSelected ? SELECTED_ROUTE_STYLE : ROUTE_STYLE}
        />
        <Marker
          position={[truck.position.lat, truck.position.lng]}
          icon={getTruckIcon(truck.status, truck.isAtRisk, isSelected)}
          keyboard
          title={`${truck.trackingNumber} ${truck.status}`}
          eventHandlers={{ click: () => onSelect(truck.shipmentId) }}
        />
      </Fragment>
    );
  });
}

/**
 * Leaflet map with warehouses, destination cities, route lines and trucks.
 */
export function SimulationMap({ warehouses, cities, trucks, selectedTruck, onSelect }) {
  return (
    <MapContainer
      center={MAP_CENTER}
      zoom={MAP_ZOOM}
      scrollWheelZoom
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {warehouses.map((warehouse) => (
        <Marker key={warehouse.id} position={[warehouse.lat, warehouse.lng]} icon={warehouseIcon}>
          <Tooltip direction="top" offset={[0, -6]}>{warehouse.name}</Tooltip>
        </Marker>
      ))}
      {cities.map((city) => (
        <Marker key={city.id} position={[city.lat, city.lng]} icon={cityIcon}>
          <Tooltip direction="top" offset={[0, -4]}>{city.name}</Tooltip>
        </Marker>
      ))}
      <TruckLayer trucks={trucks} selectedId={selectedTruck?.shipmentId} onSelect={onSelect} />
      <FocusOnTruck truck={selectedTruck} />
    </MapContainer>
  );
}
