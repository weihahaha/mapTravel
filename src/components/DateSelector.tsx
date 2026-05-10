import React, { useState, useRef, useEffect } from 'react';
import { format, addDays, startOfMonth, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, isSameMonth, differenceInDays } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface DateSelectorProps {
  value: string;
  onChange: (date: string) => void;
}

export function DateSelector({ value, onChange }: DateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const today = new Date();
  today.setHours(0,0,0,0);
  const maxDate = addDays(today, 14);

  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date(value || today)));

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (date: Date) => {
    if (date >= today && date <= maxDate) {
      onChange(format(date, 'yyyy-MM-dd'));
      setIsOpen(false);
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  const weekDays = ['一', '二', '三', '四', '五', '六', '日'];

  let label = '';
  if (value) {
    const diff = differenceInDays(new Date(value + 'T00:00:00'), today);
    if (diff === 0) label = '今天';
    else if (diff === 1) label = '明天';
    else if (diff === 2) label = '后天';
    else label = `${diff}天后`;
  }

  return (
    <div className="relative" ref={containerRef}>
      <div 
        className="relative flex items-center cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <CalendarIcon className="w-5 h-5 text-gray-400 absolute left-3" />
        <div className={`w-full pl-10 pr-4 py-2.5 bg-gray-50 border rounded-lg text-gray-900 transition-all flex justify-between items-center ${isOpen ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200 hover:border-blue-400'}`}>
             <span>{value ? format(new Date(value), 'yyyy-MM-dd') : '请选择日期'}</span>
             <span className="text-blue-500 text-xs font-medium">
                {label}
             </span>
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-full right-0 md:top-0 md:left-full md:right-auto mt-2 md:mt-0 md:ml-4 w-[280px] bg-white rounded-xl shadow-2xl border border-gray-100 z-[100] p-4">
          <div className="flex justify-between items-center mb-4">
             <button type="button" onClick={() => setCurrentMonth(startOfMonth(addDays(monthStart, -1)))} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
               <ChevronLeft className="w-5 h-5 text-gray-600" />
             </button>
             <span className="font-medium text-gray-800">{format(currentMonth, 'yyyy年 MM月')}</span>
             <button type="button" onClick={() => setCurrentMonth(startOfMonth(addDays(monthEnd, 1)))} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
               <ChevronRight className="w-5 h-5 text-gray-600" />
             </button>
          </div>
          
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {weekDays.map(day => (
              <div key={day} className="text-xs font-medium text-gray-400">{day}</div>
            ))}
          </div>
          
          <div className="grid grid-cols-7 gap-1">
            {days.map(day => {
              const isSelectable = day >= today && day <= maxDate;
              const isSelected = format(day, 'yyyy-MM-dd') === value;
              const isCurrentMonth = isSameMonth(day, monthStart);
              
              return (
                <button
                  key={day.toString()}
                  type="button"
                  disabled={!isSelectable}
                  onClick={() => handleSelect(day)}
                  className={`
                    h-8 w-8 rounded-full flex items-center justify-center text-sm transition-colors mx-auto
                    ${!isCurrentMonth ? 'text-gray-300' : ''}
                    ${isSelectable ? 'hover:bg-blue-100 cursor-pointer' : 'opacity-30 cursor-not-allowed'}
                    ${isSelected ? 'bg-blue-600 text-white hover:bg-blue-700 font-bold shadow-sm' : 'text-gray-700'}
                    ${isSelectable && !isSelected ? 'text-gray-900 bg-white hover:text-blue-700' : ''}
                  `}
                >
                  {format(day, 'd')}
                </button>
              )
            })}
          </div>
          <div className="mt-4 flex justify-between items-center border-t border-gray-50 pt-3">
             <div className="text-xs text-gray-400 flex items-center">
                <span className="w-2 h-2 rounded-full bg-blue-600 mr-1.5"></span>
                可售日期
             </div>
             <button 
               type="button" 
               onClick={() => handleSelect(today)}
               className="text-xs text-blue-600 font-medium hover:text-blue-800"
             >
               回到今天
             </button>
          </div>
        </div>
      )}
    </div>
  );
}
