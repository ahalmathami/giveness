// مكوّن الدردشة الذكية: زر عائم في كل الصفحات يفتح محادثة مساعدة ذكية
// يعمل بقاعدة معرفة محلية (rule-based) ثنائية اللغة دون الحاجة لـ API خارجي
// يجيب على أسئلة حول: التبرع، البلاغات، المشاريع، الحساب، والأولوية AI
import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Bot } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

// واجهة رسالة الدردشة: نص، مصدر (مستخدم/بوت)، وطابع زمني
interface Message {
  id: number;
  text: string;
  isBot: boolean;
  timestamp: Date;
}

const knowledgeBase = {
  ar: {
    greetings: ['مرحباً', 'أهلاً', 'سلام'],
    responses: {
      greeting: 'مرحباً بك في منصة عطاء! كيف يمكنني مساعدتك؟',
      donate: 'للتبرع، يمكنك تصفح المشاريع واختيار المشروع المناسب ثم الضغط على زر "تبرع الآن". يمكنك التبرع بالمال أو العينية.',
      report: 'لتقديم بلاغ عن مسجد يحتاج صيانة أو بناء، اذهب إلى صفحة "تقديم بلاغ" وقم بتعبئة النموذج مع إرفاق الصور والموقع.',
      project: 'يمكنك تصفح جميع المشاريع المتاحة من صفحة "المشاريع". يمكنك التصفية حسب النوع أو الأولوية.',
      supervisor: 'المشرفون يمكنهم متابعة المشاريع المسندة إليهم وتحديث حالة التقدم وإدارة المخزون.',
      account: 'يمكنك تعديل بياناتك الشخصية من صفحة الملف الشخصي. لتغيير كلمة المرور، استخدم قسم الأمان.',
      priority: 'نستخدم نظام ذكاء اصطناعي لتحديد أولوية المشاريع بناءً على نوع المشكلة وعمر البلاغ والموقع.',
      contact: 'للتواصل معنا، يمكنك إرسال بريد إلكتروني إلى support@giveness.sa أو الاتصال على 920000123.',
      default: 'شكراً لسؤالك. يمكنني مساعدتك في: التبرع، تقديم البلاغات، تصفح المشاريع، إدارة حسابك، أو أي استفسار آخر. ما الذي تود معرفته؟',
    },
    keywords: {
      donate: ['تبرع', 'مال', 'دفع', 'مبلغ', 'صدقة', 'زكاة', 'خير'],
      report: ['بلاغ', 'تقرير', 'مشكلة', 'صيانة', 'ضرر', 'خراب'],
      project: ['مشروع', 'مشاريع', 'بناء', 'ترميم', 'مسجد'],
      supervisor: ['مشرف', 'إشراف', 'متابعة', 'تقدم', 'مخزون'],
      account: ['حساب', 'بيانات', 'شخصي', 'كلمة مرور', 'بروفايل'],
      priority: ['أولوية', 'ذكاء', 'تقييم', 'درجة'],
      contact: ['تواصل', 'اتصال', 'دعم', 'مساعدة', 'شكوى'],
    },
  },
  en: {
    greetings: ['hello', 'hi', 'hey', 'good morning', 'good evening'],
    responses: {
      greeting: 'Welcome to Giveness! How can I help you today?',
      donate: 'To donate, browse projects and choose one, then click "Donate Now". You can donate money or in-kind materials.',
      report: 'To report a mosque needing maintenance or construction, go to "Report" page and fill the form with photos and location.',
      project: 'You can browse all available projects from the "Projects" page. Filter by type or priority.',
      supervisor: 'Supervisors can track assigned projects, update progress status, and manage inventory.',
      account: 'You can edit your personal information from the Profile page. Use the Security section to change password.',
      priority: 'We use an AI system to prioritize projects based on issue type, report age, and location.',
      contact: 'To contact us, email support@giveness.sa or call 920000123.',
      default: 'Thanks for your question. I can help you with: donations, reports, projects, account management, or any other inquiry. What would you like to know?',
    },
    keywords: {
      donate: ['donate', 'donation', 'money', 'pay', 'charity', 'zakat'],
      report: ['report', 'issue', 'problem', 'maintenance', 'damage'],
      project: ['project', 'build', 'construct', 'mosque', 'renovation'],
      supervisor: ['supervisor', 'supervise', 'track', 'progress', 'inventory'],
      account: ['account', 'profile', 'password', 'personal', 'settings'],
      priority: ['priority', 'ai', 'score', 'rating', 'intelligence'],
      contact: ['contact', 'support', 'help', 'complaint', 'call'],
    },
  },
};

function getResponse(message: string, lang: 'ar' | 'en'): string {
  const kb = knowledgeBase[lang];
  const lowerMsg = message.toLowerCase();
  
  if (kb.greetings.some(g => lowerMsg.includes(g))) {
    return kb.responses.greeting;
  }
  
  for (const [topic, keywords] of Object.entries(kb.keywords)) {
    if (keywords.some(kw => lowerMsg.includes(kw))) {
      return kb.responses[topic as keyof typeof kb.responses] || kb.responses.default;
    }
  }
  
  return kb.responses.default;
}

export function AIChatbot() {
  const { lang } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{
        id: 1,
        text: lang === 'ar' ? 'مرحباً! أنا مساعد عطاء الذكي. كيف يمكنني مساعدتك؟' : 'Hello! I\'m Giveness AI assistant. How can I help you?',
        isBot: true,
        timestamp: new Date(),
      }]);
    }
  }, [isOpen]);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const handleSend = () => {
    if (!input.trim()) return;
    
    const userMsg: Message = {
      id: Date.now(),
      text: input,
      isBot: false,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    
    setTimeout(() => {
      const botResponse: Message = {
        id: Date.now() + 1,
        text: getResponse(input, lang as 'ar' | 'en'),
        isBot: true,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botResponse]);
    }, 600);
  };
  
  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-24 left-4 z-50 w-14 h-14 rounded-full gradient-blue text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
          data-testid="button-chatbot"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      )}
      
      {isOpen && (
        <div className="fixed bottom-20 left-4 right-4 z-50 max-w-[380px] bg-card rounded-2xl shadow-2xl border border-border flex flex-col" style={{ height: '450px' }}>
          <div className="flex items-center justify-between p-4 gradient-blue rounded-t-2xl text-white">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{lang === 'ar' ? 'مساعد عطاء' : 'Giveness Assistant'}</h3>
                <p className="text-xs opacity-80">{lang === 'ar' ? 'متصل الآن' : 'Online now'}</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1" data-testid="button-close-chat">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.isBot ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  msg.isBot 
                    ? 'bg-muted text-foreground rounded-tl-sm' 
                    : 'gradient-blue text-white rounded-tr-sm'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          
          <div className="p-3 border-t border-border">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={lang === 'ar' ? 'اكتب سؤالك...' : 'Type your question...'}
                className="flex-1 h-10 rounded-xl bg-muted border-0 px-4 text-sm outline-none"
                data-testid="input-chat"
              />
              <button 
                onClick={handleSend} 
                className="w-10 h-10 rounded-xl gradient-blue text-white flex items-center justify-center"
                data-testid="button-send-chat"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
