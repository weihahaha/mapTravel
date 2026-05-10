import React, { useState, useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';

interface StationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  stations: string[];
  placeholder?: string;
  icon?: React.ReactNode;
  iconClassName?: string;
}

export function StationAutocomplete({ 
  value, 
  onChange, 
  stations, 
  placeholder, 
  icon,
  iconClassName 
}: StationAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filteredStations, setFilteredStations] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value && isOpen) {
      const filtered = stations
        .filter(station => station.includes(value))
        .slice(0, 10);
      setFilteredStations(filtered);
    } else {
      setFilteredStations([]);
    }
  }, [value, stations, isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.addEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="relative flex-1" ref={dropdownRef}>
      <div className="relative flex items-center">
        {icon && <div className={`absolute left-3 w-5 h-5 flex items-center justify-center ${iconClassName}`}>{icon}</div>}
        {!icon && <MapPin className={`w-5 h-5 absolute left-3 ${iconClassName || 'text-gray-400'}`} />}
        <input 
          type="text" 
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            if (value) setIsOpen(true);
          }}
          className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          placeholder={placeholder}
        />
      </div>
      
      {isOpen && filteredStations.length > 0 && (
        <div className="absolute z-[100] w-full mt-1 bg-white rounded-xl shadow-lg border border-gray-100 max-h-60 overflow-auto">
          {filteredStations.map((station, idx) => (
            <div 
              key={idx}
              className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-gray-700 text-sm border-b border-gray-50 last:border-b-0"
              onClick={() => {
                onChange(station);
                setIsOpen(false);
              }}
            >
              {station}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
