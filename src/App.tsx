import React, { useState } from 'react';
import axios from 'axios';
import { MapSection, Coordinates, Station } from './components/MapSection';
import { TrainList, TrainSchedule } from './components/TrainList';
import { StationScheduleList } from './components/StationScheduleList';
import { StationAutocomplete } from './components/StationAutocomplete';
import { TravelPlanModal, PlanItem } from './components/TravelPlanModal';
import { DateSelector } from './components/DateSelector';
import { LocationSearch } from './components/LocationSearch';
import { format, addDays } from 'date-fns';
import { generateTravelPlanStream, AITravelPlan, geocodeCities } from './services/aiService';
import Markdown from 'react-markdown';
import { Search, MapPin, Calendar as CalendarIcon, X, Loader2, Navigation, Map as MapIcon, Settings, Plus, Calendar, ChevronRight, Sparkles } from 'lucide-react';
import { station_names } from './components/data/stationNames';

const validStationNames = new Set<string>();
const validStationNamesArray: string[] = [];
if (typeof station_names === 'string') {
  station_names.split('@').filter(Boolean).forEach(entry => {
    const parts = entry.split('|');
    if (parts.length > 1) {
      if (!validStationNames.has(parts[1])) {
        validStationNames.add(parts[1]);
        validStationNamesArray.push(parts[1]);
      }
    }
  });
}

