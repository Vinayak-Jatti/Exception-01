import 'leaflet/dist/leaflet.css';
import { Fragment, useEffect } from 'react';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { formatTimestamp } from '../../../shared/utils/formatDate.js';
import { MAP_CENTER, MAP_VIEW_PRESETS, MAP_ZOOM } from '../constants.js';
import { cityIcon, getTruckIcon, getWarehouseIcon, resolveTruckColor } from './markerIcons.js';

function FocusController({ truck, viewPreset }) {
  const map = useMap();
  const id = truck?.shipmentId;

  useEffect(() => {
    if (!viewPreset) return;
    const preset = MAP_VIEW_PRESETS[viewPreset];
    if (!preset) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.flyTo(preset.center, preset.zoom, { animate: !reduceMotion, duration: 0.7 });
  }, [viewPreset, map]);

  useEffect(() => {
    if (id == null || !truck) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.flyTo([truck.position.lat, truck.position.lng], Math.max(map.getZoom(), 8), {
      animate: !reduceMotion,
      duration: 0.7,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, map]);

  return null;
}

function TruckLayer({ trucks, selectedId, onSelect }) {
  return trucks.map((truck) => {
    const isSelected = truck.shipmentId === selectedId;
    const color = resolveTruckColor(truck.status, truck.isAtRisk);
    const pct = Math.round((truck.progress ?? 0) * 100);

    return (
      <Fragment key={truck.shipmentId}>
        <Polyline
          positions={[
            [truck.origin.lat, truck.origin.lng],
            [truck.position.lat, truck.position.lng],
          ]}
          pathOptions={{ color, weight: isSelected ? 4.5 : 3.5, opacity: 0.92 }}
        />
        <Polyline
          positions={[
            [truck.position.lat, truck.position.lng],
            [truck.destination.lat, truck.destination.lng],
          ]}
          pathOptions={{
            color: isSelected ? '#0a0a0a' : '#94a3b8',
            weight: isSelected ? 2.5 : 2,
            dashArray: '5 7',
            opacity: 0.7,
          }}
        />
        <Marker
          position={[truck.position.lat, truck.position.lng]}
          icon={getTruckIcon(truck.status, truck.isAtRisk, isSelected, truck.heading)}
          keyboard
          title={`${truck.trackingNumber} ${truck.status}`}
          eventHandlers={{ click: () => onSelect(truck.shipmentId) }}
        >
          <Tooltip direction="top" offset={[0, -16]}>
            <div className="font-mono text-[11px] leading-snug">
              <div className="font-bold">{truck.trackingNumber} · {pct}%</div>
              <div>{truck.status.replaceAll('_', ' ')}{truck.isAtRisk ? ' · AT RISK' : ''}</div>
              <div className="text-neutral-500">{formatTimestamp(truck.lastEventAt)}</div>
            </div>
          </Tooltip>
        </Marker>
      </Fragment>
    );
  });
}

/**
 * Karnataka / Bengaluru Leaflet map with PNG truck sprites, dual route trails, and camera presets.
 */
export function SimulationMap({ warehouses, cities, trucks, selectedTruck, viewPreset, onViewPreset, onSelect }) {
  return (
    <div className="relative h-full w-full">
      <div className="absolute right-3 top-3 z-[450] flex items-center gap-1 rounded-lg border border-neutral-200 bg-white/95 p-1 shadow-sm backdrop-blur-sm">
        {Object.values(MAP_VIEW_PRESETS).map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onViewPreset(preset.id)}
            className={`min-h-9 rounded-md px-2.5 font-mono text-[11px] font-medium transition-colors ${
              viewPreset === preset.id
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <MapContainer center={MAP_CENTER} zoom={MAP_ZOOM} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {warehouses.map((wh) => (
          <Marker key={wh.id} position={[wh.lat, wh.lng]} icon={getWarehouseIcon(wh.shortName || wh.id)}>
            <Tooltip direction="top" offset={[0, -8]}>{wh.name}</Tooltip>
          </Marker>
        ))}
        {cities.map((city) => (
          <Marker key={city.id} position={[city.lat, city.lng]} icon={cityIcon}>
            <Tooltip direction="top" offset={[0, -6]}>{city.name}</Tooltip>
          </Marker>
        ))}
        <TruckLayer trucks={trucks} selectedId={selectedTruck?.shipmentId} onSelect={onSelect} />
        <FocusController truck={selectedTruck} viewPreset={viewPreset} />
      </MapContainer>
    </div>
  );
}
