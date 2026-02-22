
import React, { useState } from 'react';
import {
  Users, UserPlus, Shield, Phone, Calendar, MoreVertical,
  CheckCircle2, Clock, Search, X, Check, ShieldCheck,
  Key, UserCircle, AlertCircle, Ban, History, Lock, ShieldAlert,
  ChevronLeft, ChevronRight, UserCog, UserMinus, ToggleLeft, ToggleRight,
  Trash2, Edit3, LayoutDashboard, Settings2, MessageCircle, BellRing,
  ShoppingCart, Package, History as HistoryIcon, BarChart4, Box, UserSquare2,
  FileText, CheckSquare, AlertOctagon
} from 'lucide-react';
import { MOCK_EMPLOYEES } from '../constants';
import { Employee } from '../types';
import { supabase } from '../supabaseClient';
import { useEffect } from 'react';

interface Props {
  currentUser: any;
  onRefresh?: () => void;
}

const ROLES_LIST = [
  'مسئول استقبال',
  'مسئول تحضير',
  'طيار',
  'ادارة',
  'مدير عام'
];

const DASHBOARD_PERMISSIONS = [
  { id: 'view_receiving', label: 'إنشاء طلب', icon: ShoppingCart },
  { id: 'view_preparation', label: 'تجهيز الطلبات', icon: Package },
  { id: 'view_history', label: 'سجل الطلبات', icon: HistoryIcon },
  { id: 'view_analytics', label: 'تحليل البيانات', icon: BarChart4 },
  { id: 'view_products', label: 'قائمة الأصناف', icon: Box },
  { id: 'view_customers', label: 'قائمة العملاء', icon: UserSquare2 },
  { id: 'view_staff', label: 'إدارة الفريق', icon: Users },
  { id: 'view_settings', label: 'إعدادات النظام', icon: Settings2 },
  { id: 'view_chat', label: 'الدردشة', icon: MessageCircle },
  { id: 'view_notifications', label: 'الإشعارات', icon: BellRing },
];

const ACTION_PERMISSIONS = [
  { id: 'product_edit', label: 'تعديل صنف', group: 'الأصناف' },
  { id: 'product_delete', label: 'حذف صنف', group: 'الأصناف' },
  { id: 'product_report', label: 'تقرير أداء صنف', group: 'الأصناف' },
  { id: 'customer_edit', label: 'تعديل عميل', group: 'العملاء' },
  { id: 'customer_report', label: 'تقرير أداء عميل', group: 'العملاء' },
  { id: 'order_edit_completed', label: 'تعديل طلب مكتمل', group: 'الطلبات' },
];

