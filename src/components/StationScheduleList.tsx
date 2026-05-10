import React, { useState } from 'react';
import { Clock, Navigation, AlertCircle, Plus, Check } from 'lucide-react';

export interface StationSchedule {
  trainNumber: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  type: 'departure' | 'arrival';
  status: string;
}

interface StationScheduleListProps {
  schedules: StationSchedule[];
  isMock: boolean;
  message: string;
  onAddToPlan?: (schedule: StationSchedule) => void;
}

export function StationScheduleList({ schedules, isMock, message, onAddToPlan }: StationScheduleListProps) {
  const [addedIdxs, setAddedIdxs] = useState<Set<number>>(new Set());

  const handleAdd = (schedule: StationSchedule, idx: number) => {
    if (onAddToPlan) {
      onAddToPlan(schedule);
      setAddedIdxs(prev => new Set(prev).add(idx));
      setTimeout(() => {
        setAddedIdxs(prev => {
          const next = new Set(prev);
          next.delete(idx);
          return next;
        });
      }, 2000);
    }
  };

  if (schedules.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center text-gray-500">
        没有找到相关的车次信息
        {message && <p className="text-sm text-red-500 mt-2">{message}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      {schedules.map((schedule, idx) => (
        <div key={idx} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-center border-b border-gray-50 pb-3 mb-3">
             <div className="flex items-center space-x-2">
               <span className="font-bold text-gray-800 text-lg">{schedule.trainNumber}</span>
               <span className={`text-xs px-2 py-0.5 rounded ${schedule.type === 'departure' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
                 {schedule.type === 'departure' ? '始发 / 途经' : '终到 / 途经'}
               </span>
             </div>
             {schedule.status && (
               <div className="flex items-center space-x-2">
                 <span className="text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded">
                   {schedule.status}
                 </span>
                 {onAddToPlan && (
                    <button 
                      onClick={() => handleAdd(schedule, idx)}
                      className={`flex items-center px-2.5 py-1 rounded text-xs font-medium transition-colors ${addedIdxs.has(idx) ? 'bg-green-100 text-green-700' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'}`}
                    >
                      {addedIdxs.has(idx) ? (
                        <>
                          <Check className="w-3 h-3 mr-1" />
                          已添加
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3 mr-1" />
                          计划
                        </>
                      )}
                    </button>
                 )}
               </div>
             )}
             {!schedule.status && onAddToPlan && (
                <button 
                  onClick={() => handleAdd(schedule, idx)}
                  className={`flex items-center px-2.5 py-1 rounded text-xs font-medium transition-colors ${addedIdxs.has(idx) ? 'bg-green-100 text-green-700' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'}`}
                >
                  {addedIdxs.has(idx) ? (
                    <>
                      <Check className="w-3 h-3 mr-1" />
                      已添加
                    </>
                  ) : (
                    <>
                      <Plus className="w-3 h-3 mr-1" />
                      计划
                    </>
                  )}
                </button>
             )}
          </div>
          
          <div className="flex items-center justify-between">
             <div className="text-center w-24">
                <div className="text-xl font-bold text-gray-800">{schedule.type === 'departure' ? schedule.departureTime : '--:--'}</div>
                <div className="text-sm font-medium text-gray-500 truncate">{schedule.fromStation}</div>
             </div>
             
             <div className="flex flex-col items-center flex-1 px-4">
                <div className="text-xs text-gray-400 mb-1 flex items-center">
                   <Clock className="w-3 h-3 mr-1" />
                   {schedule.duration}
                </div>
                <div className="w-full relative flex items-center justify-center">
                   <div className="h-[2px] w-full bg-gray-200 absolute"></div>
                   <Navigation className="w-4 h-4 text-gray-300 absolute rotate-90 bg-white" />
                </div>
             </div>
             
             <div className="text-center w-24">
                <div className="text-xl font-bold text-gray-800">{schedule.type === 'arrival' ? schedule.arrivalTime : '--:--'}</div>
                <div className="text-sm font-medium text-gray-500 truncate">{schedule.toStation}</div>
             </div>
          </div>
        </div>
      ))}
    </div>
  );
}
