import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, Polyline, Circle, Tooltip } from 'react-leaflet';
import L from 'leaflet';

import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

// Setup leaflet default styling correctly
L.Icon.Default.mergeOptions({
  iconRetinaUrl: iconRetina,
  iconUrl: iconUrl,
  shadowUrl: shadowUrl,
});

const createCustomIcon = (colorClass: string, label: string) => {
  return L.divIcon({
    className: 'custom-div-icon',
    html: `<div class="flex flex-col items-center justify-center -ml-3 -mt-6">
             <div class="w-6 h-6 rounded-full shadow-md border-2 border-white flex items-center justify-center text-white text-[10px] font-bold ${colorClass}">
               ${label}
             </div>
             <div class="w-1 h-3 ${colorClass} opacity-80"></div>
             <div class="w-1.5 h-1.5 rounded-full ${colorClass}"></div>
           </div>`,
    iconSize: [24, 34],
    iconAnchor: [12, 34],
    popupAnchor: [0, -34]
  });
};

const departureIcon = createCustomIcon('bg-blue-600', '起');
const destinationIcon = createCustomIcon('bg-orange-500', '终');
const stationIcon = createCustomIcon('bg-indigo-500', '站');
const airportIcon = createCustomIcon('bg-sky-500', '飞');
const busStationIcon = createCustomIcon('bg-emerald-500', '汽');
const attractionIcon = createCustomIcon('bg-pink-500', '景');

const transitIcon = createCustomIcon('bg-purple-500', '中');

export type Coordinates = { lat: number; lng: number };

export interface Station {
  id: number;
  name: string;
  lat: number;
  lng: number;
  type?: string; 
}

function MapFlyTo({ coords }: { coords: Coordinates | null }) {
  const map = useMapEvents({});
  useEffect(() => {
    if (coords) {
      map.flyTo([coords.lat, coords.lng], map.getZoom() > 10 ? map.getZoom() : 12, { duration: 1.5 });
    }
  }, [coords, map]);
  return null;
}

function MapClickHandler({ onClick }: { onClick: (coords: Coordinates) => void }) {
  useMapEvents({
    click(e) {
      onClick(e.latlng);
    },
  });
  return null;
}

interface MapSectionProps {
  onMapClick: (coords: Coordinates) => void;
  departure: Coordinates | null;
  depName: string | null;
  transit?: Coordinates | null;
  transitName?: string | null;
  destination: Coordinates | null;
  destName: string | null;
  stationSearchCoords?: Coordinates | null;
  stationSearchName?: string | null;
  nearbyStations?: Station[];
  searchCenter?: Coordinates | null;
  searchRadius?: number;
  onStationSelect?: (station: Station) => void;
  aiMapPoints?: { name: string; type: 'city' | 'attraction'; lat: number; lng: number }[];
  focusCoords?: Coordinates | null;
  searchedLocation?: { lat: number; lng: number; name: string } | null;
  onAddSearchedLocation?: (lat: number, lng: number, name: string) => void;
}

const aiCityIcon = createCustomIcon('bg-purple-600', '城');
const aiAttractionIcon = createCustomIcon('bg-teal-500', '景');
const searchedLocationIcon = createCustomIcon('bg-orange-500', '搜');

function SearchedMarker({ location, onAdd }: { location: {lat: number, lng: number, name: string}, onAdd?: any }) {
  const markerRef = React.useRef<L.Marker>(null);
  
  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [location]);

  return (
    <Marker
      ref={markerRef}
      position={[location.lat, location.lng]}
      icon={searchedLocationIcon}
      zIndexOffset={1000}
    >
      <Popup>
        <div className="p-1 min-w-[120px] text-center">
          <h3 className="font-bold text-gray-800 mb-2">{location.name}</h3>
          {onAdd && (
            <button
              onClick={() => onAdd(location.lat, location.lng, location.name)}
              className="w-full mt-1 bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-blue-700 transition"
            >
              添加到行程计划
            </button>
          )}
        </div>
      </Popup>
    </Marker>
  );
}

