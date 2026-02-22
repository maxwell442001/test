
import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Send,
  Paperclip,
  Mic,
  Smile,
  MoreVertical,
  Users,
  MessageSquare,
  Package,
  Shield,
  FileText,
  CheckCheck,
  Flag,
  Clock,
  XCircle,
  AlertCircle,
  Hash,
  StopCircle,
  Paperclip as AttachmentIcon,
  SmilePlus,
  HelpCircle,
  X,
  Volume2,
  Trash2,
  BellRing,
  History
} from 'lucide-react';
import { MOCK_CHAT_ROOMS, MOCK_MESSAGES } from '../constants';
import { ChatRoom, ChatMessage, MessageType } from '../types';

interface Props {
  initialOrderId?: string | null;
}

const ChatDashboard: React.FC<Props> = ({ initialOrderId }) => {
  const [rooms, setRooms] = useState<ChatRoom[]>(MOCK_CHAT_ROOMS);
  const [activeRoom, setActiveRoom] = useState<ChatRoom>(MOCK_CHAT_ROOMS[0]);
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);
  const [inputText, setInputText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isUrgentMode, setIsUrgentMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (initialOrderId) {
      const orderRoom = rooms.find(r => r.orderId === initialOrderId);
      if (orderRoom) {
        setActiveRoom(orderRoom);
      } else {
        const newOrderRoom: ChatRoom = {
          id: `room-${initialOrderId}`,
          name: `محادثة طلب #${initialOrderId}`,
          type: 'order',
          orderId: initialOrderId,
          unreadCount: 0
        };
        setActiveRoom(newOrderRoom);
      }
    }
  }, [initialOrderId, rooms]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, activeRoom]);

  // Adjust textarea height automatically to prevent scroll
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputText]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = (type: MessageType = 'text', content: string = inputText) => {
    if (type === 'text' && content.trim() === '') return;

    const newMessage: ChatMessage = {
      id: Math.random().toString(),
      roomId: activeRoom.id,
      senderId: 'admin',
      senderName: 'سارة خالد',
      senderRole: 'مشرف عمليات',
      content: content,
      type: type,
      timestamp: new Date().toISOString(),
      isUrgent: isUrgentMode
    };

    setMessages([...messages, newMessage]);
    setInputText('');
    setShowEmojiPicker(false);
    if (isUrgentMode) {
      setIsUrgentMode(false);
    }
  };

  const toggleRecording = () => {
    setIsRecording(!isRecording);
    if (isRecording) {
      handleSendMessage('audio', 'ملاحظة صوتية مسجلة');
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleSendMessage('file', `ملف: ${file.name}`);
    }
  };

  const addEmoji = (emoji: string) => {
    setInputText(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  const getRoomIcon = (type: string) => {
    switch (type) {
      case 'general': return <Hash size={18} />;
      case 'role': return <Shield size={18} />;
      case 'order': return <Package size={18} />;
      default: return <MessageSquare size={18} />;
    }
  };

  const filteredRooms = rooms.filter(r =>
    r.name.includes(searchTerm) || (r.orderId && r.orderId.includes(searchTerm))
  );

  const activeMessages = messages.filter(m => m.roomId === activeRoom.id);

  const emojiGroups = [
    ['😊', '😂', '🤣', '😍', '🥰', '😎', '🙏', '👍', '👌', '🔥', '✨', '❤️', '💔', '😢', '😡', '😱'],
    ['✅', '❌', '⚠️', '🕒', '📍', '📞', '💰', '🛒', '📦', '🚚', '⭐', '💯', '🚀', '🔔', '💬', '📝'],
    ['🍎', '🍌', '🍓', '🥕', '🥩', '🥛', '🍞', '⚖️', '🍱', '🍔', '🍕', '🍰', '☕', '🥤', '🍹', '🍦']
  ];

  return (
    <div className="flex h-full bg-white rounded-[3rem] shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in duration-500">

      {/* Side List - Olive/Green with Transparency */}
      <div className="w-[350px] border-l border-white/5 flex flex-col bg-[#013F32]/95 backdrop-blur-xl text-white">
        <div className="p-8 border-b border-white/10 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-2xl tracking-tight">التواصل الداخلي</h3>
              <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em] mt-1">غرف العمليات والفريق</p>
            </div>
            <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-[#DD6A29] shadow-sm">
              <Users size={24} />
            </div>
          </div>
          <div className="relative">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
            <input
              className="w-full pr-12 pl-4 py-4 bg-white/5 border-none rounded-2xl text-[13px] font-bold outline-none focus:ring-4 focus:ring-white/5 text-white transition-all placeholder:text-white/20"
              placeholder="بحث في الغرف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
          <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] block mb-4 px-4">غرف المحادثة والطلبات</span>
          {filteredRooms.map(room => (
            <button
              key={room.id}
              onClick={() => setActiveRoom(room)}
              className={`w-full p-4 flex gap-4 hover:bg-white/5 rounded-[1.8rem] transition-all relative group border-2 ${activeRoom.id === room.id ? 'bg-white/10 border-white/10 shadow-2xl shadow-black/20' : 'border-transparent'}`}
            >
              <div className={`w-11 h-11 rounded-[1rem] flex items-center justify-center shrink-0 shadow-inner ${room.type === 'general' ? 'bg-blue-500/20 text-blue-300' :
                room.type === 'role' ? 'bg-purple-500/20 text-purple-300' : 'bg-[#DD6A29]/20 text-[#DD6A29]'
                }`}>
                {getRoomIcon(room.type)}
              </div>
              <div className="flex-1 text-right overflow-hidden py-0.5">
                <div className="flex justify-between items-start mb-0.5">
                  <h4 className="font-black text-white text-[12px] truncate">{room.name}</h4>
                  {room.lastTimestamp && (
                    <span className="text-[8px] font-bold text-white/30 whitespace-nowrap">
                      {new Date(room.lastTimestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <p className="text-[9px] font-bold text-white/40 truncate leading-relaxed">
                  {room.lastMessage || 'لا توجد محادثات جارية'}
                </p>
              </div>
              {room.unreadCount > 0 && (
                <span className="absolute left-6 top-1/2 -translate-y-1/2 bg-[#DD6A29] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border border-white/20">
                  {room.unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="p-8 border-t border-white/10">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-[#DD6A29]/20 rounded-2xl text-white transition-all group"
          >
            <div className="p-2 bg-white/5 rounded-xl group-hover:bg-[#DD6A29] transition-colors">
              <HelpCircle size={18} className="text-[#DD6A29] group-hover:text-white" />
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[11px] font-black">دليل التواصل الداخلي</span>
              <span className="text-[9px] text-white/30 font-bold">إرشادات تنسيق العمل</span>
            </div>
          </button>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Chat Header */}
        <div className="h-24 border-b border-gray-100 px-10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-5">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm border border-gray-50 ${activeRoom.type === 'general' ? 'bg-blue-50 text-blue-600' :
              activeRoom.type === 'role' ? 'bg-purple-50 text-purple-600' : 'bg-[#FFF3EA] text-[#DD6A29]'
              }`}>
              {getRoomIcon(activeRoom.type)}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="font-black text-[#013F32] text-xl tracking-tight">{activeRoom.name}</h3>
                {activeRoom.type === 'order' && (
                  <span className="bg-[#013F32] text-white text-[9px] font-black px-2.5 py-0.5 rounded-lg shadow-sm">تنسيق طلب</span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.2em]">فريق العمل متاح الآن</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex -space-x-3 space-x-reverse items-center">
              {[1, 2, 3].map(i => (
                <div key={i} className="w-9 h-9 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[9px] font-black shadow-sm">
                  {String.fromCharCode(1571 + i)}
                </div>
              ))}
              <div className="w-9 h-9 rounded-full border-2 border-white bg-[#013F32] text-white flex items-center justify-center text-[9px] font-black shadow-lg">+4</div>
            </div>
            <div className="h-10 w-px bg-gray-100 mx-2"></div>
            <button className="p-3 bg-gray-50 text-slate-400 hover:bg-[#013F32] hover:text-white rounded-2xl transition-all border border-gray-100"><Search size={22} /></button>
            <div className="relative">
              <button
                onClick={() => setShowMoreMenu(!showMoreMenu)}
                className={`p-3 rounded-2xl transition-all border border-gray-100 ${showMoreMenu ? 'bg-[#013F32] text-white' : 'bg-gray-50 text-slate-400 hover:bg-[#013F32] hover:text-white'}`}
              >
                <MoreVertical size={22} />
              </button>

              {showMoreMenu && (
                <>
                  <div className="fixed inset-0 z-[60]" onClick={() => setShowMoreMenu(false)}></div>
                  <div className="absolute top-full left-0 mt-3 w-56 bg-white rounded-[2rem] shadow-2xl border border-gray-100 z-[70] overflow-hidden animate-in slide-in-from-top-2 duration-200">
                    <div className="p-2">
                      <button className="w-full text-right px-5 py-4 hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center justify-between group rounded-2xl transition-all">
                        <span>مسح المحادثة</span>
                        <Trash2 size={16} className="text-slate-300 group-hover:text-rose-500" />
                      </button>
                      <button className="w-full text-right px-5 py-4 hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center justify-between group rounded-2xl transition-all">
                        <span>تصدير المحادثة</span>
                        <FileText size={16} className="text-slate-300 group-hover:text-[#DD6A29]" />
                      </button>
                      <button className="w-full text-right px-5 py-4 hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center justify-between group rounded-2xl transition-all">
                        <span>أرشفة الغرفة</span>
                        <History size={16} className="text-slate-300 group-hover:text-[#013F32]" />
                      </button>
                      <div className="h-px bg-slate-50 my-1 mx-4"></div>
                      <button className="w-full text-right px-5 py-4 hover:bg-slate-50 text-[#DD6A29] font-black text-xs flex items-center justify-between group rounded-2xl transition-all">
                        <span>إعدادات الإشعارات</span>
                        <BellRing size={16} className="text-[#DD6A29]" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Messages Feed - Smaller Font & Message heights */}
        <div className="flex-1 overflow-y-auto p-8 md:p-10 space-y-4 bg-[#fcfaf8]/40 custom-scrollbar relative">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.015] pointer-events-none"></div>

          {activeMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-8 relative z-10">
              <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl border border-gray-100">
                <MessageSquare size={40} className="text-[#013F32]/10" strokeWidth={1.5} />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-black text-[#013F32]">بداية محادثة جديدة</h4>
                <p className="text-xs font-bold text-slate-400 max-w-xs mx-auto leading-relaxed">
                  هذه القناة مخصصة للتنسيق السريع. ابدأ بكتابة رسالة الآن.
                </p>
              </div>
            </div>
          ) : (
            <>
              {activeMessages.map(message => {
                const isMe = message.senderId === 'admin';
                return (
                  <div key={message.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'} gap-4 group animate-in slide-in-from-bottom-2 duration-300`}>
                    {!isMe && (
                      <div className="w-9 h-9 rounded-xl bg-white border border-gray-100 flex items-center justify-center text-[#013F32] text-[10px] font-black shadow-sm shrink-0 self-end mb-1">
                        {message.senderName.substring(0, 1)}
                      </div>
                    )}
                    <div className={`max-w-[75%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center gap-2 mb-1 px-1">
                        <span className={`text-[9px] font-black ${isMe ? 'text-[#013F32]' : 'text-slate-500'}`}>{isMe ? 'أنت' : message.senderName}</span>
                        <span className="text-[8px] font-black text-[#DD6A29] px-2 py-0.5 bg-orange-50 rounded-md">
                          {message.senderRole}
                        </span>
                      </div>

                      <div className={`relative px-4 py-2 rounded-2xl shadow-sm transition-all ${isMe
                        ? `bg-[#013F32] text-white rounded-tl-none ${message.isUrgent ? 'border-r-4 border-r-rose-500 ring-4 ring-rose-500/10' : ''}`
                        : `bg-white text-[#013F32] rounded-tr-none border border-gray-100 ${message.isUrgent ? 'border-l-4 border-l-rose-500 ring-4 ring-rose-500/10' : ''}`
                        }`}>
                        {message.isUrgent && (
                          <div className="flex items-center gap-2 mb-1 pb-1 border-b border-white/10">
                            <Flag size={10} fill="currentColor" className={isMe ? 'text-rose-400' : 'text-rose-500'} />
                            <span className={`text-[8px] font-black uppercase tracking-widest ${isMe ? 'text-rose-300' : 'text-rose-500'}`}>تنبيه عاجل</span>
                          </div>
                        )}

                        {message.type === 'text' && <p className="text-[12px] font-bold leading-normal">{message.content}</p>}

                        {message.type === 'audio' && (
                          <div className="flex items-center gap-3 min-w-[140px] py-1">
                            <div className={`p-1.5 rounded-full ${isMe ? 'bg-white/20' : 'bg-slate-100 text-[#013F32]'}`}><Volume2 size={14} /></div>
                            <div className="flex-1 space-y-1">
                              <div className={`h-1 w-full rounded-full ${isMe ? 'bg-white/10' : 'bg-slate-200'}`}>
                                <div className={`h-full w-[60%] rounded-full ${isMe ? 'bg-white' : 'bg-[#013F32]'}`}></div>
                              </div>
                              <span className="text-[7px] font-bold opacity-60 uppercase">0:08 ثانية</span>
                            </div>
                          </div>
                        )}

                        {message.type === 'file' && (
                          <div className={`flex items-center gap-3 p-2 rounded-xl ${isMe ? 'bg-white/10' : 'bg-slate-50'}`}>
                            <FileText size={16} className={isMe ? 'text-[#DD6A29]' : 'text-[#013F32]'} />
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black truncate max-w-[120px]">{message.content.replace('ملف: ', '')}</span>
                              <span className="text-[7px] font-bold opacity-50 uppercase">PDF • 1.2MB</span>
                            </div>
                            <button className={`p-1 rounded-lg ${isMe ? 'hover:bg-white/10' : 'hover:bg-slate-200'}`}><Clock size={10} /></button>
                          </div>
                        )}

                        <div className={`flex items-center justify-end gap-1 mt-1.5 ${isMe ? 'text-white/40' : 'text-slate-300'}`}>
                          <span className="text-[8px] font-black">
                            {new Date(message.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {isMe && <CheckCheck size={12} className="text-emerald-400" />}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar - No internal scroll on textarea */}
        <div className="p-8 bg-white border-t border-gray-100 space-y-4 relative z-20 shadow-[0_-10px_40px_rgba(0,0,0,0.02)]">
          {isUrgentMode && (
            <div className="bg-rose-50 p-3 rounded-2xl border border-rose-100 flex items-center justify-between animate-in slide-in-from-bottom-2 duration-300 shadow-sm">
              <div className="flex items-center gap-3 text-rose-600">
                <div className="w-8 h-8 bg-rose-500 text-white rounded-lg flex items-center justify-center shadow-lg"><AlertCircle size={16} /></div>
                <span className="text-[10px] font-black uppercase tracking-widest block">وضع الرسائل العاجلة مفعل (تنبيه فوري)</span>
              </div>
              <button onClick={() => setIsUrgentMode(false)} className="p-1 rounded-lg text-rose-400 hover:text-rose-600 transition-all"><XCircle size={16} /></button>
            </div>
          )}

          <div className="flex items-end gap-4 bg-[#FBF9F4] border-2 border-transparent focus-within:border-[#013F32]/10 rounded-[2.5rem] p-3 transition-all shadow-inner relative">

            {showEmojiPicker && (
              <div className="absolute bottom-full mb-4 right-6 bg-white p-6 rounded-[2.5rem] shadow-[0_20px_70px_rgba(0,0,0,0.15)] border border-gray-100 animate-in fade-in zoom-in duration-200 z-[100] w-[320px]">
                <div className="space-y-5">
                  {emojiGroups.map((group, gIdx) => (
                    <div key={gIdx} className="grid grid-cols-8 gap-2">
                      {group.map(e => (
                        <button key={e} onClick={() => addEmoji(e)} className="text-xl hover:scale-150 transition-transform p-1 hover:bg-slate-50 rounded-lg">{e}</button>
                      ))}
                    </div>
                  ))}
                </div>
                <div className="absolute -bottom-2 right-8 w-4 h-4 bg-white rotate-45 border-r border-b border-gray-100"></div>
              </div>
            )}

            <div className="flex items-center gap-1 shrink-0 pb-1 pr-1 border-l border-slate-200 ml-2">
              <button
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className={`p-2.5 rounded-xl transition-all ${showEmojiPicker ? 'bg-[#013F32] text-white shadow-lg' : 'text-slate-400 hover:text-[#013F32]'}`}
              >
                <SmilePlus size={22} />
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 text-slate-400 hover:text-[#013F32] rounded-xl transition-all"
                title="إدراج ملف"
              >
                <AttachmentIcon size={22} />
                <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
              </button>
            </div>

            <textarea
              ref={textareaRef}
              rows={1}
              className="flex-1 bg-transparent border-none outline-none text-[13px] font-bold py-2.5 px-1 resize-none placeholder:text-slate-300 placeholder:font-normal scrollbar-hide overflow-hidden"
              placeholder={isRecording ? 'جاري التسجيل الصوتي...' : "اكتب رسالتك للتنسيق..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isRecording}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
            />

            <div className="flex items-center gap-2 shrink-0 pb-1 pl-1">
              <button
                onClick={() => setIsUrgentMode(!isUrgentMode)}
                className={`p-2.5 rounded-xl transition-all border ${isUrgentMode ? 'bg-rose-500 text-white border-rose-500 shadow-xl' : 'bg-white text-slate-300 border-gray-100 hover:border-rose-500 hover:text-rose-500'}`}
                title="تحديد كرسالة عاجلة"
              >
                <Flag size={20} />
              </button>

              <div className="h-8 w-px bg-slate-200 mx-0.5"></div>

              {inputText.trim() === '' ? (
                <button
                  onClick={toggleRecording}
                  className={`p-3 rounded-2xl transition-all shadow-sm ${isRecording ? 'bg-rose-600 text-white animate-pulse shadow-rose-600/30' : 'bg-white text-[#013F32] hover:bg-[#013F32] hover:text-white border border-gray-100'}`}
                  title="رسالة صوتية"
                >
                  {isRecording ? <StopCircle size={20} /> : <Mic size={20} />}
                </button>
              ) : (
                <button
                  onClick={() => handleSendMessage()}
                  className="p-3 bg-[#DD6A29] text-white rounded-2xl hover:bg-black transition-all shadow-xl shadow-[#DD6A29]/20 active:scale-95 group"
                >
                  <Send size={20} />
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-between items-center px-6">
            <div className="flex items-center gap-2 text-slate-300">
              <Clock size={12} />
              <p className="text-[9px] font-black uppercase tracking-[0.2em]">تواصل داخلي حي • فريق الأطيب</p>
            </div>
            <div className="flex gap-5">
              <button onClick={() => setShowGuide(true)} className="text-[10px] font-black text-[#013F32]/40 hover:text-[#DD6A29] transition-colors border-b-2 border-transparent hover:border-[#DD6A29] pb-0.5">دليل التواصل الداخلي</button>
            </div>
          </div>
        </div>
      </div>

      {/* Guide Modal - "دليل التواصل الداخلي" clarifies communication protocols */}
      {showGuide && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-[#013F32]/70 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-[3rem] p-10 shadow-2xl relative">
            <button onClick={() => setShowGuide(false)} className="absolute top-8 left-8 p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400"><X size={24} /></button>
            <div className="flex items-center gap-5 mb-10">
              <div className="p-4 bg-emerald-50 text-emerald-600 rounded-[1.5rem] shadow-inner"><HelpCircle size={28} /></div>
              <div>
                <h3 className="text-2xl font-black text-[#013F32]">دليل التواصل الداخلي</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">بروتوكول المحادثات المهنية</p>
              </div>
            </div>
            <div className="space-y-6">
              <div className="p-5 bg-[#FBF9F4] rounded-[1.5rem] border border-slate-100">
                <p className="text-xs text-[#013F32] font-black mb-1.5 flex items-center gap-2"><div className="w-1.5 h-3 bg-[#DD6A29] rounded-full"></div> وضوح التعليمات:</p>
                <p className="text-[11px] font-bold text-slate-500 leading-relaxed">يرجى كتابة رقم الفاتورة في بداية الرسالة عند الاستفسار عن طلب محدد لتسهيل الوصول للمعلومة.</p>
              </div>
              <div className="p-5 bg-[#FBF9F4] rounded-[1.5rem] border border-slate-100">
                <p className="text-xs text-[#013F32] font-black mb-1.5 flex items-center gap-2"><div className="w-1.5 h-3 bg-rose-500 rounded-full"></div> الرسائل العاجلة:</p>
                <p className="text-[11px] font-bold text-slate-500 leading-relaxed">وضع Flag العاجل يرسل تنبيه صوتي واهتزاز لجميع أجهزة الفريق. استخدمه فقط في الحالات التي لا تحتمل التأخير.</p>
              </div>
              <div className="p-5 bg-[#FBF9F4] rounded-[1.5rem] border border-slate-100">
                <p className="text-xs text-[#013F32] font-black mb-1.5 flex items-center gap-2"><div className="w-1.5 h-3 bg-emerald-500 rounded-full"></div> التوثيق الصوتي:</p>
                <p className="text-[11px] font-bold text-slate-500 leading-relaxed">الملاحظات الصوتية مثالية لتنسيق الفريق أثناء التجهيز، يرجى اختصار الملاحظة الصوتية لغرض العمل فقط.</p>
              </div>
            </div>
            <button onClick={() => setShowGuide(false)} className="w-full mt-10 py-5 bg-[#013F32] text-white rounded-[1.5rem] font-black text-sm shadow-xl shadow-[#013F32]/20 hover:bg-black transition-all active:scale-95">فهمت قواعد التواصل</button>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255, 0.1); border-radius: 20px; border: 2px solid transparent; background-clip: content-box; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255, 0.2); }
        
        .flex-1.custom-scrollbar::-webkit-scrollbar-thumb { background: #013F3215; }
        .flex-1.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #013F3230; }
        
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

export default ChatDashboard;
