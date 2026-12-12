import { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Send,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Bot,
  User,
  Copy,
  Check,
  X,
} from 'lucide-react';
import { supportApi } from '../api/support';

interface MessageItem {
  id?: number | string;
  sender: 'user' | 'ai' | 'system';
  content: string;
  confidence?: number | null;
  source?: string | null;
  timestamp: string;
}

interface PublicChatProps {
  isEmbed?: boolean;
}

export default function PublicChat({ isEmbed: isEmbedProp }: PublicChatProps) {
  const { workspaceId = '1' } = useParams<{ workspaceId: string }>();
  const [searchParams] = useSearchParams();
  const isEmbed = isEmbedProp || searchParams.get('embed') === 'true';

  const customColor = searchParams.get('color') || '#8b5cf6';
  const customTitle = searchParams.get('title') || '';
  const customGreeting = searchParams.get('greeting') || '';

  const [workspaceInfo, setWorkspaceInfo] = useState<{
    workspace_id: number;
    workspace_name: string;
    assistant_name: string;
    greeting: string;
    articles_count: number;
  } | null>(null);

  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const storageKey = `supportroot_pub_conv_${workspaceId}`;

  // Load workspace config
  useEffect(() => {
    let mounted = true;
    supportApi
      .getPublicConfig(workspaceId)
      .then((data) => {
        if (!mounted) return;
        setWorkspaceInfo(data);
      })
      .catch((err) => {
        console.warn('Could not load workspace public config:', err);
        if (mounted) {
          setWorkspaceInfo({
            workspace_id: Number(workspaceId) || 1,
            workspace_name: 'Customer Support',
            assistant_name: 'AI Support Assistant',
            greeting: 'Hello! I am your AI support assistant. How can I assist you today?',
            articles_count: 0,
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, [workspaceId]);

  // Load existing conversation or initialize greeting
  useEffect(() => {
    const savedConvId = localStorage.getItem(storageKey);
    if (savedConvId) {
      const convNum = Number(savedConvId);
      setConversationId(convNum);
      supportApi
        .getPublicConversation(workspaceId, convNum)
        .then((conv) => {
          if (conv && conv.messages && conv.messages.length > 0) {
            const formatted: MessageItem[] = conv.messages.map((m) => ({
              id: m.id,
              sender: (m.sender === 'agent' ? 'ai' : m.sender) as 'user' | 'ai' | 'system',
              content: m.content,
              confidence: m.confidence,
              timestamp: new Date(m.created_at).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            }));
            setMessages(formatted);
          } else {
            initDefaultGreeting();
          }
        })
        .catch(() => {
          localStorage.removeItem(storageKey);
          initDefaultGreeting();
        });
    } else {
      initDefaultGreeting();
    }
  }, [workspaceId, workspaceInfo]);

  const initDefaultGreeting = () => {
    const greeting =
      customGreeting ||
      workspaceInfo?.greeting ||
      'Hello! How can I help you today? Ask me any question.';

    setMessages([
      {
        id: 'initial',
        sender: 'ai',
        content: greeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || inputValue).trim();
    if (!query || isLoading) return;

    setErrorMsg(null);
    setInputValue('');

    const userMsg: MessageItem = {
      id: Date.now(),
      sender: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await supportApi.publicChat({
        workspace_id: workspaceId,
        message: query,
        conversation_id: conversationId,
        customer_name: 'Visitor',
      });

      if (res.conversation_id) {
        setConversationId(res.conversation_id);
        localStorage.setItem(storageKey, String(res.conversation_id));
      }

      const aiMsg: MessageItem = {
        id: res.ai_message.id,
        sender: 'ai',
        content: res.ai_message.content,
        confidence: res.ai_message.confidence,
        source: res.ai_message.source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const newBatch: MessageItem[] = [aiMsg];

      if (res.system_message) {
        newBatch.push({
          id: res.system_message.id,
          sender: 'system',
          content: res.system_message.content,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }

      setMessages((prev) => [...prev, ...newBatch]);
    } catch (err: any) {
      console.error('Chat error:', err);
      setErrorMsg('Could not connect to the assistant. Please try again in a moment.');
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleResetConversation = () => {
    localStorage.removeItem(storageKey);
    setConversationId(null);
    initDefaultGreeting();
    setErrorMsg(null);
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/chat/${workspaceId}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCloseEmbed = () => {
    // Notify parent window if running inside an iframe
    window.parent.postMessage({ type: 'SUPPORTROOT_WIDGET_CLOSE' }, '*');
  };

  const assistantTitle =
    customTitle ||
    workspaceInfo?.assistant_name ||
    `${workspaceInfo?.workspace_name || 'Support'} Assistant`;

  const quickPrompts = [
    'What is your refund policy?',
    'How do I track my order?',
    'What are your support hours?',
    'Can I talk to a human agent?',
  ];

  return (
    <div
      className={`flex flex-col ${
        isEmbed ? 'h-screen w-screen bg-[#0f0f18]' : 'min-h-screen bg-[#0a0a10] p-0 sm:p-4 md:p-8'
      }`}
    >
      <div
        className={`flex flex-col flex-1 mx-auto w-full ${
          isEmbed
            ? 'h-full'
            : 'max-w-3xl rounded-none sm:rounded-2xl border-0 sm:border border-white/10 shadow-2xl overflow-hidden bg-[#12121d]'
        }`}
      >
        {/* Chat Header */}
        <header
          className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0 select-none"
          style={{
            background: `linear-gradient(135deg, ${customColor}18, rgba(18, 18, 29, 0.95))`,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="relative w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md font-bold"
              style={{ backgroundColor: customColor }}
            >
              <Bot className="w-5 h-5" />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-[#12121d] animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold text-white tracking-tight">
                  {assistantTitle}
                </h1>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Online
                </span>
              </div>
              <p className="text-xs text-surface-400">
                Powered by {workspaceInfo?.workspace_name || 'Blinko'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-surface-400">
            {!isEmbed && (
              <button
                type="button"
                onClick={handleCopyLink}
                title="Share Chat Link"
                className="p-2 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={handleResetConversation}
              title="Start New Chat"
              className="p-2 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {isEmbed && (
              <button
                type="button"
                onClick={handleCloseEmbed}
                title="Close Chat"
                className="p-2 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </header>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg, idx) => {
            if (msg.sender === 'system') {
              return (
                <div key={msg.id || idx} className="flex justify-center my-2 animate-fade-in">
                  <div className="flex items-center gap-2 max-w-md px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{msg.content}</span>
                  </div>
                </div>
              );
            }

            const isUser = msg.sender === 'user';

            return (
              <div
                key={msg.id || idx}
                className={`flex gap-3 animate-fade-in ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 mt-1 shadow-sm"
                    style={{ backgroundColor: customColor }}
                  >
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-[85%] sm:max-w-[75%] space-y-1.5`}>
                  <div
                    className={`px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'text-white shadow-md'
                        : 'bg-white/[0.05] border border-white/10 text-surface-100 rounded-tl-sm'
                    }`}
                    style={
                      isUser
                        ? {
                            backgroundColor: customColor,
                            borderBottomRightRadius: '4px',
                          }
                        : {}
                    }
                  >
                    {msg.content}
                  </div>

                  <div
                    className={`flex items-center gap-2 text-[11px] text-surface-500 px-1 ${
                      isUser ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span>{msg.timestamp}</span>

                    {!isUser && msg.source && (
                      <span className="flex items-center gap-1 text-[10px] text-primary-300 bg-primary-500/10 px-2 py-0.5 rounded border border-primary-500/20">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        Source: {msg.source}
                      </span>
                    )}

                    {!isUser && typeof msg.confidence === 'number' && msg.confidence > 0 && (
                      <span className="text-[10px] text-transparent select-none pointer-events-none font-mono">
                        {Math.round(msg.confidence * 100)}% match
                      </span>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-surface-300 shrink-0 mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isLoading && (
            <div className="flex gap-3 justify-start animate-fade-in">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm"
                style={{ backgroundColor: customColor }}
              >
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white/[0.05] border border-white/10 text-surface-400 flex items-center gap-1.5 text-xs">
                <span className="w-2 h-2 rounded-full bg-white/60 animate-bounce" />
                <span
                  className="w-2 h-2 rounded-full bg-white/60 animate-bounce"
                  style={{ animationDelay: '0.15s' }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-white/60 animate-bounce"
                  style={{ animationDelay: '0.3s' }}
                />
                <span className="ml-2 font-medium">Assistant is thinking...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex justify-center my-2 animate-fade-in">
              <div className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            </div>
          )}

          {/* Quick Prompts on initial conversation */}
          {messages.length === 1 && (
            <div className="pt-4 space-y-2 animate-fade-in">
              <p className="text-xs font-medium text-surface-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Suggested questions:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="text-left text-xs p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-white/20 text-surface-300 hover:text-white transition-all duration-200"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 border-t border-white/10 bg-[#12121d] shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-1.5 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500 transition-all"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask anything about our products, refunds, support..."
              disabled={isLoading}
              className="flex-1 bg-transparent border-0 text-white placeholder-surface-500 text-xs sm:text-sm focus:outline-none py-1.5"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-medium transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              style={{ backgroundColor: customColor }}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Footer badge */}
          <div className="flex items-center justify-center gap-1.5 mt-2.5 text-[11px] text-surface-500">
            <span>Powered by</span>
            <span className="font-medium" style={{ color: customColor }}>
              {workspaceInfo?.workspace_name || 'Blinko'} AI Support
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
