import React, { useState, useEffect } from 'react';
import { Train, Clock, MapPin, Users, Plus, Check } from 'lucide-react';

export type TicketClass = {
  businessClass: string;
  firstClass: string;
  secondClass: string;
  hardSleeper: string;
  hardSeat: string;
  noSeat: string;
};

export type TrainSchedule = {
  id: string;
  trainNumber: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  seats: TicketClass;
};

export function TrainList({ schedules, isMock, message, onAddToPlan }: { schedules: TrainSchedule[], isMock: boolean, message?: string, onAddToPlan?: (schedule: TrainSchedule) => void }) {
  const [activeType, setActiveType] = useState('全部');
  const [activeFrom, setActiveFrom] = useState('全部');
  const [activeTo, setActiveTo] = useState('全部');
  
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const handleAdd = (train: TrainSchedule) => {
    if (onAddToPlan) {
      onAddToPlan(train);
      setAddedIds(prev => new Set(prev).add(train.id));
      setTimeout(() => {
        setAddedIds(prev => {
          const next = new Set(prev);
          next.delete(train.id);
          return next;
        });
      }, 2000);
    }
  };

  // Reset filters when schedules change
  useEffect(() => {
    setActiveType('全部');
    setActiveFrom('全部');
    setActiveTo('全部');
  }, [schedules]);

  if (schedules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-gray-500 bg-white shadow-sm rounded-xl border border-gray-100">
         <Train className="w-12 h-12 mb-4 text-gray-300" />
         <p>未查询到所选日期的相关列车信息</p>
         <p className="text-sm mt-2 text-gray-400">尝试更换出发地或目的地重试</p>
         {message && <p className="text-xs text-orange-500 mt-4 text-center">{message}</p>}
      </div>
    );
  }

  const getTrainType = (trainNumber: string) => {
    const prefix = trainNumber.charAt(0).toUpperCase();
    if (['G', 'C'].includes(prefix)) return '高铁/城际';
    if (prefix === 'D') return '动车';
    if (prefix === 'Z') return '直达';
    if (prefix === 'T') return '特快';
    if (prefix === 'K') return '快速';
    return '普客/其他';
  };

  const categoryOrder = ['高铁/城际', '动车', '直达', '特快', '快速', '普客/其他'];
  const availableTypes = ['全部', ...categoryOrder.filter(cat => schedules.some(s => getTrainType(s.trainNumber) === cat))];
  
  const fromStations = ['全部', ...Array.from(new Set(schedules.map(s => s.fromStation)))];
  const toStations = ['全部', ...Array.from(new Set(schedules.map(s => s.toStation)))];

  const displayedSchedules = schedules.filter(train => {
    const typeMatch = activeType === '全部' || getTrainType(train.trainNumber) === activeType;
    const fromMatch = activeFrom === '全部' || train.fromStation === activeFrom;
    const toMatch = activeTo === '全部' || train.toStation === activeTo;
    return typeMatch && fromMatch && toMatch;
  });

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 space-y-3">
        <div className="flex items-start">
           <span className="text-xs font-semibold text-gray-400 w-10 mt-2 shrink-0">车型</span>
           <div className="flex flex-wrap gap-2 flex-1">
              {availableTypes.map(cat => (
                <FilterBadge 
                  key={cat} 
                  label={cat} 
                  active={activeType === cat} 
                  onClick={() => setActiveType(cat)} 
                  count={cat === '全部' ? schedules.length : schedules.filter(s => getTrainType(s.trainNumber) === cat).length} 
                />
              ))}
           </div>
        </div>
        {fromStations.length > 2 && (
          <div className="flex items-start border-t border-gray-100 pt-3">
             <span className="text-xs font-semibold text-gray-400 w-10 mt-2 shrink-0">出发</span>
             <div className="flex flex-wrap gap-2 flex-1">
                {fromStations.map(station => (
                  <FilterBadge 
                    key={station} 
                    label={station} 
                    active={activeFrom === station} 
                    onClick={() => setActiveFrom(station)} 
                    count={station === '全部' ? schedules.length : schedules.filter(s => s.fromStation === station).length} 
                  />
                ))}
             </div>
          </div>
        )}
        {toStations.length > 2 && (
          <div className="flex items-start border-t border-gray-100 pt-3">
             <span className="text-xs font-semibold text-gray-400 w-10 mt-2 shrink-0">到达</span>
             <div className="flex flex-wrap gap-2 flex-1">
                {toStations.map(station => (
                  <FilterBadge 
                    key={station} 
                    label={station} 
                    active={activeTo === station} 
                    onClick={() => setActiveTo(station)} 
                    count={station === '全部' ? schedules.length : schedules.filter(s => s.toStation === station).length} 
                  />
                ))}
             </div>
          </div>
        )}
      </div>
      
      <div className="space-y-4">
        {displayedSchedules.length === 0 && (
          <div className="text-center py-8 text-gray-400 bg-white border border-gray-100 rounded-xl">
             <p>没有符合对应筛选条件的班次</p>
          </div>
        )}
        {displayedSchedules.map((train) => (
          <div key={train.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
            <div className="p-4 bg-gradient-to-r from-blue-50 to-white flex justify-between items-center border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">
                  {train.trainNumber}
                </span>
                <span className="text-sm text-gray-500 flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  历时: {train.duration}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                {onAddToPlan && (
                  <button 
                    onClick={() => handleAdd(train)}
                    className={`flex items-center px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${addedIds.has(train.id) ? 'bg-green-100 text-green-700' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'}`}
                  >
                    {addedIds.has(train.id) ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        已添加
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-1" />
                        计划
                      </>
                    )}
                  </button>
                )}
                <button className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors">
                  预订
                </button>
              </div>
            </div>
            
            <div className="p-5 flex items-center justify-between">
              <div className="text-center w-1/3">
                <div className="text-2xl font-bold text-gray-900">{train.departureTime}</div>
                <div className="text-sm text-gray-600 mt-1 flex items-center justify-center">
                  <MapPin className="w-3 h-3 mr-1" />
                  {train.fromStation}
                </div>
              </div>
              
              <div className="w-1/3 flex flex-col items-center">
                <div className="w-full relative flex items-center justify-center">
                  <div className="w-full h-px bg-gray-300 absolute top-1/2"></div>
                  <Train className="w-5 h-5 text-gray-400 bg-white relative px-1" />
                </div>
              </div>
              
              <div className="text-center w-1/3">
                <div className="text-2xl font-bold text-gray-900">{train.arrivalTime}</div>
                <div className="text-sm text-gray-600 mt-1 flex items-center justify-center">
                  <MapPin className="w-3 h-3 mr-1" />
                  {train.toStation}
                </div>
              </div>
            </div>
            
            <div className="bg-gray-50 p-4 border-t border-gray-100 place-items-center">
               <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-sm text-center">
                  <SeatStatus label="商务座" status={train.seats.businessClass} />
                  <SeatStatus label="一等座" status={train.seats.firstClass} />
                  <SeatStatus label="二等座" status={train.seats.secondClass} />
                  <SeatStatus label="软卧" status={train.seats.hardSleeper} />
                  <SeatStatus label="硬座" status={train.seats.hardSeat} />
                  <SeatStatus label="无座" status={train.seats.noSeat} />
               </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SeatStatus({ label, status }: { label: string, status: string }) {
  const isAvailable = status !== '--' && status !== '无' && status !== '';
  const isText = status === '有';
  
  return (
    <div className="flex flex-col items-center">
      <span className="text-gray-500 text-xs mb-1">{label}</span>
      <span className={`font-medium ${
        isText ? 'text-green-600' : 
        isAvailable ? 'text-orange-600' : 'text-gray-400'
      }`}>
        {status || '--'}
      </span>
    </div>
  );
}

const FilterBadge: React.FC<{ label: string, active: boolean, onClick: () => void, count: number }> = ({ label, active, onClick, count }) => {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors border ${
         active 
         ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
         : 'bg-white text-gray-600 border-gray-200 hover:bg-blue-50'
      }`}
    >
      {label} {label !== '全部' && <span className="opacity-80 font-normal ml-0.5">({count})</span>}
    </button>
  );
}