export default function App() {
  const today = new Date();
  const minDate = format(today, 'yyyy-MM-dd');
  const maxDate = format(addDays(today, 14), 'yyyy-MM-dd');

  const [departureCity, setDepartureCity] = useState('');
  const [departure, setDeparture] = useState<Coordinates | null>(null);
  const [departureDate, setDepartureDate] = useState(minDate);
  
  const [showTransit, setShowTransit] = useState(false);
  const [transitCity, setTransitCity] = useState('');
  const [transit, setTransit] = useState<Coordinates | null>(null);

  const [destination, setDestination] = useState<Coordinates | null>(null);
  const [destinationCity, setDestinationCity] = useState('');
  
  const [searchMode, setSearchMode] = useState<'route' | 'station' | 'ai_plan'>('route');
  const [stationSearchCity, setStationSearchCity] = useState('');
  const [stationSearchDate, setStationSearchDate] = useState(minDate);
  const [stationSearchCoords, setStationSearchCoords] = useState<Coordinates | null>(null);

  const [aiPlanDeparture, setAiPlanDeparture] = useState('');
  const [aiPlanDestinations, setAiPlanDestinations] = useState<string[]>([]);
  const [aiPlanDestinationInput, setAiPlanDestinationInput] = useState('');
  const [aiPlanResult, setAiPlanResult] = useState<AITravelPlan | null>(null);
  const [loadingAiPlan, setLoadingAiPlan] = useState(false);

  const [selectionMode, setSelectionMode] = useState<'departure' | 'transit' | 'destination' | 'station'>('departure');
  const [allNearbyStations, setAllNearbyStations] = useState<Station[]>([]);
  const [filterValidStations, setFilterValidStations] = useState(false);
  const [searchRadius, setSearchRadius] = useState(20000);
  const [searchCenter, setSearchCenter] = useState<Coordinates | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [draftPlanItems, setDraftPlanItems] = useState<PlanItem[]>([]);
  const [customApiKey, setCustomApiKey] = useState(() => localStorage.getItem('CUSTOM_GEMINI_API_KEY') || '');

  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2000);
  };

  const handleAddTrainToPlan = (schedule: any, type: 'route' | 'station', date: string) => {
    const newItem: PlanItem = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name: type === 'route' ? schedule.trainNumber : (schedule.station || schedule.name || '车站'),
      type,
      data: schedule,
      date,
      addedAt: Date.now()
    };
    setDraftPlanItems(prev => [...prev, newItem]);
    showToast('已成功添加到出行计划！');
  };

  const handleAddAiPlanToDraft = () => {
    if (!aiPlanResult || !aiPlanResult.markdownDesc) return;
    
    const newItems: PlanItem[] = [];
    const groupId = Date.now().toString();
    const dateStr = format(new Date(), 'yyyy-MM-dd');
    
    if (aiPlanResult.mapPoints && aiPlanResult.mapPoints.length > 0) {
      aiPlanResult.mapPoints.forEach((pt, i) => {
        newItems.push({
          id: groupId + '-' + i,
          name: pt.name,
          type: pt.type as 'city' | 'attraction',
          lat: pt.lat,
          lng: pt.lng,
          date: dateStr,
          addedAt: Date.now() + i
        });
      });
    }
    
    newItems.push({
      id: groupId + '-doc',
      name: `路线规划：${aiPlanDeparture} 连线游`,
      type: 'document',
      data: { markdownDesc: aiPlanResult.markdownDesc, departure: aiPlanDeparture },
      date: dateStr,
      addedAt: Date.now() + 1000
    });
    
    setDraftPlanItems(prev => [...prev, ...newItems]);
    showToast('已成功添加到出行计划！');
    setShowPlanModal(true);
  };

  const handleAddLocationToPlan = (lat: number, lng: number, name: string) => {
    const newItem: PlanItem = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name: name,
      type: 'attraction',
      lat: lat,
      lng: lng,
      date: format(new Date(), 'yyyy-MM-dd'),
      addedAt: Date.now()
    };
    setDraftPlanItems(prev => [...prev, newItem]);
    showToast(`已将 ${name} 添加到出行计划！`);
    setSearchedLocation(null);
  };

  const nearbyStations = React.useMemo(() => {
    if (!filterValidStations) return allNearbyStations;
    return allNearbyStations.filter(s => {
       const cleanName1 = s.name.replace(/(火车站|客运站|站)$/, '');
       const cleanName2 = s.name.replace(/站 /g, '').replace(/火车站/, '').trim();
       return validStationNames.has(s.name) || validStationNames.has(cleanName1) || validStationNames.has(cleanName2);
    });
  }, [allNearbyStations, filterValidStations]);

  const [loadingMap, setLoadingMap] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [schedules, setSchedules] = useState<TrainSchedule[]>([]);
  const [isMock, setIsMock] = useState(false);
  const [message, setMessage] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [focusCoords, setFocusCoords] = useState<Coordinates | null>(null);
  const [searchedLocation, setSearchedLocation] = useState<{ lat: number, lng: number, name: string } | null>(null);

  const fetchNearbyStations = async (coords: Coordinates) => {
    setLoadingMap(true);
    setSearchCenter(coords);
    setFocusCoords(coords);
    try {
      const radius = searchRadius;
      const query = `[out:json][timeout:25];(
        node["railway"="station"]["station"!="subway"](around:${radius},${coords.lat},${coords.lng});
        way["railway"="station"]["station"!="subway"](around:${radius},${coords.lat},${coords.lng});
        relation["railway"="station"]["station"!="subway"](around:${radius},${coords.lat},${coords.lng});
        node["aeroway"="aerodrome"](around:${radius},${coords.lat},${coords.lng});
        way["aeroway"="aerodrome"](around:${radius},${coords.lat},${coords.lng});
        relation["aeroway"="aerodrome"](around:${radius},${coords.lat},${coords.lng});
        node["amenity"="bus_station"](around:${radius},${coords.lat},${coords.lng});
        way["amenity"="bus_station"](around:${radius},${coords.lat},${coords.lng});
        relation["amenity"="bus_station"](around:${radius},${coords.lat},${coords.lng});
        node["tourism"="attraction"](around:${radius},${coords.lat},${coords.lng});
        way["tourism"="attraction"](around:${radius},${coords.lat},${coords.lng});
        relation["tourism"="attraction"](around:${radius},${coords.lat},${coords.lng});
      );out center;`;
      
      const res = await axios.get(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
      
      console.log("OSM Overpass Data:", res.data);
      
      const stations: Station[] = res.data.elements
        .filter((el: any) => {
           if (!el.tags) return false;
           const name = el.tags['name:zh'] || el.tags.name;
           if (!name) return false;
           if (name.includes('地铁') || name.includes('Subway') || name.includes('Metro')) return false;
           if (el.tags.station === 'subway' || el.tags.station === 'light_rail' || el.tags.subway === 'yes') return false;
           return true;
        })
        .map((el: any) => {
          let type = 'station';
          if (el.tags.aeroway === 'aerodrome') type = 'airport';
          else if (el.tags.amenity === 'bus_station') type = 'bus_station';
          else if (el.tags.tourism) type = 'attraction';
          
          return {
            id: el.id,
            name: el.tags['name:zh'] || el.tags.name,
            lat: el.lat || el.center?.lat,
            lng: el.lon || el.center?.lon,
            type
          };
        });

      const uniqueStationsMap = new Map<string, Station>();
      stations.forEach(s => uniqueStationsMap.set(s.name, s));
      
      setAllNearbyStations(Array.from(uniqueStationsMap.values()));
    } catch (error) {
      console.error("Failed to fetch stations from Overpass API", error);
    } finally {
      setLoadingMap(false);
    }
  };

  const handleStationSelect = (station: Station) => {
    if (searchMode === 'station' || selectionMode === 'station') {
      setStationSearchCity(station.name);
      setStationSearchCoords({ lat: station.lat, lng: station.lng });
    } else {
      if (selectionMode === 'departure') {
        setDepartureCity(station.name);
        setDeparture({ lat: station.lat, lng: station.lng });
        setSelectionMode(showTransit ? 'transit' : 'destination');
      } else if (selectionMode === 'transit') {
        setTransitCity(station.name);
        setTransit({ lat: station.lat, lng: station.lng });
        setSelectionMode('destination');
      } else {
        setDestinationCity(station.name);
        setDestination({ lat: station.lat, lng: station.lng });
      }
    }
    setAllNearbyStations([]);
    setSearchCenter(null);
  };

  const [stationSchedules, setStationSchedules] = useState<any[]>([]);

  const queryStationSchedule = async (station: string, date: string) => {
    if (!station || !date) return;
    
    setLoadingTickets(true);
    setShowResults(true);
    try {
      const res = await axios.get(`/api/station-schedule?station=${encodeURIComponent(station)}&date=${encodeURIComponent(date)}`);
      
      setStationSchedules(res.data.data || []);
      setIsMock(res.data.isMock || false);
      setMessage(res.data.message || '');
      
    } catch (error) {
      console.error('Station schedule query failed', error);
      setMessage('网络请求失败，请稍后重试');
      setStationSchedules([]);
    } finally {
      setLoadingTickets(false);
    }
  };

  const handleStationManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stationSearchCity && stationSearchDate) {
      queryStationSchedule(stationSearchCity, stationSearchDate);
      
      try {
        if (!stationSearchCoords) {
           const coords = await geocodeCities([stationSearchCity]);
           if (coords.length > 0) {
             setStationSearchCoords(coords[0]);
           }
        }
      } catch (err) {
        console.error('Geocode failed', err);
      }
    } else {
       alert("请输入车站名称（也可以在地图上点击）");
    }
  };

  const queryTickets = async (from: string, to: string, date: string) => {
    if (!from || !to || !date) return;
    
    setLoadingTickets(true);
    setShowResults(true);
    try {
      // In development / preview we proxy this through our express server
      const res = await axios.get(`/api/tickets?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}`);
      
      setSchedules(res.data.data || []);
      setIsMock(res.data.isMock || false);
      setMessage(res.data.message || '');
      
    } catch (error) {
      console.error('Ticket query failed', error);
      setMessage('网络请求失败，请稍后重试');
      setSchedules([]);
    } finally {
      setLoadingTickets(false);
    }
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (departureCity && destinationCity && departureDate) {
      queryTickets(departureCity, destinationCity, departureDate);
      
      try {
        const citiesToGeocode = [];
        if (!departure) citiesToGeocode.push(departureCity);
        if (transitCity && !transit) citiesToGeocode.push(transitCity);
        if (!destination) citiesToGeocode.push(destinationCity);

        if (citiesToGeocode.length > 0) {
           const coords = await geocodeCities(citiesToGeocode);
           let coordIndex = 0;
           if (!departure && coords[coordIndex]) {
             setDeparture(coords[coordIndex++]);
           }
           if (transitCity && !transit && coords[coordIndex]) {
             setTransit(coords[coordIndex++]);
           }
           if (!destination && coords[coordIndex]) {
             setDestination(coords[coordIndex++]);
           }
        }
      } catch (err) {
        console.error('Geocode failed', err);
      }
    } else {
       alert("请输入出发地和目的地（也可以在地图上点击）");
    }
  };

  const handleAiPlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = aiPlanDestinationInput.trim();
    const currentDests = [...aiPlanDestinations];
    if (val && !currentDests.includes(val) && currentDests.length < 5) {
      currentDests.push(val);
      setAiPlanDestinations(currentDests);
      setAiPlanDestinationInput('');
    }
    const validDests = currentDests.filter(d => d.trim().length > 0);
    if (!aiPlanDeparture || validDests.length === 0) {
      alert('请输入出发城市和游玩城市');
      return;
    }
    setLoadingAiPlan(true);
    setShowResults(true);
    try {
      setAiPlanResult({ markdownDesc: '', mapPoints: [] });
      const plan = await generateTravelPlanStream(aiPlanDeparture, validDests, (text) => {
        setAiPlanResult(prev => ({ 
          markdownDesc: text, 
          mapPoints: prev?.mapPoints || [] 
        }));
      });
      setAiPlanResult(plan);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoadingAiPlan(false);
    }
  };

  return (
    <div className="flex flex-col-reverse md:flex-row h-screen w-screen overflow-hidden bg-gray-50 text-gray-900 font-sans relative">
      
      {/* Sidebar Controls & Results */}
      <div className={`w-full md:w-[400px] lg:w-[450px] bg-white shadow-2xl z-30 flex flex-col h-[50vh] md:h-full flex-shrink-0 transition-transform ${showResults ? 'translate-x-0' : ''}`}>
        
        {/* Header App Title */}
        <div className="bg-blue-600 text-white p-6 pb-8">
           <div className="flex justify-between items-center mb-1">
             <h1 className="text-2xl font-bold flex items-center">
               <MapIcon className="w-6 h-6 mr-2" />
               MapTravel
             </h1>
             <div className="flex items-center space-x-2">
               <button 
                 onClick={() => setShowPlanModal(true)}
                 className="p-2 hover:bg-blue-700/50 rounded-lg border border-transparent hover:border-blue-500/30 transition-colors relative"
                 title="出行计划"
               >
                 <Calendar className="w-5 h-5 text-blue-50" />
                 {draftPlanItems.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border border-blue-600"></span>}
               </button>
               <button 
                 onClick={() => setShowSettings(true)}
                 className="p-2 hover:bg-blue-700/50 rounded-lg border border-transparent hover:border-blue-500/30 transition-colors"
                 title="设置"
               >
                 <Settings className="w-5 h-5 text-blue-50" />
               </button>
             </div>
           </div>
           <p className="text-blue-100 text-sm mt-1">地图寻票 - 点击地图查询您的下一站</p>
        </div>
        
        {/* Search Card Overlaying Header slightly */}
        <div className="px-4 -mt-4 relative z-50">
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-visible relative">
             {/* Expand Results Button */}
             {(schedules.length > 0 || stationSchedules.length > 0) && !showResults && (
               <button 
                 onClick={() => setShowResults(true)}
                 className="absolute -right-4 md:-right-10 top-12 bg-white hover:bg-blue-50 text-blue-600 p-2 rounded-r-xl shadow-[4px_0_10px_rgba(0,0,0,0.05)] border-y border-r border-gray-200 z-0 group flex items-center justify-center w-8 md:w-10 transition-colors"
                 title="展开查询结果"
               >
                 <ChevronRight className="w-5 h-5 md:group-hover:translate-x-0.5 transition-transform shrink-0" />
               </button>
             )}
            <div className="flex border-b border-gray-100 relative z-10 bg-white rounded-t-xl">
               <button 
                 type="button"
                 onClick={() => { setSearchMode('route'); setSelectionMode('departure'); }} 
                 className={`flex-1 rounded-tl-xl py-3 text-sm font-medium transition-colors ${searchMode === 'route' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
               >车票查询</button>
               <button 
                 type="button"
                 onClick={() => { setSearchMode('station'); setSelectionMode('station'); }} 
                 className={`flex-1 py-3 text-sm font-medium transition-colors ${searchMode === 'station' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
               >车站查询</button>
               <button 
                 type="button"
                 onClick={() => { setSearchMode('ai_plan'); }} 
                 className={`flex-1 rounded-tr-xl py-3 text-sm font-medium transition-colors flex items-center justify-center ${searchMode === 'ai_plan' ? 'text-purple-600 border-b-2 border-purple-600' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
               >
                 <Sparkles className="w-3.5 h-3.5 mr-1" />
                 AI 方案
               </button>
            </div>
            
            {searchMode === 'route' ? (
              <form onSubmit={handleManualSearch} className="p-4 space-y-4">
             <div 
               className={`relative p-2 -mx-2 rounded-xl border-2 transition-all cursor-pointer ${selectionMode === 'departure' ? 'border-blue-400 bg-blue-50/50' : 'border-transparent hover:bg-gray-50'}`}
               onClick={() => setSelectionMode('departure')}
             >
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">出发地</label>
                  {selectionMode === 'departure' && <span className="text-[10px] text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded font-medium">点击地图选择</span>}
                </div>
                <div className="relative flex items-center">
                  <StationAutocomplete 
                    value={departureCity}
                    onChange={setDepartureCity}
                    stations={validStationNamesArray}
                    placeholder="输入出发城市，如: 北京"
                    icon={<MapPin className={`w-5 h-5`} />}
                    iconClassName={selectionMode === 'departure' ? 'text-blue-500' : 'text-gray-400'}
                  />
                </div>
             </div>
             
             {/* Transit Section */}
             {showTransit ? (
               <div 
                 className={`relative p-2 -mx-2 rounded-xl border-2 transition-all cursor-pointer ${selectionMode === 'transit' ? 'border-purple-400 bg-purple-50/50' : 'border-transparent hover:bg-gray-50'}`}
                 onClick={() => setSelectionMode('transit')}
               >
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">中转地</label>
                    <div className="flex items-center space-x-2">
                       {selectionMode === 'transit' && <span className="text-[10px] text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded font-medium">点击地图选择</span>}
                       <button 
                         type="button" 
                         onClick={(e) => {
                           e.stopPropagation();
                           setShowTransit(false);
                           setTransitCity('');
                           setTransit(null);
                           if (selectionMode === 'transit') setSelectionMode('destination');
                         }}
                         className="text-gray-400 hover:text-red-500 transition-colors"
                       >
                         <X className="w-4 h-4" />
                       </button>
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <StationAutocomplete 
                      value={transitCity}
                      onChange={setTransitCity}
                      stations={validStationNamesArray}
                      placeholder="输入中转城市或在地图选择"
                      icon={<MapPin className={`w-5 h-5`} />}
                      iconClassName={selectionMode === 'transit' ? 'text-purple-500' : 'text-gray-400'}
                    />
                  </div>
               </div>
             ) : (
               <div className="flex justify-center -my-2 relative z-20">
                 <button 
                   type="button" 
                   onClick={() => {
                     setShowTransit(true);
                     setSelectionMode('transit');
                   }}
                   className="flex items-center justify-center w-8 h-8 bg-gray-100 hover:bg-purple-100 text-gray-500 hover:text-purple-600 rounded-full border border-white shadow-sm ring-4 ring-white transition-colors"
                   title="添加中转地"
                 >
                   <Plus className="w-4 h-4" />
                 </button>
               </div>
             )}

             <div 
               className={`relative p-2 -mx-2 rounded-xl border-2 transition-all cursor-pointer ${selectionMode === 'destination' ? 'border-orange-400 bg-orange-50/50' : 'border-transparent hover:bg-gray-50'}`}
               onClick={() => setSelectionMode('destination')}
             >
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">目的地</label>
                  {selectionMode === 'destination' && <span className="text-[10px] text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded font-medium">点击地图选择</span>}
                </div>
                <div className="relative flex items-center">
                  <StationAutocomplete 
                    value={destinationCity}
                    onChange={setDestinationCity}
                    stations={validStationNamesArray}
                    placeholder="输入或在右侧地图点击..."
                    icon={<Navigation className={`w-5 h-5`} />}
                    iconClassName={selectionMode === 'destination' ? 'text-orange-500' : 'text-gray-400'}
                  />
                </div>
             </div>
             
             <div className="relative">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">出发日期</label>
                <DateSelector 
                  value={departureDate} 
                  onChange={setDepartureDate} 
                />
             </div>

             <button type="submit" disabled={!departureCity || !destinationCity || !departureDate} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg flex items-center justify-center transition-colors disabled:opacity-50">
                <Search className="w-4 h-4 mr-2" />
                查询车票
             </button>
            </form>
            ) : searchMode === 'station' ? (
              <form onSubmit={handleStationManualSearch} className="p-4 space-y-4">
                 <div 
                   className={`relative p-2 -mx-2 rounded-xl border-2 transition-all cursor-pointer border-blue-400 bg-blue-50/50`}
                 >
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">车站名称</label>
                      <span className="text-[10px] text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded font-medium">点击地图选择</span>
                    </div>
                    <div className="relative flex items-center">
                       <StationAutocomplete 
                         value={stationSearchCity}
                         onChange={setStationSearchCity}
                         stations={validStationNamesArray}
                         placeholder="输入车站名称..."
                         icon={<MapPin className={`w-5 h-5`} />}
                         iconClassName="text-blue-500"
                       />
                    </div>
                 </div>
                 <div className="relative">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">查询日期</label>
                    <DateSelector 
                      value={stationSearchDate} 
                      onChange={setStationSearchDate} 
                    />
                 </div>
                 <button type="submit" disabled={!stationSearchCity || !stationSearchDate} className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg flex items-center justify-center transition-colors disabled:opacity-50">
                    <Search className="w-4 h-4 mr-2" />
                    查询车次
                 </button>
              </form>
            ) : (
              <form onSubmit={handleAiPlanSubmit} className="p-4 space-y-4">
                 <div className="relative p-2 -mx-2 rounded-xl border-2 transition-all cursor-pointer border-transparent hover:bg-gray-50 focus-within:border-purple-400 focus-within:bg-purple-50/50">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">出发城市</label>
                    <div className="relative flex items-center">
                       <MapPin className="w-5 h-5 text-purple-400" />
                       <input 
                         type="text"
                         value={aiPlanDeparture}
                         onChange={(e) => setAiPlanDeparture(e.target.value)}
                         placeholder="如：北京"
                         className="w-full bg-transparent border-none focus:outline-none focus:ring-0 ml-2 text-base font-medium py-1"
                       />
                    </div>
                 </div>
                 
                 <div className="space-y-3">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">游玩城市</label>
                    <div className="relative p-2 -mx-2 rounded-xl border-2 transition-all cursor-text border-transparent focus-within:border-purple-400 hover:bg-gray-50 focus-within:bg-purple-50/50 flex flex-col gap-2">
                      {aiPlanDestinations.length > 0 && (
                        <div className="flex flex-wrap gap-2 px-1">
                          {aiPlanDestinations.map((dest, index) => (
                            <span key={index} className="inline-flex items-center bg-purple-100 text-purple-800 text-sm font-medium px-2.5 py-1 rounded-full">
                              {dest}
                              <button
                                type="button"
                                onClick={() => {
                                  const newDests = [...aiPlanDestinations];
                                  newDests.splice(index, 1);
                                  setAiPlanDestinations(newDests);
                                }}
                                className="ml-1.5 text-purple-600 hover:text-purple-900 focus:outline-none"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                      
                      {aiPlanDestinations.length < 5 && (
                        <div className="relative flex items-center">
                           <Navigation className="w-5 h-5 text-purple-400" />
                           <input 
                             type="text"
                             value={aiPlanDestinationInput}
                             onChange={(e) => setAiPlanDestinationInput(e.target.value)}
                             onKeyDown={(e) => {
                               if (e.key === 'Enter' || e.key === ',') {
                                 e.preventDefault();
                                 const val = aiPlanDestinationInput.trim();
                                 if (val) {
                                   if (!aiPlanDestinations.includes(val) && aiPlanDestinations.length < 5) {
                                     setAiPlanDestinations([...aiPlanDestinations, val]);
                                   }
                                   setAiPlanDestinationInput('');
                                 } else if (e.key === 'Enter' && aiPlanDestinations.length > 0 && aiPlanDeparture) {
                                   handleAiPlanSubmit(e as any);
                                 }
                               } else if (e.key === 'Backspace' && aiPlanDestinationInput === '' && aiPlanDestinations.length > 0) {
                                 const newDests = [...aiPlanDestinations];
                                 newDests.pop();
                                 setAiPlanDestinations(newDests);
                               }
                             }}
                             onBlur={() => {
                               const val = aiPlanDestinationInput.trim();
                               if (val && !aiPlanDestinations.includes(val) && aiPlanDestinations.length < 5) {
                                 setAiPlanDestinations([...aiPlanDestinations, val]);
                                 setAiPlanDestinationInput('');
                               }
                             }}
                             placeholder={aiPlanDestinations.length === 0 ? "输入城市并按回车或逗号分隔，如：成都" : "继续添加城市..."}
                             className="w-full bg-transparent border-none focus:outline-none focus:ring-0 ml-2 text-base font-medium py-1"
                           />
                        </div>
                      )}
                    </div>
                 </div>
                 
                 <button type="submit" disabled={!aiPlanDeparture || (aiPlanDestinations.length === 0 && aiPlanDestinationInput.trim().length === 0) || loadingAiPlan} className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium rounded-lg flex items-center justify-center transition-colors shadow-md shadow-purple-500/20 disabled:opacity-70">
                    {loadingAiPlan ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                    {loadingAiPlan ? '正在生成方案...' : 'AI 智选方案'}
                 </button>
              </form>
            )}
          </div>
        </div>

        <div className="flex-1"></div>
      </div>
      
      {/* Results Drawer Slide-Out Panel */}
      <div 
        className={`fixed md:absolute z-[100] md:z-20 flex flex-col bg-gray-50 shadow-[4px_0_24px_rgba(0,0,0,0.15)] transition-transform duration-500 ease-in-out
          inset-0 md:right-auto md:left-[400px] lg:left-[450px] md:w-[450px] lg:w-[500px] md:border-l md:border-gray-200
          ${showResults ? 'translate-y-0 md:translate-x-0' : 'translate-y-full md:translate-y-0 md:-translate-x-full'}
        `}
      >
        <div className="bg-white px-5 py-4 border-b border-gray-200 flex justify-between items-center shadow-sm z-10 shrink-0">
          <h2 className="text-lg font-bold text-gray-800 flex items-center">
             {searchMode === 'route' ? '车票查询结果' : searchMode === 'station' ? '车站车次结果' : 'AI 智选火车方案'}
             {searchMode !== 'ai_plan' && !loadingTickets && <span className="ml-3 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-normal">共 {searchMode === 'route' ? schedules.length : stationSchedules.length} 班</span>}
          </h2>
          <button 
             onClick={() => setShowResults(false)}
             className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
          >
             <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
           {searchMode === 'ai_plan' ? (
             <div className="pb-8">
               {(loadingAiPlan && (!aiPlanResult || !aiPlanResult.markdownDesc)) ? (
                 <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
                   <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                   <p className="text-gray-500 text-sm">AI 正在模拟请求12306并规划最划算火车方案...</p>
                 </div>
               ) : (
                 <>
                   {aiPlanResult?.markdownDesc ? (
                     <div className="flex flex-col">
                       <div className="markdown-body">
                         <Markdown>{aiPlanResult.markdownDesc}</Markdown>
                         {loadingAiPlan && (
                           <div className="flex items-center space-x-2 mt-4 text-purple-500">
                             <Loader2 className="w-4 h-4 animate-spin" />
                             <span className="text-sm">正在继续生成...</span>
                           </div>
                         )}
                       </div>
                       {!loadingAiPlan && (
                         <div className="mt-8 flex justify-center">
                           <button 
                             onClick={handleAddAiPlanToDraft}
                             className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg shadow-sm shadow-purple-200 transition-colors flex items-center"
                           >
                             <CalendarIcon className="w-4 h-4 mr-2" />
                             保存到我的出行计划
                           </button>
                         </div>
                       )}
                     </div>
                   ) : (
                     <div className="flex flex-col items-center justify-center text-gray-400 p-8 text-center space-y-4">
                        <Sparkles className="w-12 h-12 text-purple-200" />
                        <p>输入出发地和目的地，AI将为您提供最划算的火车出行方案</p>
                     </div>
                   )}
                 </>
               )}
             </div>
           ) : loadingTickets ? (
             <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-4">
               <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
               <p className="text-gray-500 text-sm">正在查询 12306 车次信息...</p>
             </div>
           ) : (
                <div className="pb-8">
                  {searchMode === 'route' ? (
                     <TrainList schedules={schedules} isMock={isMock} message={message} onAddToPlan={(s) => handleAddTrainToPlan(s, 'route', departureDate)} />
                  ) : (
                     <StationScheduleList schedules={stationSchedules} isMock={isMock} message={message} onAddToPlan={(s) => handleAddTrainToPlan(s, 'station', stationSearchDate)} />
                  )}
                </div>
           )}
        </div>
      </div>
      
      {/* Map Content */}
      <div className="flex-1 relative bg-blue-50">
         <div className="absolute top-4 right-4 z-[1000]">
           <LocationSearch onSelect={(lat, lng, name) => {
             setFocusCoords({ lat, lng });
             setSearchedLocation({ lat, lng, name });
             fetchNearbyStations({ lat, lng });
           }} />
         </div>
         <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur pb-1 px-4 py-2 rounded-full shadow-md z-[800] text-sm text-gray-700 font-medium pointer-events-none border border-gray-200 text-center whitespace-nowrap">
           {loadingMap ? (
             <span className="flex items-center"><Loader2 className="w-4 h-4 mr-2 animate-spin text-blue-500"/> 查找附近车站中...</span>
           ) : (
             `👆 点击地图任一位置查找车站，选为${selectionMode === 'departure' ? '出发地' : selectionMode === 'transit' ? '中转地' : selectionMode === 'station' ? '目标车站' : '目的地'}`
           )}
         </div>
         <MapSection 
           onMapClick={fetchNearbyStations} 
           departure={departure}
           depName={departureCity}
           transit={transit}
           transitName={transitCity}
           destination={destination}
           destName={destinationCity}
           stationSearchCoords={stationSearchCoords}
           stationSearchName={stationSearchCity}
           nearbyStations={nearbyStations}
           searchCenter={searchCenter}
           searchRadius={searchRadius}
           onStationSelect={handleStationSelect}
           aiMapPoints={aiPlanResult?.mapPoints || []}
           focusCoords={focusCoords}
           searchedLocation={searchedLocation}
           onAddSearchedLocation={handleAddLocationToPlan}
         />
      </div>

      {/* Travel Plan Modal */}
      {showPlanModal && (
        <TravelPlanModal 
          onClose={() => setShowPlanModal(false)}
          draftItems={draftPlanItems}
          onRemoveDraftItem={(idx) => {
            setDraftPlanItems(prev => prev.filter((_, i) => i !== idx));
          }}
          onClearDraft={() => setDraftPlanItems([])}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 flex items-center">
                <Settings className="w-5 h-5 mr-2 text-blue-500" />
                搜索设置
              </h3>
              <button 
                onClick={() => setShowSettings(false)}
                className="p-1 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  搜索半径 (米)
                </label>
                <div className="flex items-center space-x-4">
                  <input 
                    type="range" 
                    min="10000" 
                    max="200000" 
                    step="5000"
                    value={searchRadius}
                    onChange={e => setSearchRadius(Number(e.target.value))}
                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                  <span className="text-sm font-medium text-gray-600 w-16 text-right">
                    {searchRadius / 1000} km
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  在地图上点击时，查找此半径范围内的火车站。
                </p>
              </div>

              <div className="pt-4 border-t border-gray-100">
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center justify-between">
                  <span>自定义 AI API Key</span>
                  <span className="text-xs font-normal text-purple-600 bg-purple-50 px-2 py-0.5 rounded">选填</span>
                </label>
                <input 
                  type="password" 
                  value={customApiKey}
                  onChange={e => {
                    setCustomApiKey(e.target.value);
                    if (e.target.value) {
                      localStorage.setItem('CUSTOM_GEMINI_API_KEY', e.target.value);
                    } else {
                      localStorage.removeItem('CUSTOM_GEMINI_API_KEY');
                    }
                  }}
                  autoComplete="off"
                  placeholder="输入您的 Gemini API Key"
                  className="w-full text-sm py-2 px-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                />
                <p className="text-xs text-gray-400 mt-2">
                  如果在生成 AI 路线时遇到限制或频繁报错，可以配置自己的 API Key。默认使用系统提供的 Key。它将保存在您的浏览器本地缓存中。
                </p>
              </div>

              <div>
                <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center h-5 mt-0.5">
                    <input 
                      type="checkbox" 
                      checked={filterValidStations}
                      onChange={e => setFilterValidStations(e.target.checked)}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-gray-800">仅显示售票车站</span>
                    <span className="text-xs text-gray-500 mt-0.5">开启后将过滤掉货运站、废弃站等无客运业务的车站。</span>
                  </div>
                </label>
              </div>
            </div>
            
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button 
                onClick={() => setShowSettings(false)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastVisible && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-[3000] bg-gray-900 text-white px-6 py-3 rounded-full shadow-2xl flex items-center animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="w-2 h-2 bg-green-400 rounded-full mr-3 animate-pulse"></div>
          <span className="font-medium text-sm">{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
