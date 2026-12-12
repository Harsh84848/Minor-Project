import { useState } from 'react';
import {
  Code2,
  Link as LinkIcon,
  Layers,
  Terminal,
  Copy,
  Check,
  ExternalLink,
  Bot,
  Palette,
  X,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function EmbedAssistant() {
  const { user } = useAuth();
  const workspaceId = user?.workspace?.id || 1;
  const workspaceName = user?.workspace?.name || 'Your Company';

  const [activeTab, setActiveTab] = useState<'script' | 'link' | 'iframe' | 'api'>('script');
  const [color, setColor] = useState('#8b5cf6');
  const [position, setPosition] = useState<'right' | 'left'>('right');
  const [botTitle, setBotTitle] = useState(`${workspaceName} AI Support`);
  const [greeting, setGreeting] = useState('Hello! How can I help you today?');
  const [copiedType, setCopiedType] = useState<string | null>(null);

  // Live preview interactive state
  const [previewOpen, setPreviewOpen] = useState(false);

  const origin = window.location.origin;
  const standaloneUrl = `${origin}/chat/${workspaceId}`;
  const embedUrl = `${origin}/embed/${workspaceId}?color=${encodeURIComponent(color)}&title=${encodeURIComponent(botTitle)}`;

  const scriptSnippet = `<script
  src="${origin}/widget.js"
  data-workspace-id="${workspaceId}"
  data-color="${color}"
  data-position="${position}"
  data-title="${botTitle}">
</script>`;

  const iframeSnippet = `<iframe
  src="${embedUrl}"
  width="100%"
  height="620"
  style="border: none; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.3);"
  title="${botTitle}">
</iframe>`;

  const curlSnippet = `curl -X POST https://minor-project-zhyc.onrender.com/api/support/public-chat/ \\
  -H "Content-Type: application/json" \\
  -d '{
    "workspace_id": ${workspaceId},
    "message": "What is your refund policy?",
    "customer_name": "Visitor"
  }'`;

  const jsSnippet = `const response = await fetch("https://minor-project-zhyc.onrender.com/api/support/public-chat/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    workspace_id: ${workspaceId},
    message: "How can I contact support?",
    customer_name: "Visitor"
  })
});
const data = await response.json();
console.log(data.ai_message.content);`;

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const presetColors = [
    { label: 'Purple', hex: '#8b5cf6' },
    { label: 'Blue', hex: '#3b82f6' },
    { label: 'Emerald', hex: '#10b981' },
    { label: 'Amber', hex: '#f59e0b' },
    { label: 'Rose', hex: '#f43f5e' },
    { label: 'Cyan', hex: '#06b6d4' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">Integrate & Embed Assistant</h2>
            <span className="badge badge-success text-[11px]">Ready for Production</span>
          </div>
          <p className="text-surface-400 text-sm mt-1">
            Embed your knowledge-grounded AI into your existing websites, apps, or internal software.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/test-widget.html"
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm flex items-center gap-1.5"
          >
            <span>Test on Demo Site</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={standaloneUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm flex items-center gap-1.5"
          >
            <span>Open Standalone Chat</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Controls & Code Snippets */}
        <div className="lg:col-span-7 space-y-6">
          {/* Customizer Card */}
          <div className="glass p-6 rounded-2xl border border-white/10 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-white/5">
              <Palette className="w-5 h-5 text-primary-400" />
              <h3 className="text-base font-semibold text-white">Appearance & Branding</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1.5">Assistant Title</label>
                <input
                  type="text"
                  value={botTitle}
                  onChange={(e) => setBotTitle(e.target.value)}
                  className="input text-sm"
                  placeholder="e.g. Acme Support AI"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1.5">Widget Position</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPosition('right')}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                      position === 'right'
                        ? 'border-primary-500 bg-primary-500/15 text-primary-300 font-semibold'
                        : 'border-white/10 text-surface-400 hover:bg-white/5'
                    }`}
                  >
                    Bottom-Right
                  </button>
                  <button
                    type="button"
                    onClick={() => setPosition('left')}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                      position === 'left'
                        ? 'border-primary-500 bg-primary-500/15 text-primary-300 font-semibold'
                        : 'border-white/10 text-surface-400 hover:bg-white/5'
                    }`}
                  >
                    Bottom-Left
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-surface-300 mb-1.5">Primary Theme Color</label>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  {presetColors.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setColor(c.hex)}
                      title={c.label}
                      className={`w-7 h-7 rounded-full transition-transform ${
                        color === c.hex
                          ? 'scale-125 ring-2 ring-white/60 shadow-lg'
                          : 'opacity-70 hover:opacity-100 hover:scale-110'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                  <span className="text-xs font-mono text-surface-300">{color}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-surface-300 mb-1.5">Greeting Message</label>
              <input
                type="text"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                className="input text-sm"
                placeholder="Initial message customers see..."
              />
            </div>
          </div>

          {/* Integration Channels Tabs */}
          <div className="glass rounded-2xl border border-white/10 overflow-hidden">
            {/* Tab Bar */}
            <div className="flex border-b border-white/10 bg-white/[0.02] overflow-x-auto">
              <button
                onClick={() => setActiveTab('script')}
                className={`flex items-center gap-2 px-5 py-3.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'script'
                    ? 'border-primary-500 text-primary-400 bg-primary-500/5'
                    : 'border-transparent text-surface-400 hover:text-surface-200'
                }`}
              >
                <Code2 className="w-4 h-4" />
                <span>Website Widget (&lt;script&gt;)</span>
              </button>
              <button
                onClick={() => setActiveTab('link')}
                className={`flex items-center gap-2 px-5 py-3.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'link'
                    ? 'border-primary-500 text-primary-400 bg-primary-500/5'
                    : 'border-transparent text-surface-400 hover:text-surface-200'
                }`}
              >
                <LinkIcon className="w-4 h-4" />
                <span>Standalone Link</span>
              </button>
              <button
                onClick={() => setActiveTab('iframe')}
                className={`flex items-center gap-2 px-5 py-3.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'iframe'
                    ? 'border-primary-500 text-primary-400 bg-primary-500/5'
                    : 'border-transparent text-surface-400 hover:text-surface-200'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>iFrame Embed</span>
              </button>
              <button
                onClick={() => setActiveTab('api')}
                className={`flex items-center gap-2 px-5 py-3.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === 'api'
                    ? 'border-primary-500 text-primary-400 bg-primary-500/5'
                    : 'border-transparent text-surface-400 hover:text-surface-200'
                }`}
              >
                <Terminal className="w-4 h-4" />
                <span>REST API</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div className="p-6 space-y-4">
              {activeTab === 'script' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Embed Script Tag</h4>
                      <p className="text-xs text-surface-400 mt-0.5">
                        Copy and paste this snippet right before the closing <code className="text-primary-300 font-mono text-xs bg-white/5 px-1 py-0.5 rounded">&lt;/body&gt;</code> tag of your website.
                      </p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(scriptSnippet, 'script')}
                      className="btn btn-primary btn-sm flex items-center gap-1.5 shrink-0"
                    >
                      {copiedType === 'script' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Snippet</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="p-4 rounded-xl bg-black/60 border border-white/10 text-xs sm:text-sm font-mono text-primary-200 overflow-x-auto leading-relaxed">
                    {scriptSnippet}
                  </pre>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                      <p className="text-xs font-semibold text-white">WordPress & Shopify</p>
                      <p className="text-[11px] text-surface-400 mt-1">
                        Add into Theme Header/Footer or Theme.liquid before &lt;/body&gt;.
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                      <p className="text-xs font-semibold text-white">React & Next.js</p>
                      <p className="text-[11px] text-surface-400 mt-1">
                        Include in <code className="text-primary-300">index.html</code> or via Next.js Script component.
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5">
                      <p className="text-xs font-semibold text-white">HTML & PHP</p>
                      <p className="text-[11px] text-surface-400 mt-1">
                        Paste directly into your master layout template file.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'link' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Direct Public URL</h4>
                      <p className="text-xs text-surface-400 mt-0.5">
                        Share with customers, embed in emails, or link in your navigation bar.
                      </p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(standaloneUrl, 'link')}
                      className="btn btn-primary btn-sm flex items-center gap-1.5 shrink-0"
                    >
                      {copiedType === 'link' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="p-3.5 rounded-xl bg-black/60 border border-white/10 text-xs sm:text-sm font-mono text-surface-200 truncate">
                    {standaloneUrl}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <a
                      href={standaloneUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm flex items-center gap-1.5"
                    >
                      <span>Open Live Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {activeTab === 'iframe' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Responsive iFrame Embed</h4>
                      <p className="text-xs text-surface-400 mt-0.5">
                        Embed directly inside Notion, internal portals, Zendesk, or app dashboards.
                      </p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(iframeSnippet, 'iframe')}
                      className="btn btn-primary btn-sm flex items-center gap-1.5 shrink-0"
                    >
                      {copiedType === 'iframe' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy iFrame</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="p-4 rounded-xl bg-black/60 border border-white/10 text-xs sm:text-sm font-mono text-primary-200 overflow-x-auto leading-relaxed">
                    {iframeSnippet}
                  </pre>
                </div>
              )}

              {activeTab === 'api' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-white">Headless Public Chat API</h4>
                    <p className="text-xs text-surface-400 mt-0.5">
                      Integrate AI answers directly into your custom mobile apps (Flutter, React Native) or backend services.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono text-surface-300">cURL Request</span>
                      <button
                        onClick={() => copyToClipboard(curlSnippet, 'curl')}
                        className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1"
                      >
                        {copiedType === 'curl' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedType === 'curl' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-surface-300 overflow-x-auto">
                      {curlSnippet}
                    </pre>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono text-surface-300">JavaScript (Fetch)</span>
                      <button
                        onClick={() => copyToClipboard(jsSnippet, 'js')}
                        className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1"
                      >
                        {copiedType === 'js' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedType === 'js' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-xl bg-black/60 border border-white/10 text-xs font-mono text-surface-300 overflow-x-auto">
                      {jsSnippet}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Interactive Mockup Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-surface-400">
              Live Widget Interactive Simulation
            </span>
            <span className="text-[11px] text-surface-500">Click launcher bubble to test</span>
          </div>

          <div className="relative rounded-2xl border border-white/10 bg-[#0d0d16] p-4 min-h-[560px] flex flex-col justify-between overflow-hidden shadow-2xl">
            {/* Mock website header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                <span className="text-xs font-mono text-surface-500 ml-2">https://your-website.com</span>
              </div>
            </div>

            {/* Mock website content */}
            <div className="py-8 space-y-3 px-2">
              <div className="w-2/3 h-4 rounded-md bg-white/10" />
              <div className="w-full h-3 rounded-md bg-white/5" />
              <div className="w-4/5 h-3 rounded-md bg-white/5" />
              <div className="w-1/2 h-3 rounded-md bg-white/5" />
              <div className="pt-4 flex gap-2">
                <div className="w-24 h-8 rounded-lg bg-white/10" />
                <div className="w-24 h-8 rounded-lg bg-white/5" />
              </div>
            </div>

            {/* Floating Widget Simulation */}
            <div
              className={`absolute bottom-4 ${
                position === 'left' ? 'left-4' : 'right-4'
              } flex flex-col items-end z-20`}
            >
              {/* Simulated Chat Popup */}
              {previewOpen && (
                <div
                  className="w-72 sm:w-80 h-96 rounded-2xl border border-white/10 bg-[#12121e] shadow-2xl flex flex-col mb-3 overflow-hidden animate-fade-in"
                  style={{ transformOrigin: position === 'left' ? 'bottom left' : 'bottom right' }}
                >
                  {/* Popup Header */}
                  <div
                    className="p-3.5 flex items-center justify-between text-white shrink-0"
                    style={{ backgroundColor: color }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-black/20 flex items-center justify-center">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold leading-tight">{botTitle}</p>
                        <p className="text-[10px] opacity-80">Online · Powered by AI</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setPreviewOpen(false)}
                      className="p-1 rounded-md hover:bg-white/10 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Popup Body */}
                  <div className="flex-1 p-3 space-y-2 overflow-y-auto bg-[#0e0e18] text-xs">
                    <div className="flex gap-2 items-start">
                      <div
                        className="w-5 h-5 rounded flex items-center justify-center text-white shrink-0 mt-0.5"
                        style={{ backgroundColor: color }}
                      >
                        <Bot className="w-3 h-3" />
                      </div>
                      <div className="p-2.5 rounded-xl rounded-tl-sm bg-white/[0.06] text-surface-200 leading-relaxed border border-white/5">
                        {greeting}
                      </div>
                    </div>
                  </div>

                  {/* Popup Input */}
                  <div className="p-2 border-t border-white/10 bg-[#12121e]">
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-surface-400">
                      <span>Type a question...</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Launcher Bubble Button */}
              <button
                type="button"
                onClick={() => setPreviewOpen(!previewOpen)}
                className="w-13 h-13 rounded-full flex items-center justify-center text-white shadow-xl transition-all duration-300 hover:scale-110 active:scale-95"
                style={{
                  backgroundColor: color,
                  boxShadow: `0 8px 24px ${color}55`,
                  width: '54px',
                  height: '54px',
                }}
                aria-label="Toggle AI Support Assistant Preview"
              >
                {previewOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <MessageSquare className="w-6 h-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
