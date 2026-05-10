import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Search, Loader2, MapPin } from 'lucide-react';

interface LocationSearchProps {
  onSelect: (lat: number, lng: number, name: string) => void;
}

export function LocationSearch({ onSelect }: LocationSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (query.trim().length > 1) {
        searchLocation(query);
      } else {
        setResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const searchLocation = async (searchQuery: string) => {
    setLoading(true);
    try {
      const response = await axios.get(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery)}&format=json&limit=5&addressdetails=1`);
      setResults(response.data);
      setShowDropdown(true);
    } catch (error) {
      console.error('Error searching location:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (result: any) => {
    onSelect(parseFloat(result.lat), parseFloat(result.lon), result.display_name);
    setQuery(result.name || result.display_name.split(',')[0]);
    setShowDropdown(false);
  };

  return (
    <div className="relative w-64 z-[1000]" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowDropdown(true);
          }}
          placeholder="搜索地点..."
          className="w-full pl-10 pr-4 py-2 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        />
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </div>
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-lg border border-gray-100 overflow-hidden max-h-60 overflow-y-auto">
          {results.map((result, idx) => (
            <button
              key={idx}
              onClick={() => handleSelect(result)}
              className="w-full text-left px-4 py-2 hover:bg-gray-50 border-b border-gray-50 last:border-0 transition-colors flex items-start"
            >
              <MapPin className="w-4 h-4 text-blue-500 mt-1 flex-shrink-0 mr-2" />
              <div className="flex flex-col">
                <span className="text-sm font-medium text-gray-800">{result.name || result.display_name.split(',')[0]}</span>
                <span className="text-xs text-gray-400 truncate w-full">{result.display_name}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
