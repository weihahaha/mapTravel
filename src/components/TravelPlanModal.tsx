import React, { useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import { X, Calendar, Plus, Train, MapPin, Trash2, Save, FileText, Bookmark } from 'lucide-react';
import { TrainSchedule } from './TrainList';
import { StationSchedule } from './StationScheduleList';

export interface PlanItem {
  id?: string;
  name: string;
  type: 'city' | 'attraction' | 'route' | 'station' | 'document' | 'ai_plan';
  lat?: number;
  lng?: number;
  data?: any;
  date: string;
  addedAt: number;
}

export interface TravelPlan {
  id: string;
  name: string;
  items: PlanItem[];
  createdAt: number;
}

interface TravelPlanModalProps {
  onClose: () => void;
  draftItems: PlanItem[];
  onRemoveDraftItem: (index: number) => void;
  onClearDraft: () => void;
}

export function TravelPlanModal({ onClose, draftItems, onRemoveDraftItem, onClearDraft }: TravelPlanModalProps) {
  const [activeTab, setActiveTab] = useState<'edit' | 'saved'>('edit');
  const [planName, setPlanName] = useState('');
  const [savedPlans, setSavedPlans] = useState<TravelPlan[]>([]);
  const [viewPlan, setViewPlan] = useState<TravelPlan | null>(null);

  useEffect(() => {
    const plansStr = localStorage.getItem('travel_plans');
    if (plansStr) {
      try {
        setSavedPlans(JSON.parse(plansStr));
      } catch(e) {}
    }
  }, []);

  const savePlan = () => {
    if (!planName.trim()) {
      alert('请填写计划名称');
      return;
    }
    if (draftItems.length === 0) {
      alert('请添加至少一个行程项');
      return;
    }

    const newPlan: TravelPlan = {
      id: Date.now().toString(),
      name: planName.trim(),
      items: [...draftItems],
      createdAt: Date.now(),
    };

    const updatedPlans = [newPlan, ...savedPlans];
    setSavedPlans(updatedPlans);
    localStorage.setItem('travel_plans', JSON.stringify(updatedPlans));
    
    setPlanName('');
    onClearDraft();
    setActiveTab('saved');
  };

  const deleteSavedPlan = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedPlans.filter(p => p.id !== id);
    setSavedPlans(updated);
    localStorage.setItem('travel_plans', JSON.stringify(updated));
    if (viewPlan?.id === id) {
      setViewPlan(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[2000] flex justify-end">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-blue-600 text-white">
          <h2 className="text-xl font-bold flex items-center">
            <Calendar className="w-5 h-5 mr-2" />
            出行计划管理
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-blue-700 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('edit')}
            className={`flex-1 py-3 text-sm font-medium flex items-center justify-center transition-colors ${activeTab === 'edit' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
          >
            <FileText className="w-4 h-4 mr-2" />
            编写计划
            {draftItems.length > 0 && (
              <span className="ml-2 bg-blue-100 text-blue-600 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {draftItems.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 py-3 text-sm font-medium flex items-center justify-center transition-colors ${activeTab === 'saved' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
          >
            <Bookmark className="w-4 h-4 mr-2" />
            保存计划
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
          {activeTab === 'edit' && (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <label className="block text-sm font-semibold text-gray-700 mb-2">计划名称</label>
                <input
                  type="text"
                  value={planName}
                  onChange={e => setPlanName(e.target.value)}
                  placeholder="例如：十一黄金周江南游"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold text-gray-800">行程清单 ({draftItems.length})</h3>
                  {draftItems.length > 0 && (
                    <button onClick={onClearDraft} className="text-xs text-red-500 hover:text-red-700">清空</button>
                  )}
                </div>

                {draftItems.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 border border-dashed border-gray-200 rounded-lg">
                    <Train className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">尚未添加任何行程项<br/>请在搜索结果中点击"加入计划"</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {draftItems.map((item, index) => (
                      <div key={index} className="bg-gray-50 border border-gray-200 p-3 rounded-lg relative group">
                        <button 
                          onClick={() => onRemoveDraftItem(index)}
                          className="absolute right-2 top-2 p-1 text-gray-400 hover:text-red-500 hover:bg-white rounded transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        
                        {item.type === 'ai_plan' || item.type === 'document' ? (
                          <>
                            <div className="font-medium text-purple-800 mb-1 flex items-center">
                              <FileText className="w-3 h-3 mr-1" />
                              {item.name}
                              <span className="ml-2 text-xs text-gray-500 font-normal bg-purple-100/50 px-1.5 py-0.5 rounded">{item.date}</span>
                            </div>
                            <div className="text-sm text-gray-600 line-clamp-2">
                              {item.type === 'document' ? '查看详细AI方案' : item.data?.departure + ' 出发连线游'}
                            </div>
                          </>
                        ) : item.type === 'city' || item.type === 'attraction' ? (
                          <>
                             <div className="font-medium text-green-800 mb-1 flex items-center">
                              <MapPin className="w-3 h-3 mr-1" />
                              {item.name}
                              <span className="ml-2 text-[10px] text-gray-500 font-normal bg-green-100/50 px-1.5 py-0.5 rounded border border-green-200">{item.type === 'city' ? '城市' : '景点'}</span>
                              <span className="ml-2 text-xs text-gray-500 font-normal bg-gray-200/50 px-1.5 py-0.5 rounded">{item.date}</span>
                            </div>
                            {item.lat && item.lng && (
                              <div className="text-xs text-gray-400 font-mono">
                                坐标: {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div className="font-medium text-blue-800 mb-1 flex items-center">
                              <Train className="w-3 h-3 mr-1" />
                              {item.name}
                              <span className="ml-2 text-xs text-gray-500 font-normal bg-blue-100/50 px-1.5 py-0.5 rounded">{item.date}</span>
                            </div>
                            <div className="text-sm text-gray-600 flex justify-between">
                              <span>{item.data?.fromStation} <span className="text-gray-400 text-xs">{item.type === 'route' ? item.data?.departureTime : (item.data?.type === 'departure' ? item.data?.departureTime : '--:--')}</span></span>
                              <span className="text-gray-400">→</span>
                              <span>{item.data?.toStation} <span className="text-gray-400 text-xs">{item.type === 'route' ? item.data?.arrivalTime : (item.data?.type === 'arrival' ? item.data?.arrivalTime : '--:--')}</span></span>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-4">
              {savedPlans.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Bookmark className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>没有保存的计划</p>
                </div>
              ) : viewPlan ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="p-4 bg-gray-50 flex items-center border-b border-gray-200">
                    <button onClick={() => setViewPlan(null)} className="mr-3 text-blue-600 text-sm hover:underline">
                      &larr; 返回
                    </button>
                    <h3 className="font-bold flex-1 truncate text-gray-800">{viewPlan.name}</h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {viewPlan.items.map((item, index) => (
                      <div key={index} className="border border-gray-100 p-3 rounded-lg">
                        {item.type === 'ai_plan' || item.type === 'document' ? (
                          <div className="flex flex-col space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="font-semibold text-purple-800 flex items-center">
                                <FileText className="w-4 h-4 mr-1" />
                                {item.name}
                                <span className="ml-2 text-[10px] text-gray-500 font-normal bg-purple-100 px-1.5 py-0.5 rounded">{item.date}</span>
                              </div>
                            </div>
                            <div className="text-sm text-gray-600 markdown-body prose prose-sm max-w-none">
                              <Markdown>{item.data?.markdownDesc}</Markdown>
                            </div>
                          </div>
                        ) : item.type === 'city' || item.type === 'attraction' ? (
                          <div className="flex items-center justify-between">
                            <div>
                               <div className="font-medium text-green-800 mb-1 flex items-center">
                                <MapPin className="w-4 h-4 mr-1" />
                                {item.name}
                                <span className="ml-2 text-[10px] text-gray-500 font-normal bg-green-100/50 px-1.5 py-0.5 rounded border border-green-200">{item.type === 'city' ? '城市' : '景点'}</span>
                                <span className="ml-2 text-[10px] text-gray-500 font-normal bg-gray-100 px-1.5 py-0.5 rounded">{item.date}</span>
                              </div>
                            </div>
                            {item.lat && item.lng && (
                              <div className="text-right text-xs bg-gray-50 px-2 py-1 rounded border border-gray-100 font-mono text-gray-400">
                                {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-semibold text-blue-800 mb-1 flex items-center">
                                <Train className="w-4 h-4 mr-1" />
                                {item.name}
                                <span className="ml-2 text-[10px] text-gray-500 font-normal bg-gray-100 px-1.5 py-0.5 rounded">{item.date}</span>
                              </div>
                              <div className="text-xs text-gray-500">
                                {item.data?.fromStation} 到 {item.data?.toStation}
                              </div>
                            </div>
                            <div className="text-right text-xs bg-gray-50 px-2 py-1 rounded border border-gray-100">
                               {item.type === 'route' ? `${item.data?.departureTime}发` : (item.data?.type === 'departure' ? `${item.data?.departureTime}发` : `${item.data?.arrivalTime}到`)}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="p-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-400 text-center">
                    创建于 {new Date(viewPlan.createdAt).toLocaleString()}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedPlans.map(plan => (
                    <div 
                      key={plan.id} 
                      className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 hover:shadow-md cursor-pointer transition-shadow"
                      onClick={() => setViewPlan(plan)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-gray-800">{plan.name}</h3>
                        <button onClick={(e) => deleteSavedPlan(plan.id, e)} className="text-gray-400 hover:text-red-500 transition-colors p-1" title="删除计划">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-sm text-gray-500 flex items-center">
                        <Train className="w-4 h-4 mr-1 text-gray-400" />
                        包含 {plan.items.length} 个车次
                      </div>
                      <div className="text-xs text-gray-400 mt-3 pt-2 border-t border-gray-50">
                        {new Date(plan.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {activeTab === 'edit' && (
          <div className="p-4 bg-white border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
            <button
              onClick={savePlan}
              disabled={draftItems.length === 0 || !planName.trim()}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold rounded-xl transition-colors flex justify-center items-center"
            >
              <Save className="w-5 h-5 mr-2" />
              保存当前计划
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