const StaffDashboard: React.FC<Props> = ({ currentUser, onRefresh }) => {
  const [employees, setEmployees] = useState<Employee[]>(MOCK_EMPLOYEES);
  const [showAddModal, setShowAddModal] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Employee>>({
    name: '',
    phone: '',
    status: 'Active',
    roles: [],
    permissions: { granted: [], denied: [] },
    auth: { username: '', password: '' },
    dates: { joined: new Date().toISOString().split('T')[0] }
  });

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      status: 'Active',
      roles: [],
      permissions: { granted: [], denied: [] },
      auth: { username: '', password: '' },
      dates: { joined: new Date().toISOString().split('T')[0] }
    });
    setCurrentStep(1);
    setEditingId(null);
  };

  const handleToggleRole = (role: string) => {
    const roles = formData.roles || [];
    if (roles.includes(role)) {
      setFormData({ ...formData, roles: roles.filter(r => r !== role) });
    } else {
      setFormData({ ...formData, roles: [...roles, role] });
    }
  };

  const handleTogglePermission = (permId: string, type: 'granted' | 'denied') => {
    const permissions = formData.permissions || { granted: [], denied: [] };
    const list = permissions[type] || [];

    if (list.includes(permId)) {
      setFormData({
        ...formData,
        permissions: {
          ...permissions,
          [type]: list.filter(p => p !== permId)
        }
      });
    } else {
      const otherType = type === 'granted' ? 'denied' : 'granted';
      setFormData({
        ...formData,
        permissions: {
          ...permissions,
          [otherType]: (permissions[otherType] || []).filter(p => p !== permId),
          [type]: [...list, permId]
        }
      });
    }
  };

  const fetchEmployees = async () => {
    const { data, error } = await supabase.from('staff').select('*');
    if (error) {
      console.error('Error fetching employees:', error);
      return;
    }

    // Map database fields to Employee type
    const mapped: Employee[] = data.map((d: any) => ({
      id: d.id,
      name: d.name,
      phone: d.phone || '',
      status: (d.status as any) || 'Active',
      roles: d.roles ? d.roles.split(',') : [d.role],
      permissions: d.permissions || { granted: [], denied: [] },
      auth: { username: d.username || d.name, password: d.password },
      dates: { joined: d.joined_at || (d.created_at ? d.created_at.split('T')[0] : '') }
    }));
    setEmployees(mapped);
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleSave = async () => {
    const payload = {
      name: formData.name,
      phone: formData.phone,
      status: formData.status,
      roles: formData.roles?.join(','),
      permissions: formData.permissions,
      username: formData.auth?.username,
      password: formData.auth?.password,
      joined_at: formData.dates?.joined
    };

    if (editingId) {
      const { error } = await supabase.from('staff').update(payload).eq('id', editingId);
      if (error) alert('Error updating: ' + error.message);
    } else {
      const { error } = await supabase.from('staff').insert([payload]);
      if (error) alert('Error inserting: ' + error.message);
    }

    fetchEmployees();
    onRefresh?.();
    setShowAddModal(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الموظف نهائياً؟')) {
      const { error } = await supabase.from('staff').delete().eq('id', id);
      if (error) alert('Error deleting: ' + error.message);
      fetchEmployees();
      onRefresh?.();
    }
  };

  const handleResetPassword = async (empId: string) => {
    const newPass = window.prompt('أدخل كلمة المرور الجديدة:');
    if (newPass) {
      const { error } = await supabase.from('staff').update({ password: newPass }).eq('id', empId);
      if (error) alert('فشل تحديث كلمة المرور: ' + error.message);
      else {
        alert('تم تحديث كلمة المرور بنجاح');
        fetchEmployees();
        onRefresh?.();
      }
    }
  };

  const handleEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setFormData({ ...emp });
    setCurrentStep(1);
    setShowAddModal(true);
  };

  const filteredEmployees = employees.filter(e =>
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.phone.includes(searchTerm) ||
    e.auth.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-12 pb-20">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-black text-[#013F32]">إدارة الفريق</h1>
          <p className="text-gray-500 font-bold text-lg">التحكم في الموظفين، الصلاحيات، وحسابات الدخول.</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAddModal(true); }}
          className="flex items-center gap-3 bg-[#DD6A29] text-white px-8 py-4 rounded-[1.5rem] font-black shadow-xl hover:scale-105 transition-all active:scale-95"
        >
          <UserPlus size={20} /> إضافة موظف جديد
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard title="إجمالي الفريق" value={employees.length.toString()} icon={Users} color="blue" />
        <StatCard title="نشط الآن" value={employees.filter(e => e.status === 'Active').length.toString()} icon={CheckCircle2} color="green" />
        <StatCard title="موقوف عن العمل" value={employees.filter(e => e.status === 'Suspended').length.toString()} icon={Ban} color="orange" />
        <StatCard title="مدراء عامين" value={employees.filter(e => e.roles.includes('مدير عام')).length.toString()} icon={ShieldCheck} color="slate" />
      </div>

      {/* Employees Table */}
      <div className="bg-white rounded-[3rem] shadow-xl border border-gray-100 overflow-hidden">
        <div className="p-8 border-b border-gray-50 flex items-center justify-between">
          <h3 className="font-black text-xl text-[#013F32]">قائمة الموظفين الحالية</h3>
          <div className="relative w-72">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              className="input-field w-full pr-12 py-3 text-sm font-bold bg-slate-50 border-none rounded-2xl"
              placeholder="بحث بالاسم، الهاتف، أو المستخدم..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="text-[11px] font-black text-gray-400 uppercase tracking-widest bg-gray-50/30">
                <th className="p-6 text-center">ID</th>
                <th className="p-6">الموظف</th>
                <th className="p-6">الأدوار الوظيفية</th>
                <th className="p-6 text-center">الحالة</th>
                <th className="p-6">رقم التواصل</th>
                <th className="p-6">تاريخ الانضمام</th>
                <th className="p-6">تاريخ الانفصال</th>
                <th className="p-6 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredEmployees.map((emp, idx) => (
                <tr key={emp.id} className="hover:bg-gray-50/50 transition-all group">
                  <td className="p-6 text-center font-black text-slate-300">
                    {idx + 1}
                  </td>
                  <td className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#013F32]/5 flex items-center justify-center text-[#013F32] font-black text-lg border border-slate-100 shrink-0">
                        {emp.name.substring(0, 1)}
                      </div>
                      <div className="flex flex-col overflow-hidden">
                        <span className="font-black text-[#013F32] text-md leading-tight truncate">{emp.name}</span>
                        <span className="text-[10px] text-[#DD6A29] font-bold mt-0.5">@{emp.auth.username}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-6">
                    <div className="flex flex-wrap gap-1">
                      {emp.roles.map(role => (
                        <span key={role} className="px-2.5 py-1 rounded-lg text-[9px] font-black bg-blue-50 text-blue-700 border border-blue-100 whitespace-nowrap">
                          {role}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-6 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-100">
                      <div className={`w-2 h-2 rounded-full ${emp.status === 'Active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-rose-500'}`}></div>
                      <span className={`text-[10px] font-black ${emp.status === 'Active' ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {emp.status === 'Active' ? 'نشط' : 'موقوف'}
                      </span>
                    </div>
                  </td>
                  <td className="p-6">
                    <div className="flex items-center gap-2 text-slate-500 font-bold text-xs bg-white px-3 py-1.5 rounded-xl border border-slate-100 w-fit" dir="ltr">
                      <Phone size={12} className="text-[#DD6A29]" /> {emp.phone}
                    </div>
                  </td>
                  <td className="p-6">
                    <span className="text-slate-600 font-black text-xs">{emp.dates.joined}</span>
                  </td>
                  <td className="p-6">
                    {emp.dates.separated ? (
                      <span className="text-rose-400 text-xs font-black bg-rose-50 px-2 py-1 rounded-lg border border-rose-100">{emp.dates.separated}</span>
                    ) : (
                      <span className="text-slate-200 text-xs font-bold italic">لا يوجد</span>
                    )}
                  </td>
                  <td className="p-6 text-center">
                    <div className="flex gap-2 justify-center relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === emp.id ? null : emp.id);
                        }}
                        className={`p-2.5 rounded-xl transition-all shadow-sm group/btn ${openMenuId === emp.id ? 'bg-[#013F32] text-white' : 'bg-slate-50 text-slate-400 hover:bg-[#013F32] hover:text-white border border-slate-100'}`}
                      >
                        <MoreVertical size={18} className="group-hover/btn:scale-110 transition-transform" />
                      </button>

                      {openMenuId === emp.id && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)}></div>
                          <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-gray-100 z-20 overflow-hidden animate-in slide-in-from-top-2 duration-200">
                            <div className="p-1.5">
                              <button
                                onClick={() => { handleEdit(emp); setOpenMenuId(null); }}
                                className="w-full text-right px-4 py-3 hover:bg-slate-50 text-slate-600 font-black text-[11px] flex items-center justify-between group rounded-xl transition-all"
                              >
                                <span>تعديل البيانات</span>
                                <Edit3 size={14} className="text-[#DD6A29]" />
                              </button>
                              <button
                                onClick={() => {
                                  setEmployees(employees.map(e => e.id === emp.id ? { ...e, status: e.status === 'Active' ? 'Suspended' : 'Active' } : e));
                                  setOpenMenuId(null);
                                }}
                                className="w-full text-right px-4 py-3 hover:bg-slate-50 text-slate-600 font-black text-[11px] flex items-center justify-between group rounded-xl transition-all"
                              >
                                <span>{emp.status === 'Active' ? 'إيقاف الحساب' : 'تنشيط الحساب'}</span>
                                <Ban size={14} className={emp.status === 'Active' ? 'text-rose-400' : 'text-emerald-400'} />
                              </button>
                              <div className="h-px bg-slate-50 my-1 mx-2"></div>
                              <button
                                onClick={() => { handleDelete(emp.id); setOpenMenuId(null); }}
                                className="w-full text-right px-4 py-3 hover:bg-rose-50 text-rose-600 font-black text-[11px] flex items-center justify-between group rounded-xl transition-all"
                              >
                                <span>حذف الموظف</span>
                                <Trash2 size={14} />
                              </button>

                              {/* New Reset Password Button for Admins */}
                              {(currentUser?.name === 'طاهر' || currentUser?.role === 'مدير عام') && (
                                <button
                                  onClick={() => { handleResetPassword(emp.id); setOpenMenuId(null); }}
                                  className="w-full text-right px-4 py-3 hover:bg-emerald-50 text-emerald-600 font-black text-[11px] flex items-center justify-between group rounded-xl transition-all"
                                >
                                  <span>تغيير كلمة المرور</span>
                                  <Key size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Wizard Modal for Adding/Editing Employee */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#013F32]/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-4xl rounded-[3.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

            {/* Modal Header & Progress */}
            <div className="bg-[#013F32] p-10 text-white relative shrink-0">
              <div className="absolute top-0 right-0 w-80 h-80 bg-[#DD6A29] rounded-full blur-[140px] opacity-20 -translate-y-1/2 translate-x-1/2"></div>

              <div className="flex justify-between items-center relative z-10 mb-10">
                <div className="flex items-center gap-6">
                  <div className="p-4 bg-white/10 rounded-[1.5rem] backdrop-blur-md shadow-inner">
                    {editingId ? <Edit3 size={32} className="text-[#DD6A29]" /> : <UserPlus size={32} className="text-[#DD6A29]" />}
                  </div>
                  <div>
                    <h2 className="text-3xl font-black tracking-tight">{editingId ? 'تعديل بيانات موظف' : 'إضافة موظف جديد'}</h2>
                    <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.3em] mt-1">نظام إدارة الكوادر البشرية</p>
                  </div>
                </div>
                <button onClick={() => setShowAddModal(false)} className="p-3 bg-white/5 hover:bg-rose-500 text-white rounded-full transition-all shrink-0 shadow-lg"><X size={24} /></button>
              </div>

              {/* Step Progress Bar */}
              <div className="flex items-center gap-4 relative z-10">
                {[
                  { s: 1, l: 'البيانات الأساسية' },
                  { s: 2, l: 'الأدوار الوظيفية' },
                  { s: 3, l: 'الصلاحيات التفصيلية' },
                  { s: 4, l: 'الربط بالنظام' }
                ].map((step, idx) => (
                  <React.Fragment key={step.s}>
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black transition-all ${currentStep === step.s ? 'bg-[#DD6A29] text-white shadow-lg scale-110' : currentStep > step.s ? 'bg-emerald-50 text-white' : 'bg-white/10 text-white/30'}`}>
                        {currentStep > step.s ? <Check size={20} /> : step.s}
                      </div>
                      <span className={`text-[11px] font-black uppercase whitespace-nowrap hidden md:block ${currentStep === step.s ? 'text-white' : 'text-white/30'}`}>{step.l}</span>
                    </div>
                    {idx < 3 && <div className={`flex-1 h-1 rounded-full mx-2 ${currentStep > step.s + 1 ? 'bg-emerald-500' : 'bg-white/10'}`}></div>}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Step Content */}
            <div className="flex-1 overflow-y-auto p-12 bg-[#FFF3EA]/30 space-y-12 custom-scrollbar">

              {/* Step 1: Basic Info */}
              {currentStep === 1 && (
                <div className="space-y-8 animate-in slide-in-from-left-4 duration-500">
                  <StepTitle title="البيانات التعريفية للموظف" sub="المعلومات الأساسية للتواصل والحالة التشغيلية." />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <FormField label="الاسم الكامل" required>
                      <div className="relative">
                        <UserCircle className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                        <input
                          className="input-field w-full pr-12 py-4 bg-white border-2 focus:border-[#DD6A29] rounded-2xl shadow-sm text-sm font-bold"
                          placeholder="أدخل اسم الموظف الرباعي..."
                          value={formData.name}
                          onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                    </FormField>
                    <FormField label="رقم الموبايل" required>
                      <div className="relative">
                        <Phone className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                        <input
                          className="input-field w-full pr-12 py-4 bg-white border-2 focus:border-[#DD6A29] rounded-2xl shadow-sm font-mono text-sm font-bold"
                          placeholder="01xxxxxxxxx"
                          value={formData.phone}
                          onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        />
                      </div>
                    </FormField>
                  </div>
                  <FormField label="الحالة التشغيلية">
                    <div className="flex gap-4">
                      <StatusOption
                        active={formData.status === 'Active'}
                        onClick={() => setFormData({ ...formData, status: 'Active' })}
                        label="نشط وصالح للعمل"
                        sub="الموظف يمكنه الدخول للنظام واستقبال المهام"
                        icon={CheckCircle2}
                        color="emerald"
                      />
                      <StatusOption
                        active={formData.status === 'Suspended'}
                        onClick={() => setFormData({ ...formData, status: 'Suspended' })}
                        label="موقوف مؤقتاً"
                        sub="يتم منع الموظف من الدخول للنظام فوراً"
                        icon={Ban}
                        color="rose"
                      />
                    </div>
                  </FormField>
                </div>
              )}

              {/* Step 2: Roles */}
              {currentStep === 2 && (
                <div className="space-y-8 animate-in slide-in-from-left-4 duration-500">
                  <StepTitle title="تحديد الأدوار الوظيفية" sub="يمكنك اختيار دور واحد أو أكثر للموظف حسب طبيعة عمله." />
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {ROLES_LIST.map(role => (
                      <button
                        key={role}
                        onClick={() => handleToggleRole(role)}
                        className={`p-6 rounded-[2rem] border-2 transition-all flex items-center justify-between group ${formData.roles?.includes(role) ? 'bg-[#013F32] border-[#013F32] text-white shadow-xl' : 'bg-white border-slate-100 hover:border-[#DD6A29]/30 text-[#013F32]'}`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-xl ${formData.roles?.includes(role) ? 'bg-white/10' : 'bg-slate-50'}`}><Shield size={20} className={formData.roles?.includes(role) ? 'text-[#DD6A29]' : 'text-slate-400'} /></div>
                          <span className="font-black text-sm">{role}</span>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${formData.roles?.includes(role) ? 'bg-[#DD6A29] border-[#DD6A29] text-white' : 'border-slate-200'}`}>
                          {formData.roles?.includes(role) && <Check size={14} strokeWidth={4} />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Detailed Permissions (UPGRADED) */}
              {currentStep === 3 && (
                <div className="space-y-12 animate-in slide-in-from-left-4 duration-500 pb-10">
                  <StepTitle title="الصلاحيات التفصيلية" sub="تحكم كامل في الوصول للقوائم الرئيسية والإجراءات الحساسة." />

                  {/* Dashboard Main Access */}
                  <div className="space-y-6">
                    <h4 className="font-black text-[#013F32] flex items-center gap-3 bg-white/60 w-fit px-5 py-2.5 rounded-2xl border border-slate-100 shadow-sm"><LayoutDashboard size={20} className="text-[#DD6A29]" /> صلاحيات القوائم الرئيسية</h4>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {DASHBOARD_PERMISSIONS.map(p => (
                        <PermissionToggle
                          key={p.id}
                          perm={p}
                          granted={formData.permissions?.granted.includes(p.id) || false}
                          denied={formData.permissions?.denied.includes(p.id) || false}
                          onGrant={() => handleTogglePermission(p.id, 'granted')}
                          onDeny={() => handleTogglePermission(p.id, 'denied')}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Specific Actions */}
                  <div className="space-y-6">
                    <h4 className="font-black text-[#013F32] flex items-center gap-3 bg-white/60 w-fit px-5 py-2.5 rounded-2xl border border-slate-100 shadow-sm"><CheckSquare size={20} className="text-emerald-500" /> إجراءات متقدمة</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {ACTION_PERMISSIONS.map(p => (
                        <ActionToggle
                          key={p.id}
                          perm={p}
                          granted={formData.permissions?.granted.includes(p.id) || false}
                          denied={formData.permissions?.denied.includes(p.id) || false}
                          onGrant={() => handleTogglePermission(p.id, 'granted')}
                          onDeny={() => handleTogglePermission(p.id, 'denied')}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="bg-rose-50 p-6 rounded-3xl border-2 border-dashed border-rose-100 flex items-start gap-4">
                    <AlertOctagon size={24} className="text-rose-600 shrink-0 mt-1" />
                    <p className="text-xs font-bold text-rose-800 leading-relaxed">تنبيه: صلاحية "تعديل طلب مكتمل" تمنح الموظف القدرة على تغيير البيانات المالية بعد إغلاق الفاتورة. استخدمها للمدراء فقط.</p>
                  </div>
                </div>
              )}

              {/* Step 4: System Auth & Dates */}
              {currentStep === 4 && (
                <div className="space-y-10 animate-in slide-in-from-left-4 duration-500">
                  <StepTitle title="ربط الموظف بالنظام" sub="تحديد بيانات الدخول وتواريخ التعاقد." />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/30 space-y-6">
                      <h4 className="font-black text-[#013F32] flex items-center gap-3 border-b border-slate-50 pb-4"><Key size={20} className="text-[#DD6A29]" /> بيانات الحساب</h4>
                      <FormField label="اسم المستخدم">
                        <input
                          className="input-field w-full py-4 bg-slate-50 border-none rounded-2xl font-mono text-sm"
                          placeholder="username_123"
                          value={formData.auth?.username}
                          onChange={e => setFormData({ ...formData, auth: { ...formData.auth!, username: e.target.value } })}
                        />
                      </FormField>
                      <FormField label="كلمة المرور">
                        <div className="relative">
                          <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                          <input
                            type="password"
                            className="input-field w-full pr-12 py-4 bg-slate-50 border-none rounded-2xl font-mono text-sm"
                            placeholder="••••••••"
                            value={formData.auth?.password}
                            onChange={e => setFormData({ ...formData, auth: { ...formData.auth!, password: e.target.value } })}
                          />
                        </div>
                      </FormField>
                    </div>

                    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-200/30 space-y-6">
                      <h4 className="font-black text-[#013F32] flex items-center gap-3 border-b border-slate-50 pb-4"><History size={20} className="text-[#DD6A29]" /> التسلسل الزمني</h4>
                      <FormField label="تاريخ الانضمام">
                        <input
                          type="date"
                          className="input-field w-full py-4 bg-slate-50 border-none rounded-2xl text-sm font-black text-[#013F32] cursor-pointer"
                          value={formData.dates?.joined}
                          onChange={e => setFormData({ ...formData, dates: { ...formData.dates!, joined: e.target.value } })}
                        />
                      </FormField>
                      <FormField label="تاريخ الانفصال (اختياري)">
                        <input
                          type="date"
                          className="input-field w-full py-4 bg-slate-50 border-none rounded-2xl text-sm font-black text-rose-300 cursor-pointer"
                          value={formData.dates?.separated || ''}
                          onChange={e => setFormData({ ...formData, dates: { ...formData.dates!, separated: e.target.value } })}
                        />
                      </FormField>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer Actions */}
            <div className="p-10 bg-white border-t border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex gap-4">
                {currentStep > 1 && (
                  <button
                    onClick={() => setCurrentStep(prev => prev - 1)}
                    className="flex items-center gap-3 px-8 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all active:scale-95"
                  >
                    <ChevronRight size={20} /> الخطوة السابقة
                  </button>
                )}
                <button
                  onClick={() => setShowAddModal(false)}
                  className="px-8 py-4 bg-white border-2 border-slate-100 text-slate-400 rounded-2xl font-black text-sm hover:bg-rose-50 hover:text-rose-500 hover:border-rose-100 transition-all"
                >إلغاء</button>
              </div>

              {currentStep < 4 ? (
                <button
                  onClick={() => setCurrentStep(prev => prev + 1)}
                  className="flex items-center gap-3 px-10 py-4 bg-[#013F32] text-white rounded-2xl font-black text-sm shadow-xl hover:bg-black transition-all active:scale-95"
                >
                  الخطوة التالية <ChevronLeft size={20} className="text-[#DD6A29]" />
                </button>
              ) : (
                <button
                  onClick={handleSave}
                  className="flex items-center gap-3 px-12 py-4 bg-[#DD6A29] text-white rounded-2xl font-black text-lg shadow-xl hover:scale-105 transition-all active:scale-95"
                >
                  <Check size={24} strokeWidth={4} /> {editingId ? 'حفظ التعديلات' : 'حفظ الموظف الجديد'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #013F3210; border-radius: 20px; border: 2.5px solid transparent; background-clip: content-box; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #DD6A2930; }
      `}</style>
    </div>
  );
};

// Helper Components
const StatCard = ({ title, value, icon: Icon, color }: any) => {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-orange-50 text-orange-600',
    slate: 'bg-[#013F32]/5 text-[#013F32]',
  };
  return (
    <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm flex items-center gap-8 group hover:shadow-xl transition-all">
      <div className={`p-5 rounded-2xl ${colors[color]} group-hover:scale-110 transition-transform`}><Icon size={28} /></div>
      <div>
        <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">{title}</p>
        <p className="text-4xl font-black text-[#013F32] tracking-tighter">{value}</p>
      </div>
    </div>
  );
};

const FormField = ({ label, required, children }: any) => (
  <div className="space-y-2">
    <label className="text-xs font-black text-[#013F32] px-2 block">
      {label} {required && <span className="text-rose-500 font-black">*</span>}
    </label>
    {children}
  </div>
);

const StepTitle = ({ title, sub }: any) => (
  <div className="border-r-4 border-[#DD6A29] pr-6">
    <h3 className="text-2xl font-black text-[#013F32]">{title}</h3>
    <p className="text-sm font-bold text-slate-400 mt-1">{sub}</p>
  </div>
);

const StatusOption = ({ active, onClick, label, sub, icon: Icon, color }: any) => {
  const colors: any = {
    emerald: active ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-white border-slate-100 text-slate-400 hover:border-emerald-200',
    rose: active ? 'bg-rose-500 border-rose-500 text-white' : 'bg-white border-slate-100 text-slate-400 hover:border-rose-200'
  };
  return (
    <button
      onClick={onClick}
      className={`flex-1 p-6 rounded-[2rem] border-2 transition-all text-right flex gap-4 ${colors[color]}`}
    >
      <div className={`p-3 rounded-xl shrink-0 ${active ? 'bg-white/20' : 'bg-slate-50 text-slate-300'}`}><Icon size={24} /></div>
      <div>
        <p className="font-black text-sm">{label}</p>
        <p className={`text-[10px] mt-1 font-bold ${active ? 'text-white/60' : 'text-slate-300'}`}>{sub}</p>
      </div>
    </button>
  );
};

const PermissionToggle = ({ perm, granted, denied, onGrant, onDeny }: any) => (
  <div className="bg-white p-5 rounded-[2.2rem] border border-slate-100 shadow-sm flex flex-col items-center gap-5 transition-all hover:shadow-md hover:border-[#DD6A29]/10">
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${granted ? 'bg-[#013F32] text-white shadow-lg shadow-[#013F32]/10' : denied ? 'bg-rose-100 text-rose-600' : 'bg-slate-50 text-slate-300'}`}>
      <perm.icon size={22} />
    </div>
    <span className={`text-[11px] font-black text-center leading-tight h-8 flex items-center ${granted ? 'text-[#013F32]' : denied ? 'text-rose-600' : 'text-slate-400'}`}>
      {perm.label}
    </span>
    <div className="flex w-full bg-slate-50 p-1 rounded-xl border border-slate-100">
      <button
        onClick={onGrant}
        className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center ${granted ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-300 hover:text-emerald-500'}`}
      >
        <Check size={14} strokeWidth={3} />
      </button>
      <button
        onClick={onDeny}
        className={`flex-1 py-1.5 rounded-lg transition-all flex items-center justify-center ${denied ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-300 hover:text-rose-500'}`}
      >
        <X size={14} strokeWidth={3} />
      </button>
    </div>
  </div>
);

const ActionToggle = ({ perm, granted, denied, onGrant, onDeny }: any) => (
  <div className={`p-4 rounded-2xl border-2 flex items-center justify-between transition-all ${granted ? 'bg-emerald-50/50 border-emerald-500/20' : denied ? 'bg-rose-50/50 border-rose-500/20' : 'bg-white border-slate-100'}`}>
    <div>
      <p className={`text-[11px] font-black ${granted ? 'text-emerald-700' : denied ? 'text-rose-700' : 'text-[#013F32]'}`}>{perm.label}</p>
      <span className="text-[9px] font-bold text-slate-400">{perm.group}</span>
    </div>
    <div className="flex gap-1.5">
      <button
        onClick={onGrant}
        className={`w-8 h-8 rounded-lg flex items-center justify-center border-2 transition-all ${granted ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-100 text-slate-300 hover:border-emerald-200'}`}
      >
        <Check size={14} strokeWidth={3} />
      </button>
      <button
        onClick={onDeny}
        className={`w-8 h-8 rounded-lg flex items-center justify-center border-2 transition-all ${denied ? 'bg-rose-500 border-rose-500 text-white' : 'border-slate-100 text-slate-300 hover:border-rose-200'}`}
      >
        <X size={14} strokeWidth={3} />
      </button>
    </div>
  </div>
);

export default StaffDashboard;
