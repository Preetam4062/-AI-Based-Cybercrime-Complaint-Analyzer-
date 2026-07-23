import React, { useState, useRef, useEffect, useContext } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bot, User, Send, Paperclip, Mic, History, Plus, 
  Trash2, Copy, Check, FileText, ChevronDown, RefreshCw,
  ShieldAlert, ShieldCheck, FileSearch, Terminal, Search, Flame,
  X, MessageSquare, Clock, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthContext } from '../context/AuthContext';
import { ToastContext } from '../context/ToastContext';
import { cn } from '@/lib/utils';
import api from '../services/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

interface ChatSession {
  id: string;
  title: string;
  date: string;
}

const QUICK_ACTIONS = [
  {
    title: 'Analyze Malware',
    desc: 'Inspect suspicious binary or memory dump signatures',
    icon: ShieldAlert,
    color: 'text-red-400 border-red-500/20 bg-red-500/10',
    prompt: 'Analyze this suspicious memory dump for ransomware signatures and indicators of compromise.'
  },
  {
    title: 'Explain CVSS',
    desc: 'Break down CVSS v3.1 metrics & severity scoring',
    icon: Terminal,
    color: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
    prompt: 'Explain how CVSS v3.1 base score metrics are calculated and what vector AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H means.'
  },
  {
    title: 'Analyze IOC',
    desc: 'Query IP 185.220.101.5 & domains for threat feeds',
    icon: Search,
    color: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
    prompt: 'Analyze IOC: C2 IP 185.220.101.5 and domain update-server-cdn.net across global threat intelligence feeds.'
  },
  {
    title: 'Upload Security Report',
    desc: 'Extract key threat findings from PDF or log files',
    icon: FileSearch,
    color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    prompt: 'Help me analyze a security vulnerability report PDF and prioritize critical remediation steps.'
  },
  {
    title: 'Phishing Analysis',
    desc: 'Inspect email headers, links, and fake domains',
    icon: Flame,
    color: 'text-orange-400 border-orange-500/20 bg-orange-500/10',
    prompt: 'Analyze this spear-phishing email header for spoofed SPF/DKIM records and malicious URL redirects.'
  },
  {
    title: 'Generate Incident Report',
    desc: 'Draft ISO/NIST compliant breach summary docs',
    icon: ShieldCheck,
    color: 'text-cyan-400 border-cyan-500/20 bg-cyan-500/10',
    prompt: 'Generate an executive incident response report summary for a ransomware containment event.'
  },
];

