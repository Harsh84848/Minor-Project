import { useState } from 'react';
import {
  X,
  Code,
  Link as LinkIcon,
  Copy,
  Check,
  ExternalLink,
  Layers,
  Palette,
  Sparkles,
} from 'lucide-react';

interface EmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceId: number | string;
  workspaceName?: string;
}

export default function EmbedModal({
  isOpen,
  onClose,
  workspaceId,
  workspaceName = 'Workspace',
}: EmbedModalProps) {
  const [activeTab, setActiveTab] = useState<'script' | 'link' | 'iframe'>('script');
  const [color, setColor] = useState('#8b5cf6');
  const [position, setPosition] = useState<'right' | 'left'>('right');
  const [copiedType, setCopiedType] = useState<string | null>(null);

  if (!isOpen) return null;

  const origin = window.location.origin;
  const standaloneUrl = `${origin}/chat/${workspaceId}`;
  const embedUrl = `${origin}/embed/${workspaceId}?color=${encodeURIComponent(color)}`;

  const scriptSnippet = `<script
  src="${origin}/widget.js"
  data-workspace-id="${workspaceId}"
  data-color="${color}"
  data-position="${position}">
</script>`;

  const iframeSnippet = `<iframe
  src="${embedUrl}"
  width="100%"
  height="620"
  style="border: none; border-radius: 16px; overflow: hidden;"
  title="${workspaceName} AI Assistant">
</iframe>`;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#12121e] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-500/15 border border-primary-500/30 flex items-center justify-center text-primary-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Integrate Your AI Assistant</h3>
              <p className="text-xs text-surface-400">
                Embed your trained support bot into websites, apps, or share via link.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customization Options Bar */}
        <div className="px-6 py-3 border-b border-white/5 bg-white/[0.01] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-surface-400" />
            <span className="text-xs text-surface-300 font-medium">Widget Color:</span>
            <div className="flex items-center gap-1.5 ml-1">
              {presetColors.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => setColor(c.hex)}
                  title={c.label}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    color === c.hex ? 'scale-125 ring-2 ring-white/50' : 'hover:scale-110 opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-surface-300">
            <span>Position:</span>
            <button
              onClick={() => setPosition('right')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                position === 'right' ? 'bg-primary-500/20 text-primary-300 font-semibold border border-primary-500/30' : 'hover:bg-white/5'
              }`}
            >
              Bottom-Right
            </button>
            <button
              onClick={() => setPosition('left')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                position === 'left' ? 'bg-primary-500/20 text-primary-300 font-semibold border border-primary-500/30' : 'hover:bg-white/5'
              }`}
            >
              Bottom-Left
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 px-6 bg-white/[0.02]">
          <button
            onClick={() => setActiveTab('script')}
            className={`flex items-center gap-2 py-3 px-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'script'
                ? 'border-primary-500 text-primary-400'
                : 'border-transparent text-surface-400 hover:text-surface-200'
            }`}
          >
            <Code className="w-4 h-4" />
            <span>&lt;script&gt; Widget</span>
          </button>
          <button
            onClick={() => setActiveTab('link')}
            className={`flex items-center gap-2 py-3 px-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'link'
                ? 'border-primary-500 text-primary-400'
                : 'border-transparent text-surface-400 hover:text-surface-200'
            }`}
          >
            <LinkIcon className="w-4 h-4" />
            <span>Standalone Link</span>
          </button>
          <button
            onClick={() => setActiveTab('iframe')}
            className={`flex items-center gap-2 py-3 px-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'iframe'
                ? 'border-primary-500 text-primary-400'
                : 'border-transparent text-surface-400 hover:text-surface-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>&lt;iframe&gt; Embed</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'script' && (
            <div className="space-y-4">
              <p className="text-sm text-surface-300">
                Paste this snippet right before the closing <code className="text-primary-300 font-mono text-xs bg-white/5 px-1.5 py-0.5 rounded">&lt;/body&gt;</code> tag on any website (WordPress, Shopify, Next.js, HTML, React, etc.).
              </p>
              <div className="relative">
                <pre className="p-4 rounded-xl bg-black/60 border border-white/10 text-xs sm:text-sm font-mono text-primary-200 overflow-x-auto leading-relaxed">
                  {scriptSnippet}
                </pre>
                <button
                  onClick={() => copyToClipboard(scriptSnippet, 'script')}
                  className="absolute top-3 right-3 btn btn-secondary btn-sm"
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

              <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-white">Want to test it first?</span>
                  <p className="text-[11px] text-surface-400">Open our simulated customer website with the live widget.</p>
                </div>
                <a
                  href="/test-widget.html"
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm flex items-center gap-1.5"
                >
                  <span>Test Live Demo</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {activeTab === 'link' && (
            <div className="space-y-4">
              <p className="text-sm text-surface-300">
                Share this direct link with customers, link it in your navbar button (&quot;Chat with AI Support&quot;), or add it to your email signature.
              </p>
              <div className="relative">
                <div className="p-3.5 pr-28 rounded-xl bg-black/60 border border-white/10 text-xs sm:text-sm font-mono text-surface-200 truncate">
                  {standaloneUrl}
                </div>
                <button
                  onClick={() => copyToClipboard(standaloneUrl, 'link')}
                  className="absolute top-2 right-2 btn btn-secondary btn-sm"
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

              <div className="flex justify-end">
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm flex items-center gap-1.5"
                >
                  <span>Open Standalone Chat Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {activeTab === 'iframe' && (
            <div className="space-y-4">
              <p className="text-sm text-surface-300">
                Embed the assistant directly into any page layout, customer dashboard, Notion doc, or help center.
              </p>
              <div className="relative">
                <pre className="p-4 rounded-xl bg-black/60 border border-white/10 text-xs sm:text-sm font-mono text-primary-200 overflow-x-auto leading-relaxed">
                  {iframeSnippet}
                </pre>
                <button
                  onClick={() => copyToClipboard(iframeSnippet, 'iframe')}
                  className="absolute top-3 right-3 btn btn-secondary btn-sm"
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
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-white/10 bg-white/[0.01] flex justify-between items-center text-xs text-surface-400">
          <span>Workspace ID: <strong className="text-surface-200 font-mono">#{workspaceId}</strong></span>
          <button onClick={onClose} className="btn btn-secondary btn-sm">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