export function MapSection({ onMapClick, departure, depName, transit, transitName, destination, destName, stationSearchCoords, stationSearchName, nearbyStations = [], searchCenter, searchRadius = 50000, onStationSelect, aiMapPoints = [], focusCoords = null, searchedLocation = null, onAddSearchedLocation }: MapSectionProps) {
  return (
    <MapContainer 
      center={[35.8617, 104.1954]} // Center of China approx
      zoom={5} 
      className="w-full h-full z-0 relative"
      zoomControl={false}
    >
      <TileLayer
        url="https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}"
        attribution='&copy; 高德地图'
      />
      
      <MapFlyTo coords={focusCoords} />
      <MapClickHandler onClick={onMapClick} />
      
      {searchCenter && (
        <Circle 
          center={[searchCenter.lat, searchCenter.lng]} 
          radius={searchRadius} 
          pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.1, weight: 2 }}
        />
      )}

      {nearbyStations.map(station => {
        let icon = stationIcon;
        if (station.type === 'airport') icon = airportIcon;
        else if (station.type === 'bus_station') icon = busStationIcon;
        else if (station.type === 'attraction') icon = attractionIcon;

        return (
          <Marker 
            key={`station-${station.id}`} 
            position={[station.lat, station.lng]} 
            icon={icon}
          >
            <Tooltip direction="top" offset={[0, -20]} opacity={1}>
              {station.name}
            </Tooltip>
            <Popup autoPan={true}>
                <div className="text-center min-w-[120px] flex flex-col space-y-1.5">
                  <h3 className="font-bold text-gray-800 mb-1">{station.name}</h3>
                  {station.type !== 'attraction' && (
                    <button 
                       onClick={() => onStationSelect && onStationSelect(station)}
                       className="w-full bg-indigo-500 hover:bg-indigo-600 text-white py-1.5 rounded text-xs transition-colors shadow-sm"
                    >
                       选为出发/目的地
                    </button>
                  )}
                  {onAddSearchedLocation && (
                    <button 
                       onClick={() => onAddSearchedLocation(station.lat, station.lng, station.name)}
                       className="w-full bg-blue-600 hover:bg-blue-700 text-white py-1.5 rounded text-xs transition-colors shadow-sm"
                    >
                       添加到行程计划
                    </button>
                  )}
                </div>
            </Popup>
          </Marker>
        );
      })}

      {departure && (
        <Marker position={[departure.lat, departure.lng]} icon={departureIcon}>
          <Popup autoPan={true}>
             <div className="text-center min-w-[100px]">
               <h3 className="font-bold text-gray-800">{depName || '获取位置中...'}</h3>
               <p className="text-xs text-gray-500 mt-1">选定的出发地</p>
             </div>
          </Popup>
        </Marker>
      )}

      {destination && (
        <Marker position={[destination.lat, destination.lng]} icon={destinationIcon}>
          <Popup autoPan={true}>
             <div className="text-center min-w-[100px]">
               <h3 className="font-bold text-gray-800">{destName || '获取位置中...'}</h3>
               <p className="text-xs text-gray-500 mt-1">选定的目的地</p>
             </div>
          </Popup>
        </Marker>
      )}

      {transit && (
        <Marker position={[transit.lat, transit.lng]} icon={transitIcon}>
          <Popup autoPan={true}>
             <div className="text-center min-w-[100px]">
               <h3 className="font-bold text-gray-800">{transitName || '获取位置中...'}</h3>
               <p className="text-xs text-gray-500 mt-1">选定的中转地</p>
             </div>
          </Popup>
        </Marker>
      )}

      {departure && transit && (
        <Polyline 
          positions={[[departure.lat, departure.lng], [transit.lat, transit.lng]]}
          color="#8b5cf6"
          weight={3}
          opacity={0.6}
          dashArray="8, 8"
        />
      )}

      {transit && destination && (
        <Polyline 
          positions={[[transit.lat, transit.lng], [destination.lat, destination.lng]]}
          color="#3b82f6"
          weight={3}
          opacity={0.6}
          dashArray="8, 8"
        />
      )}

      {stationSearchCoords && (
        <Marker position={[stationSearchCoords.lat, stationSearchCoords.lng]} icon={stationIcon}>
          <Popup autoPan={true}>
             <div className="text-center min-w-[100px]">
               <h3 className="font-bold text-gray-800">{stationSearchName || '获取位置中...'}</h3>
               <p className="text-xs text-gray-500 mt-1">选定的车站</p>
             </div>
          </Popup>
        </Marker>
      )}

      {departure && destination && !transit && (
        <Polyline 
          positions={[[departure.lat, departure.lng], [destination.lat, destination.lng]]}
          color="#3b82f6"
          weight={3}
          opacity={0.6}
          dashArray="8, 8"
        />
      )}
      {aiMapPoints.map((pt, idx) => (
        <Marker 
          key={`ai-pt-${idx}`} 
          position={[pt.lat, pt.lng]} 
          icon={pt.type === 'city' ? aiCityIcon : aiAttractionIcon}
        >
          <Tooltip direction="top" offset={[0, -20]} opacity={1} permanent={pt.type === 'city'}>
            <span className="font-bold">{pt.name}</span>
          </Tooltip>
        </Marker>
      ))}

      {aiMapPoints.length > 1 && (
        <Polyline 
          positions={aiMapPoints.map(pt => [pt.lat, pt.lng])}
          color="#9333ea"
          weight={4}
          opacity={0.8}
        />
      )}

      {searchedLocation && (
        <SearchedMarker location={searchedLocation} onAdd={onAddSearchedLocation} />
      )}
    </MapContainer>
  );
}