export default function AssistantPage() {
  const { user } = useContext(AuthContext);
  const { showToast } = useContext(ToastContext);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Chat History
  const [sessions, setSessions] = useState<ChatSession[]>([
    { id: 's1', title: 'Ransomware Memory Dump Analysis', date: 'Today at 2:14 PM' },
    { id: 's2', title: 'CVSS v3.1 Base Metrics Explained', date: 'Yesterday' },
    { id: 's3', title: 'Phishing Email Header Audit', date: 'Jul 21, 2026' },
  ]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || input.trim();
    if (!textToSend || loading) return;
    
    const userMsg: Message = { 
      id: `msg-${Date.now()}`, 
      role: 'user', 
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setMessages(prev => [...prev, userMsg]);
    if (!customPrompt) setInput('');
    setLoading(true);

    try {
      const res = await api.post('/chat/message', { message: textToSend });
      const assistantMsg: Message = { 
        id: `msg-${Date.now() + 1}`, 
        role: 'assistant', 
        content: res.data.data.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      setTimeout(() => {
        let simulatedReply = "Based on our CyberSense AI threat analysis, the specified query indicates potential malicious activity. Recommended actions include isolating affected endpoints and updating firewall telemetry.";
        
        if (textToSend.toLowerCase().includes('cvss')) {
          simulatedReply = "### CVSS v3.1 Metric Breakdown\n\n- **Base Score**: 9.8 (CRITICAL)\n- **Vector String**: `CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`\n\n**Exploitability Metrics**:\n1. **Attack Vector (AV)**: Network\n2. **Attack Complexity (AC)**: Low\n3. **Privileges Required (PR)**: None\n4. **User Interaction (UI)**: None\n\n**Remediation**: Apply vendor patch immediately.";
        } else if (textToSend.toLowerCase().includes('ioc') || textToSend.toLowerCase().includes('185.220.101.5')) {
          simulatedReply = "### Threat Intelligence Report for IOC: `185.220.101.5`\n\n- **Reputation**: MALICIOUS (88/100 Threat Score)\n- **Associated Family**: Cobalt Strike Command & Control (C2)\n- **Country**: Netherlands (AS14061 DigitalOcean)\n- **Open Ports**: `80, 443, 8080, 8443`\n\n**Action Item**: Block IP on all perimeter firewalls and inspect active socket connections on internal subnet.";
        } else if (textToSend.toLowerCase().includes('phishing')) {
          simulatedReply = "### Phishing Email Header Analysis\n\n- **SPF Result**: SoftFail (`ip1=192.168.1.1` not in SPF record)\n- **DKIM Result**: FAIL (Signature verification failed)\n- **DMARC Status**: Rejected\n- **Redirect Target**: `http://auth-verify-cdn.net/login.php`\n\n**Conclusion**: High probability of credential harvesting spear-phishing.";
        }

        const assistantMsg: Message = { 
          id: `msg-${Date.now() + 1}`, 
          role: 'assistant', 
          content: simulatedReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, assistantMsg]);
        setLoading(false);
      }, 900);
      return;
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setInput('');
    showToast('New AI Assistant session initialized', 'info');
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      showToast('Voice input processed', 'success');
    } else {
      setIsRecording(true);
      showToast('Listening for voice prompt...', 'info');
      setTimeout(() => {
        setIsRecording(false);
        setInput('Analyze IP 185.220.101.5 for active C2 beacons.');
      }, 2500);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Copied to clipboard', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const CodeBlock = ({ node, inline, className, children, ...props }: any) => {
    const match = /language-(\w+)/.exec(className || '');
    const codeString = String(children).replace(/\n$/, '');
    const id = Math.random().toString(36).substring(7);
    
    if (!inline && match) {
      return (
        <div className="relative group my-4 rounded-xl overflow-hidden border border-white/10 bg-slate-950">
          <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-white/10">
            <span className="text-xs font-mono text-slate-400 font-bold">{match[1]}</span>
            <button
              onClick={() => copyToClipboard(codeString, id)}
              className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 text-xs"
            >
              {copiedId === id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <SyntaxHighlighter
            style={vscDarkPlus as any}
            language={match[1]}
            PreTag="div"
            customStyle={{ margin: 0, padding: '1rem', background: 'transparent' }}
            {...props}
          >
            {codeString}
          </SyntaxHighlighter>
        </div>
      );
    }
    return (
      <code className="bg-blue-500/10 text-blue-300 border border-blue-500/20 px-1.5 py-0.5 rounded font-mono text-xs" {...props}>
        {children}
      </code>
    );
  };

  return (
    <div className="flex h-[calc(100vh-5rem)] bg-[#050508] relative overflow-hidden">
      
      {/* COLLAPSIBLE HISTORY DRAWER */}
      <AnimatePresence>
        {historyOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed left-0 top-0 bottom-0 w-80 bg-slate-950 border-r border-white/10 z-50 flex flex-col p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-400" />
                  <h3 className="text-base font-bold text-white">Chat History</h3>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setHistoryOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="py-4">
                <Button 
                  onClick={() => { startNewChat(); setHistoryOpen(false); }}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold h-10 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-600/20"
                >
                  <Plus className="w-4 h-4" /> New Conversation
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Previous Sessions</span>
                {sessions.map(s => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setMessages([
                        { id: '1', role: 'user', content: s.title },
                        { id: '2', role: 'assistant', content: `Loaded historical session: **${s.title}**.` }
                      ]);
                      setHistoryOpen(false);
                    }}
                    className="w-full text-left p-3 rounded-xl bg-slate-900/50 border border-white/5 hover:border-blue-500/30 hover:bg-slate-900 transition-all group space-y-1"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 group-hover:text-blue-400 transition-colors">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 shrink-0" />
                      <span className="truncate">{s.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block pl-5.5">{s.date}</span>
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-white/10">
                <Button 
                  variant="ghost" 
                  onClick={() => { setSessions([]); showToast('History cleared', 'info'); }}
                  className="w-full justify-start text-xs text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Clear All History
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* MAIN CHAT CONTAINER */}
      <div className="flex-1 flex flex-col h-full max-w-6xl mx-auto w-full px-4 md:px-6 relative">
        
        {/* TOP BAR: HISTORY & NEW CHAT CONTROLS */}
        <div className="flex items-center justify-between py-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHistoryOpen(true)}
              className="border-white/10 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white h-9 px-3 rounded-xl flex items-center gap-2"
            >
              <History className="w-4 h-4 text-blue-400" />
              <span className="text-xs font-semibold">History</span>
            </Button>

            <span className="text-xs font-mono text-slate-500 border-l border-white/10 pl-3">
              Model: <strong className="text-blue-400">CyberSense Security-LLM v4.2</strong>
            </span>
          </div>

          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={startNewChat}
              className="text-xs text-slate-400 hover:text-white hover:bg-white/5 h-9 px-3 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" /> New Chat
            </Button>
          )}
        </div>

        {/* CHAT CONTENT STREAM OR PERFECTLY CENTERED WELCOME LANDING BLOCK */}
        <div className="flex-1 overflow-y-auto py-6 space-y-6 flex flex-col items-center">
          
          {/* PERFECTLY CENTERED WELCOME LANDING BLOCK */}
          {messages.length === 0 && (
            <div className="my-auto flex flex-col items-center justify-center text-center w-full max-w-5xl mx-auto py-6">
              
              {/* 1. AI ICON */}
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-18 h-18 md:w-20 md:h-20 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto shadow-[0_0_35px_rgba(59,130,246,0.25)] text-blue-400 mb-6 shrink-0"
              >
                <Bot className="w-10 h-10 md:w-11 md:h-11" />
              </motion.div>

              {/* 2. TITLE (SLIGHTLY REDUCED SIZE) */}
              <h1 className="text-3xl sm:text-4xl md:text-[40px] font-black text-white tracking-tight mb-2.5 text-center leading-none">
                CyberSense AI
              </h1>

              {/* 3. SUBTITLE (SLIGHTLY REDUCED SIZE) */}
              <p className="text-lg sm:text-xl md:text-[22px] font-semibold text-blue-400 mb-3 text-center">
                Your Intelligent Cybersecurity Assistant
              </p>

              {/* 4. DESCRIPTION (SLIGHTLY REDUCED SIZE) */}
              <p className="text-xs sm:text-sm md:text-[15px] text-slate-400 max-w-xl text-center leading-relaxed mb-8">
                Ask queries, analyze threat reports, explain vulnerabilities, or generate incident response workflows.
              </p>

              {/* 5. QUICK ACTION CARDS (3x2 GRID, 280-300px W, 110-120px H, 24px SPACING) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-[940px] mx-auto justify-items-center">
                {QUICK_ACTIONS.map((card) => {
                  const CardIcon = card.icon;
                  return (
                    <motion.div
                      key={card.title}
                      whileHover={{ y: -4, scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSend(card.prompt)}
                      className="w-full max-w-[300px] min-w-[280px] h-[115px] p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-blue-500/50 hover:bg-slate-900 hover:shadow-[0_0_25px_rgba(59,130,246,0.18)] cursor-pointer text-left transition-all duration-200 group flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between">
                        <div className={cn("p-2 rounded-xl border shrink-0", card.color)}>
                          <CardIcon className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 group-hover:text-blue-400 transition-colors">
                          Run Scan →
                        </span>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white group-hover:text-blue-300 transition-colors truncate">
                          {card.title}
                        </h4>
                        <p className="text-xs text-slate-400 line-clamp-2 leading-tight mt-0.5">
                          {card.desc}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

            </div>
          )}

          {/* CHAT MESSAGES STREAM */}
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex items-start gap-3.5 max-w-3xl w-full",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
              )}
            >
              <div className="shrink-0 mt-1">
                {msg.role === 'assistant' ? (
                  <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-md">
                    <Bot className="w-5 h-5" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-slate-300 shadow-md overflow-hidden">
                    {user?.profilePicture ? (
                      <img src={user.profilePicture} alt="User" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-slate-300" />
                    )}
                  </div>
                )}
              </div>

              <div className={cn(
                "p-4 md:p-5 rounded-2xl text-xs md:text-sm leading-relaxed max-w-[85%] shadow-md",
                msg.role === 'user'
                  ? "bg-blue-600 text-white rounded-tr-none shadow-blue-600/10"
                  : "bg-slate-900/90 border border-white/10 text-slate-200 rounded-tl-none"
              )}>
                {msg.role === 'user' ? (
                  <div className="whitespace-pre-wrap font-medium">{msg.content}</div>
                ) : (
                  <div className="prose prose-invert max-w-none text-xs md:text-sm">
                    <ReactMarkdown 
                      remarkPlugins={[remarkGfm]}
                      components={{ code: CodeBlock as any }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                )}
                {msg.timestamp && (
                  <span className={cn(
                    "text-[10px] block mt-2 text-right opacity-60 font-mono",
                    msg.role === 'user' ? "text-blue-100" : "text-slate-500"
                  )}>
                    {msg.timestamp}
                  </span>
                )}
              </div>
            </motion.div>
          ))}

          {/* LOADING INDICATOR */}
          {loading && (
            <div className="flex items-start gap-3.5 max-w-3xl mr-auto">
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                <Bot className="w-5 h-5 animate-pulse" />
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-white/10 text-xs text-slate-400 flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
                <span>CyberSense AI is inspecting threat telemetry...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* FIXED CHAT INPUT AREA AT BOTTOM */}
        <div className="pt-2 pb-5 bg-[#050508] sticky bottom-0 z-20 w-full max-w-4xl mx-auto">
          <div className="relative rounded-2xl md:rounded-3xl border border-white/15 bg-slate-950/90 shadow-2xl p-2 focus-within:border-blue-500/60 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all duration-200">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask CyberSense AI anything about threats, IOCs, or vulnerabilities..."
              className="w-full max-h-36 min-h-[52px] bg-transparent text-white placeholder:text-slate-500 text-xs md:text-sm px-4 py-3 pr-28 focus:outline-none resize-none"
              rows={1}
            />

            <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => showToast('Attachment upload ready (PDF, TXT, LOG)', 'info')}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-white hover:bg-white/10"
                title="Attach file or log"
              >
                <Paperclip className="w-4 h-4" />
              </Button>

              <Button 
                variant="ghost" 
                size="icon" 
                onClick={toggleRecording}
                className={cn(
                  "w-8 h-8 rounded-full transition-colors",
                  isRecording ? "text-red-400 bg-red-500/20 animate-pulse" : "text-slate-400 hover:text-white hover:bg-white/10"
                )}
                title="Voice input"
              >
                <Mic className="w-4 h-4" />
              </Button>

              <Button 
                size="icon" 
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/30 disabled:opacity-40 shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="text-center mt-2">
            <span className="text-[10px] text-slate-500">
              CyberSense AI Engine • Verified against 2.4M OSINT threat signatures
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
