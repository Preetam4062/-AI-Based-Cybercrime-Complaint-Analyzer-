import React, { useState, useRef, useEffect, useContext } from 'react';
import { Bot, User, Send, X, RefreshCw, MessageSquare, Copy, Check, Maximize2, Minimize2, Terminal, ShieldAlert, Sparkles, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AppContext } from '../../context/AppContext';
import { AuthContext } from '../../context/AuthContext';
import { cn } from '@/lib/utils';
import api from '../../services/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
}

const CHIPS = [
  "Explain Vulnerability",
  "Summarize Report",
  "Generate Executive Summary",
  "Suggest Fixes",
  "Prioritize Issues",
  "Generate Remediation Plan"
];

export function FloatingChat() {
  const { chatOpen, setChatOpen } = useContext(AppContext);
  const { user } = useContext(AuthContext);
  
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: 'msg-0', 
      role: 'assistant', 
      content: "Hello! I am your **CyberSense Security Consultant**. \n\nI have the latest uploaded report (CYB-1042-998) loaded into my context window. I can help you prioritize issues, suggest remediations, or generate executive summaries. How can I assist you today?" 
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (chatOpen) {
      scrollToBottom();
    }
  }, [messages, loading, chatOpen]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const simulateStreaming = (fullText: string, msgId: string) => {
    let currentText = '';
    const chunks = fullText.split(/(\s+)/); // split by words/spaces
    let index = 0;

    const interval = setInterval(() => {
      if (index < chunks.length) {
        currentText += chunks[index];
        setMessages(prev => prev.map(m => 
          m.id === msgId ? { ...m, content: currentText } : m
        ));
        index++;
        scrollToBottom();
      } else {
        clearInterval(interval);
        setMessages(prev => prev.map(m => 
          m.id === msgId ? { ...m, isStreaming: false } : m
        ));
      }
    }, 20); // typing speed
  };

  const generateMockResponse = (userMsg: string) => {
    const lower = userMsg.toLowerCase();
    if (lower.includes('executive summary')) {
      return "### Executive Summary: Report CYB-1042-998\n\nThe recent perimeter scan identified **50 anomalies** across 3 subnets, revealing critical security gaps. \n\n*   **Critical Risk:** Unpatched Exim mail server (CVE-2019-10149) allowing remote code execution.\n*   **High Risk:** MySQL Database exposed publicly on port 3306.\n\n**Action Required:** Immediate remediation is necessary to prevent data exfiltration and ensure compliance with SOC 2 and ISO 27001.";
    }
    if (lower.includes('fix') || lower.includes('remediation')) {
      return "### Proposed Remediation Plan\n\n1.  **Phase 1 (Immediate 0-24h)**: \n    *   Patch Exim Server to v4.93+.\n    *   Apply network ACLs to block external access to port 3306.\n2.  **Phase 2 (Short-term 1-7d)**: \n    *   Implement database network segmentation.\n    *   Rotate all root/admin database credentials.\n3.  **Phase 3 (Long-term)**: \n    *   Deploy a Web Application Firewall (WAF).\n    *   Schedule automated weekly internal vulnerability scans.";
    }
    if (lower.includes('explain') || lower.includes('vulnerability')) {
      return "### Exim Remote Command Execution (CVE-2019-10149)\n\nThis is a critical flaw in Exim (versions 4.87 to 4.91) that allows local or remote attackers to execute arbitrary commands as the `root` user.\n\n**How it works:**\nThe vulnerability occurs in the `deliver_message()` function. Because of improper validation of recipient addresses, an attacker can send a crafted email address containing shell metacharacters, which the server will execute.\n\n**Impact:** Total system compromise.";
    }
    if (lower.includes('prioritize')) {
      return "Here is the prioritized list of issues you must address:\n\n1.  **[CRITICAL] CVE-2019-10149 (Exim RCE)** - High likelihood of exploitation; active scanners are looking for this.\n2.  **[HIGH] MISCONF-3306 (Exposed DB)** - Direct risk to customer data (GDPR violation).\n3.  **[MEDIUM] Weak SSH Ciphers** - Allows potential man-in-the-middle attacks over time.\n\nI recommend tackling the Exim RCE immediately today.";
    }
    
    return "I have analyzed your request against the context of **Report CYB-1042-998**. Based on the findings, I recommend focusing on the critical perimeter vulnerabilities first. Is there a specific CVE or configuration issue you'd like me to explain in detail?";
  };

  const handleSend = async (textToSend = input) => {
    if (!textToSend.trim() || loading) return;
    
    const userMsg = textToSend.trim();
    const newMsg: Message = { id: `msg-${Date.now()}`, role: 'user', content: userMsg };
    
    setMessages(prev => [...prev, newMsg]);
    setInput('');
    setLoading(true);

    try {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 600));
      
      const assistantMsgId = `msg-${Date.now() + 1}`;
      const assistantMsg: Message = { 
        id: assistantMsgId, 
        role: 'assistant', 
        content: '',
        isStreaming: true
      };
      
      setMessages(prev => [...prev, assistantMsg]);
      
      // Attempt real API, fallback to mock if it fails
      let fullText = '';
      try {
        const res = await api.post('/chat/message', { message: userMsg });
        fullText = res.data.data.content;
      } catch (err) {
        fullText = generateMockResponse(userMsg);
      }
      
      simulateStreaming(fullText, assistantMsgId);
      
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating Button */}
      <AnimatePresence>
        {!chatOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setChatOpen(true)}
            className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(79,70,229,0.5)] text-white z-50 transition-transform hover:scale-110 active:scale-95 group"
          >
            <Sparkles className="absolute inset-0 m-auto w-16 h-16 text-indigo-300 opacity-0 group-hover:opacity-100 group-hover:animate-ping" />
            <MessageSquare className="w-7 h-7 relative z-10" />
            <div className="absolute top-0 right-0 w-4 h-4 bg-red-500 border-2 border-slate-900 rounded-full animate-pulse"></div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <div 
        className={cn(
          "fixed bottom-6 right-6 bg-slate-900/95 backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 transition-all duration-500 transform origin-bottom-right",
          chatOpen ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none",
          isExpanded ? "w-[90vw] max-w-[1200px] h-[85vh]" : "w-[380px] sm:w-[450px] h-[600px] max-h-[85vh]"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-slate-950/50 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-[0_0_15px_rgba(79,70,229,0.4)] relative border border-indigo-400/30">
              <Terminal className="w-5 h-5 text-white" />
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-slate-900 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.8)]"></div>
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">CyberSense AI</h3>
              <p className="text-xs text-blue-400 font-medium flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" /> Consultant Mode Active
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors hidden sm:block"
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button 
              onClick={() => setChatOpen(false)}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Context Banner */}
        <div className="bg-blue-500/10 border-b border-blue-500/20 px-4 py-2 flex items-center justify-between text-xs font-medium">
          <div className="flex items-center gap-2 text-blue-300">
            <FileText className="w-4 h-4 text-blue-400" />
            <span>Active Context:</span>
            <span className="text-white font-mono bg-blue-500/20 px-2 py-0.5 rounded">Report CYB-1042-998</span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-fixed" style={{ backgroundColor: 'rgba(3, 7, 18, 0.6)' }}>
          {messages.map((msg) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id} 
              className={cn(
                "flex gap-4 max-w-[90%]",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className="shrink-0 mt-1">
                {msg.role === 'assistant' ? (
                  <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center border border-indigo-500/30 shadow-[0_0_10px_rgba(79,70,229,0.2)]">
                    <Terminal className="w-4 h-4 text-indigo-400" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border border-white/20">
                    {user?.profilePicture ? (
                      <img src={user.profilePicture} alt="User" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-slate-300" />
                    )}
                  </div>
                )}
              </div>
              <div 
                className={cn(
                  "p-4 rounded-2xl text-[15px] leading-relaxed shadow-lg relative group",
                  msg.role === 'user' 
                    ? "bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-tr-sm border border-indigo-500/50" 
                    : "bg-slate-950/80 text-slate-300 border border-white/10 rounded-tl-sm backdrop-blur-md prose prose-invert prose-p:leading-relaxed prose-pre:bg-slate-900 prose-pre:border prose-pre:border-white/10 prose-headings:text-white prose-a:text-blue-400"
                )}
              >
                {msg.role === 'assistant' ? (
                  <>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                    {!msg.isStreaming && (
                      <button 
                        onClick={() => copyToClipboard(msg.content, msg.id)}
                        className="absolute -right-12 top-0 p-2 text-slate-500 hover:text-slate-300 bg-slate-900 border border-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        title="Copy to clipboard"
                      >
                        {copiedId === msg.id ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    )}
                  </>
                ) : (
                  msg.content
                )}
                {msg.isStreaming && (
                  <span className="inline-block w-1.5 h-4 ml-1 bg-blue-400 animate-pulse align-middle"></span>
                )}
              </div>
            </motion.div>
          ))}
          
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4 max-w-[85%]">
              <div className="shrink-0 mt-1">
                <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center border border-indigo-500/30">
                  <Terminal className="w-4 h-4 text-indigo-400" />
                </div>
              </div>
              <div className="p-4 rounded-2xl text-sm bg-slate-950/80 border border-white/10 rounded-tl-sm flex items-center gap-3 text-slate-400 backdrop-blur-md">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                Analyzing security posture...
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} className="h-1" />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-950/90 border-t border-white/10 flex flex-col gap-3">
          {/* Suggestion Chips */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 mask-edges">
            {CHIPS.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(chip)}
                disabled={loading}
                className="whitespace-nowrap px-3 py-1.5 rounded-full border border-blue-500/20 bg-blue-500/5 hover:bg-blue-500/20 hover:border-blue-500/40 text-xs text-blue-300 transition-all font-medium disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="relative flex items-end bg-slate-900 border border-white/10 hover:border-white/20 focus-within:border-indigo-500/50 rounded-2xl p-2 transition-colors shadow-inner">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask the security consultant..."
              className="w-full bg-transparent max-h-32 min-h-[44px] resize-none pl-3 py-3 pr-12 text-[15px] text-white focus:outline-none placeholder:text-slate-500"
              rows={input.split('\n').length > 1 ? Math.min(input.split('\n').length, 4) : 1}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || loading}
              className={cn(
                "absolute right-2 bottom-2 w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                input.trim() && !loading ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-[0_0_15px_rgba(79,70,229,0.4)] text-white" : "bg-white/5 text-slate-500"
              )}
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </div>
          <div className="text-center">
            <span className="text-[10px] text-slate-500 font-medium">CyberSense AI can make mistakes. Verify critical security advice.</span>
          </div>
        </div>
      </div>
      
      {/* CSS for edge masking on scroll area */}
      <style>{`
        .mask-edges {
          mask-image: linear-gradient(to right, transparent, black 10px, black calc(100% - 10px), transparent);
          -webkit-mask-image: linear-gradient(to right, transparent, black 10px, black calc(100% - 10px), transparent);
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </>
  );
}
