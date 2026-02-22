
import React, { useState } from 'react';
import {
  Settings, ListTree, Tags, BoxSelect, Smartphone, Megaphone,
  Clock, ClipboardList, CreditCard, Layers, FileText, Package,
  Search, Save, Plus, Trash2, Edit3, X, Check, Info,
  ShieldCheck, RotateCcw, Lock, History, ChevronLeft,
  LayoutGrid, Building2, Shield, ShoppingCart, Users, Truck, Bell, Star,
  GripVertical, ArrowUp, ArrowDown, ChevronRight, Power, PowerOff, AlertTriangle, Target
} from 'lucide-react';

interface DefinitionItem {
  id: string;
  label: string;
  items: Array<{ name: string, active: boolean }>;
  icon: any;
  description: string;
  color: string;
}

interface Props {
  definitions: DefinitionItem[];
  setDefinitions: (newDefs: DefinitionItem[]) => void;
}

const SettingsDashboard: React.FC<Props> = ({ definitions: initialDefinitions, setDefinitions }) => {
  const [localDefs, setLocalDefs] = useState(initialDefinitions);
  const [activeCategory, setActiveCategory] = useState<string>(initialDefinitions[0]?.id || 'cust_tags');
  const [newItemText, setNewItemText] = useState('');
  const [editingItemIndex, setEditingItemIndex] = useState<{ catId: string, index: number } | null>(null);
  const [editingText, setEditingText] = useState('');
  const [showSaveToast, setShowSaveToast] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // New Category State
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
  const [newCatData, setNewCatData] = useState({ label: '', description: '' });

  const activeDef = localDefs.find(d => d.id === activeCategory) || localDefs[0];

  const handleAddItem = () => {
    if (!newItemText.trim()) return;
    const newDefs = localDefs.map(cat =>
      cat.id === activeCategory ? { ...cat, items: [...cat.items, { name: newItemText.trim(), active: true }] } : cat
    );
    setLocalDefs(newDefs);
    setNewItemText('');
  };

  const handleCreateCategory = () => {
    if (!newCatData.label.trim()) return;
    const newId = `custom_${Date.now()}`;
    const newCategory: DefinitionItem = {
      id: newId,
      label: newCatData.label,
      description: newCatData.description || 'تخصيص جديد مضاف من قبل المسؤول.',
      icon: ListTree,
      color: 'text-slate-500',
      items: []
    };
    setLocalDefs([...localDefs, newCategory]);
    setActiveCategory(newId);
    setNewCatData({ label: '', description: '' });
    setShowNewCategoryModal(false);
  };

  const handleDeleteCategory = (id: string) => {
    if (!window.confirm(`⚠️ تحذير: هل أنت متأكد من حذف قائمة "${activeDef.label}" نهائياً؟ سيؤدي ذلك لحذف كافة العناصر بداخلها.`)) return;

    const newDefs = localDefs.filter(cat => cat.id !== id);
    setLocalDefs(newDefs);
    if (newDefs.length > 0) {
      setActiveCategory(newDefs[0].id);
    }
  };

  const handleToggleStatus = (index: number) => {
    const newDefs = localDefs.map(cat => {
      if (cat.id === activeCategory) {
        const newItems = [...cat.items];
        newItems[index] = { ...newItems[index], active: !newItems[index].active };
        return { ...cat, items: newItems };
      }
      return cat;
    });
    setLocalDefs(newDefs);
  };

  const handlePermanentDelete = (index: number) => {
    if (!window.confirm('حذف نهائي؟')) return;
    const newDefs = localDefs.map(cat => {
      if (cat.id === activeCategory) {
        const newItems = [...cat.items];
        newItems.splice(index, 1);
        return { ...cat, items: newItems };
      }
      return cat;
    });
    setLocalDefs(newDefs);
  };

  const handleSaveEdit = () => {
    if (!editingItemIndex || !editingText.trim()) return;
    const newDefs = localDefs.map(cat => {
      if (cat.id === editingItemIndex.catId) {
        const newItems = [...cat.items];
        newItems[editingItemIndex.index] = { ...newItems[editingItemIndex.index], name: editingText.trim() };
        return { ...cat, items: newItems };
      }
      return cat;
    });
    setLocalDefs(newDefs);
    setEditingItemIndex(null);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await setDefinitions(localDefs);
      setShowSaveToast(true);
      setTimeout(() => setShowSaveToast(false), 3000);
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex h-full bg-white rounded-[3rem] shadow-2xl border border-gray-100 overflow-hidden relative text-right" dir="rtl">
      <div className="w-[280px] bg-[#FCFAF8] border-l border-gray-100 flex flex-col shrink-0 p-8">
        <div className="flex items-center gap-4 mb-10 px-2">
          <div className="w-12 h-12 bg-[#013F32] rounded-2xl flex items-center justify-center text-[#DD6A29] shadow-lg">
            <Settings size={24} />
          </div>
          <div>
            <h2 className="font-black text-[#013F32] text-xl">الإعدادات</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">تخصيص النظام</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1 pl-4">
          <p className="text-[10px] font-black text-[#013F32]/40 mb-3 px-4 uppercase tracking-widest">اختيار القائمة</p>
          {localDefs.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all ${activeCategory === cat.id ? 'bg-[#013F32] text-white shadow-xl translate-x-1 border-r-4 border-r-[#DD6A29]' : 'text-slate-400 hover:bg-white'}`}
            >
              <cat.icon size={18} className={activeCategory === cat.id ? 'text-white' : cat.color} />
              <span className="font-bold text-sm truncate">{cat.label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-6 space-y-3">
          <button
            onClick={() => setShowNewCategoryModal(true)}
            className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl border-2 border-dashed border-[#DD6A29]/30 text-[#DD6A29] font-black text-xs hover:bg-[#FFF3EA] transition-all"
          >
            <Plus size={16} />
            إنشاء قائمة نظام جديدة
          </button>

          <div className="p-6 bg-[#013F32]/5 rounded-3xl border border-[#013F32]/10">
            <p className="text-[10px] font-black text-[#013F32]/40 mb-2 uppercase tracking-widest">المزامنة مع السحابة</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[11px] font-bold text-[#013F32]">قاعدة البيانات متصلة</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden bg-white">
        <div className="h-24 border-b border-gray-100 px-10 flex items-center justify-between bg-white shrink-0">
          <div className="space-y-1">
            <h3 className="font-black text-xl text-[#013F32]">تخصيص القوائم المنسدلة</h3>
            <p className="text-xs font-bold text-slate-400">إدارة القواعد الأساسية وأكواد النظام من مكان واحد.</p>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleSaveAll}
              disabled={isSaving}
              className={`bg-[#013F32] text-white px-8 py-3.5 rounded-2xl font-black text-sm flex items-center gap-3 transition-all ${isSaving ? 'opacity-50 cursor-wait' : 'hover:shadow-2xl hover:scale-105 active:scale-95'}`}
            >
              {isSaving ? <RotateCcw className="animate-spin" size={18} /> : <Save size={18} className="text-[#DD6A29]" />}
              {isSaving ? 'جاري الحفظ...' : 'حفظ كافة التعديلات'}
            </button>
          </div>
        </div>

        <div className="flex-1 p-10 overflow-y-auto bg-white custom-scrollbar">
          <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-left-4">
            <div className="flex items-center justify-between pb-6 border-b">
              <div className="flex items-center gap-6">
                <div className={`w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center ${activeDef?.color || 'text-slate-500'}`}>
                  {activeDef?.icon ? <activeDef.icon size={32} /> : <ListTree size={32} />}
                </div>
                <div>
                  <h4 className="text-2xl font-black text-[#013F32]">{activeDef?.label || 'قائمة غير محددة'}</h4>
                  <p className="text-sm font-bold text-slate-400">{activeDef?.description || 'يرجى اختيار قائمة من الجانب الأيمن.'}</p>
                </div>
              </div>
              {activeDef && (
                <button
                  onClick={() => handleDeleteCategory(activeDef.id)}
                  className="p-3 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-500 hover:text-white transition-all shadow-sm"
                  title="حذف القائمة بالكامل"
                >
                  <Trash2 size={24} />
                </button>
              )}
            </div>

            {activeDef && (
              <>
                <div className="space-y-3">
                  {activeDef.items.map((item, index) => (
                    <div key={index} className={`flex items-center justify-between p-4 bg-white rounded-2xl border-2 transition-all ${!item.active ? 'opacity-50 grayscale' : 'border-slate-50 hover:border-[#DD6A29]/20 shadow-sm'}`}>
                      {editingItemIndex?.index === index ? (
                        <div className="flex-1 flex gap-2"><input autoFocus className="flex-1 bg-slate-50 border-2 border-[#DD6A29] rounded-xl px-4 py-1.5 text-sm font-bold outline-none" value={editingText} onChange={e => setEditingText(e.target.value)} /><button onClick={handleSaveEdit} className="p-2 bg-emerald-500 text-white rounded-xl"><Check size={18} /></button></div>
                      ) : (
                        <div className="flex-1 flex items-center justify-between">
                          <span className="text-sm font-black text-[#013F32]">{item.name}</span>
                          <div className="flex gap-2">
                            <button onClick={() => handleToggleStatus(index)} className={`p-2 rounded-xl text-[10px] font-black ${item.active ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>{item.active ? 'تعطيل' : 'تفعيل'}</button>
                            <button onClick={() => { setEditingItemIndex({ catId: activeCategory, index }); setEditingText(item.name); }} className="p-2 bg-orange-50 text-orange-600 rounded-xl"><Edit3 size={14} /></button>
                            <button onClick={() => handlePermanentDelete(index)} className="p-2 bg-slate-50 text-slate-400 rounded-xl hover:text-rose-500"><Trash2 size={14} /></button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {activeDef.items.length === 0 && (
                    <div className="p-10 text-center border-2 border-dashed border-slate-100 rounded-[2.5rem]">
                      <Info className="mx-auto text-slate-200 mb-4" size={48} />
                      <p className="text-slate-400 font-bold">لا توجد عناصر في هذه القائمة حالياً. يرجى البدء بإضافة عناصر جديدة.</p>
                    </div>
                  )}
                </div>

                <div className="p-6 bg-slate-50 rounded-[2rem] flex gap-4">
                  <input className="flex-1 bg-white border-none rounded-2xl px-6 py-4 text-sm font-bold outline-none shadow-inner" placeholder={`إضافة بند جديد إلى ${activeDef.label}...`} value={newItemText} onChange={e => setNewItemText(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddItem()} />
                  <button onClick={handleAddItem} className="bg-[#DD6A29] text-white px-8 py-4 rounded-2xl font-black text-sm flex items-center gap-2 shadow-lg hover:scale-105 active:scale-95 transition-all"><Plus size={18} /> إضافة</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* New Category Modal */}
      {showNewCategoryModal && (
        <div className="fixed inset-0 bg-[#013F32]/60 backdrop-blur-sm z-[200] flex items-center justify-center p-6">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
            <div className="bg-[#013F32] p-8 text-white flex justify-between items-center">
              <div className="flex items-center gap-4">
                <ListTree className="text-[#DD6A29]" size={28} />
                <h3 className="text-xl font-black">تعريف قائمة نظام جديدة</h3>
              </div>
              <button onClick={() => setShowNewCategoryModal(false)} className="hover:rotate-90 transition-transform"><X size={24} /></button>
            </div>
            <div className="p-8 space-y-6">
              <div>
                <label className="text-xs font-black text-[#013F32]/60 uppercase block mb-2">اسم القائمة (مثال: أنواع العبوات)</label>
                <input
                  autoFocus
                  className="w-full bg-[#FCFAF8] border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-6 py-4 text-sm font-bold outline-none transition-all"
                  placeholder="أدخل الاسم هنا..."
                  value={newCatData.label}
                  onChange={e => setNewCatData({ ...newCatData, label: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-black text-[#013F32]/60 uppercase block mb-2">وصف مختصر</label>
                <textarea
                  rows={3}
                  className="w-full bg-[#FCFAF8] border-2 border-slate-100 focus:border-[#DD6A29] rounded-2xl px-6 py-4 text-sm font-bold outline-none transition-all resize-none"
                  placeholder="ما هو الغرض من هذه القائمة؟"
                  value={newCatData.description}
                  onChange={e => setNewCatData({ ...newCatData, description: e.target.value })}
                />
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  onClick={handleCreateCategory}
                  className="flex-1 bg-[#013F32] text-white py-4 rounded-2xl font-black text-sm shadow-xl hover:scale-105 transition-all"
                >إتمام الإنشاء</button>
                <button
                  onClick={() => setShowNewCategoryModal(false)}
                  className="flex-1 bg-slate-50 text-slate-400 py-4 rounded-2xl font-black text-sm hover:bg-slate-100 transition-all"
                >إلغاء</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSaveToast && (
        <div className="fixed bottom-10 left-10 bg-[#013F32] text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-left">
          <Check size={24} className="text-[#DD6A29]" />
          <span className="font-black">تم حفظ وتحديث كافة القوائم بنجاح ✓</span>
        </div>
      )}
    </div>
  );
};

export default SettingsDashboard;
