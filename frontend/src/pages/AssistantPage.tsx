import React, { useState, useRef, useEffect, useContext } from 'react';
import {
  Bot,
  User,
  Send,
  Paperclip,
  Mic,
  History,
  Plus,
  Trash2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  FileSearch,
  Terminal,
  Search,
  Flame,
  X,
  MessageSquare,
  Clock,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { AuthContext } from '../context/AuthContext';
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

interface QuickAction {
  title: string;
  desc: string;
  icon: React.ElementType;
  color: string;
  prompt: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    title: 'Explain Phishing',
    desc: 'Learn how phishing attacks work and how to identify them.',
    icon: ShieldAlert,
    color: 'text-red-400 border-red-500/20 bg-red-500/10',
    prompt:
      'What is phishing and how can I identify a phishing message?',
  },
  {
    title: 'Explain CVSS',
    desc: 'Understand CVSS vulnerability severity scoring.',
    icon: Terminal,
    color: 'text-purple-400 border-purple-500/20 bg-purple-500/10',
    prompt:
      'Explain CVSS v3.1 and how vulnerability severity is calculated.',
  },
  {
    title: 'Analyze IOC',
    desc: 'Understand what an Indicator of Compromise means.',
    icon: Search,
    color: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
    prompt:
      'What is an Indicator of Compromise (IOC) and how is it analyzed?',
  },
  {
    title: 'Security Report',
    desc: 'Learn how to analyze a cybersecurity report.',
    icon: FileSearch,
    color: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    prompt:
      'How should I analyze a cybersecurity vulnerability report?',
  },
  {
    title: 'Phishing Analysis',
    desc: 'Understand common phishing email indicators.',
    icon: Flame,
    color: 'text-orange-400 border-orange-500/20 bg-orange-500/10',
    prompt:
      'What are the common technical indicators of a phishing email?',
  },
  {
    title: 'Incident Response',
    desc: 'Learn the basic steps of incident response.',
    icon: ShieldCheck,
    color: 'text-cyan-400 border-cyan-500/20 bg-cyan-500/10',
    prompt:
      'Explain the main steps of a cybersecurity incident response process.',
  },
];

export default function AssistantPage() {
  const { user } = useContext(AuthContext);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages, loading]);

  const showMessage = (message: string) => {
    window.alert(message);
  };

  const handleSend = async (customPrompt?: string) => {
    const textToSend = (
      customPrompt !== undefined ? customPrompt : input
    ).trim();

    if (!textToSend || loading) {
      return;
    }

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.post('/chat/message', {
        message: textToSend,
      });

      const content = response.data?.data?.content;

      if (!content) {
        throw new Error('The assistant returned an empty response.');
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: String(content),
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessages((previous) => [
        ...previous,
        assistantMessage,
      ]);
    } catch (error: any) {
      console.error('Assistant error:', error);

      if (error?.response?.status === 401) {
        showMessage(
          'Your session has expired. Please log in again.'
        );
      } else if (error?.response?.status === 404) {
        showMessage(
          'Assistant API endpoint was not found.'
        );
      } else if (error?.response?.data?.message) {
        showMessage(error.response.data.message);
      } else {
        showMessage(
          'Unable to connect to the CyberSense Assistant.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey
    ) {
      event.preventDefault();
      handleSend();
    }
  };

  const startNewChat = () => {
    if (messages.length > 0) {
      const firstUserMessage = messages.find(
        (message) => message.role === 'user'
      );

      const newSession: ChatSession = {
        id: `session-${Date.now()}`,
        title:
          firstUserMessage?.content.substring(0, 45) ||
          'Cybersecurity Chat',
        date: new Date().toLocaleDateString(),
      };

      setSessions((previous) => [
        newSession,
        ...previous,
      ]);
    }

    setMessages([]);
    setInput('');
    setHistoryOpen(false);

    showMessage('New AI Assistant session started.');
  };

  const clearHistory = () => {
    setSessions([]);
    showMessage('Chat history cleared.');
  };

  const handleAttachment = () => {
    showMessage('File upload is not connected yet.');
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      return;
    }

    setIsRecording(true);

    showMessage('Voice input is not connected yet.');

    setTimeout(() => {
      setIsRecording(false);
    }, 1500);
  };

  return (
    <div className="relative flex h-[calc(100vh-5rem)] overflow-hidden bg-[#050508]">

      {historyOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/60"
            onClick={() => setHistoryOpen(false)}
          />

          <div className="fixed left-0 top-0 z-50 flex h-full w-80 max-w-[85vw] flex-col border-r border-white/10 bg-slate-950 p-5 shadow-2xl">

            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-400" />

                <h3 className="text-base font-bold text-white">
                  Chat History
                </h3>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setHistoryOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="py-4">
              <Button
                onClick={startNewChat}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 font-bold text-white hover:bg-blue-500"
              >
                <Plus className="h-4 w-4" />
                New Conversation
              </Button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto">
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Previous Sessions
              </span>

              {sessions.length === 0 ? (
                <div className="py-10 text-center">
                  <History className="mx-auto mb-3 h-7 w-7 text-slate-600" />

                  <p className="text-sm text-slate-500">
                    No previous sessions
                  </p>
                </div>
              ) : (
                sessions.map((session) => (
                  <button
                    key={session.id}
                    onClick={() => {
                      setHistoryOpen(false);
                      showMessage(
                        'Historical session preview is not connected yet.'
                      );
                    }}
                    className="w-full rounded-xl border border-white/5 bg-slate-900/50 p-3 text-left transition hover:border-blue-500/30 hover:bg-slate-900"
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 text-slate-500" />

                      <span className="truncate text-xs font-semibold text-slate-200">
                        {session.title}
                      </span>
                    </div>

                    <span className="mt-1 block pl-5 text-[10px] text-slate-500">
                      {session.date}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-white/10 pt-4">
              <Button
                variant="ghost"
                onClick={clearHistory}
                className="w-full justify-start text-xs text-slate-400 hover:bg-red-500/10 hover:text-red-400"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Clear All History
              </Button>
            </div>
          </div>
        </>
      )}

      <div className="mx-auto flex h-full w-full max-w-6xl flex-1 flex-col px-4 md:px-6">

        <div className="flex shrink-0 items-center justify-between border-b border-white/10 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHistoryOpen(true)}
              className="flex h-9 items-center gap-2 rounded-xl border-white/10 bg-slate-900/80 px-3 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <History className="h-4 w-4 text-blue-400" />

              <span className="text-xs font-semibold">
                History
              </span>
            </Button>

            <span className="hidden border-l border-white/10 pl-3 text-xs text-slate-500 sm:block">
              Cybersecurity Assistant
            </span>
          </div>

          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={startNewChat}
              className="h-9 rounded-xl text-xs text-slate-400 hover:bg-white/5 hover:text-white"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              New Chat
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-6">

          {messages.length === 0 && (
            <div className="flex min-h-full flex-col items-center justify-center px-2 text-center">

              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-blue-500/20 bg-blue-500/10 text-blue-400">
                <Bot className="h-10 w-10" />
              </div>

              <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
                CyberSense AI
              </h1>

              <p className="mt-2 text-lg font-semibold text-blue-400 sm:text-xl">
                Your Intelligent Cybersecurity Assistant
              </p>

              <p className="mb-8 mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
                Ask questions about cybersecurity,
                vulnerabilities, threats, and security
                best practices.
              </p>

              <div className="grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">

                {QUICK_ACTIONS.map((action) => {
                  const ActionIcon = action.icon;

                  return (
                    <button
                      key={action.title}
                      onClick={() => handleSend(action.prompt)}
                      className="group min-h-[125px] rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-left transition hover:border-blue-500/40 hover:bg-slate-900"
                    >
                      <div className="mb-3 flex items-center justify-between">

                        <div
                          className={cn(
                            'rounded-xl border p-2',
                            action.color
                          )}
                        >
                          <ActionIcon className="h-4 w-4" />
                        </div>

                        <span className="text-[10px] text-slate-600">
                          Ask AI
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white group-hover:text-blue-300">
                        {action.title}
                      </h4>

                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        {action.desc}
                      </p>
                    </button>
                  );
                })}

              </div>
            </div>
          )}

          {messages.length > 0 && (
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    'flex items-start gap-3',
                    message.role === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                  )}
                >

                  {message.role === 'assistant' && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-600/20 text-blue-400">
                      <Bot className="h-5 w-5" />
                    </div>
                  )}

                  <div
                    className={cn(
                      'max-w-[80%] rounded-2xl p-4 text-sm leading-6',
                      message.role === 'user'
                        ? 'rounded-tr-none bg-blue-600 text-white'
                        : 'rounded-tl-none border border-white/10 bg-slate-900 text-slate-200'
                    )}
                  >
                    <div className="whitespace-pre-wrap">
                      {message.content}
                    </div>

                    {message.timestamp && (
                      <div
                        className={cn(
                          'mt-2 text-right text-[10px] opacity-60',
                          message.role === 'user'
                            ? 'text-blue-100'
                            : 'text-slate-500'
                        )}
                      >
                        {message.timestamp}
                      </div>
                    )}
                  </div>

                  {message.role === 'user' && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-slate-800 text-slate-300">
                      {user?.profilePicture ? (
                        <img
                          src={user.profilePicture}
                          alt="User"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                  )}

                </div>
              ))}

              {loading && (
                <div className="flex items-start gap-3">

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-600/20 text-blue-400">
                    <Bot className="h-5 w-5" />
                  </div>

                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-none border border-white/10 bg-slate-900 p-4 text-sm text-slate-400">
                    <RefreshCw className="h-4 w-4 animate-spin text-blue-400" />

                    <span>
                      CyberSense AI is processing your request...
                    </span>
                  </div>

                </div>
              )}

              <div
                ref={messagesEndRef}
                className="h-4"
              />

            </div>
          )}
        </div>

        <div className="sticky bottom-0 z-20 mx-auto w-full max-w-4xl bg-[#050508] pb-5 pt-2">

          <div className="relative rounded-2xl border border-white/15 bg-slate-950 p-2 shadow-2xl">

            <textarea
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              onKeyDown={handleKeyDown}
              placeholder="Ask CyberSense AI about cybersecurity..."
              rows={1}
              disabled={loading}
              className="min-h-[52px] w-full resize-none bg-transparent px-4 py-3 pr-28 text-sm text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
            />

            <div className="absolute bottom-3 right-3 flex items-center gap-1">

              <Button
                variant="ghost"
                size="icon"
                onClick={handleAttachment}
                className="h-8 w-8 rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
                title="Attach file"
              >
                <Paperclip className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={toggleRecording}
                className={cn(
                  'h-8 w-8 rounded-full text-slate-400 hover:bg-white/10 hover:text-white',
                  isRecording &&
                    'animate-pulse bg-red-500/20 text-red-400'
                )}
                title="Voice input"
              >
                <Mic className="h-4 w-4" />
              </Button>

              <Button
                size="icon"
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                className="h-9 w-9 rounded-full bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-40"
                title="Send"
              >
                <Send className="h-4 w-4" />
              </Button>

            </div>
          </div>

          <p className="mt-2 text-center text-[10px] text-slate-600">
            CyberSense AI Assistant • Connected to the configured backend service
          </p>

        </div>

      </div>
    </div>
  );
}