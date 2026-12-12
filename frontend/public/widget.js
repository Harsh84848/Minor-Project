/**
 * Supportroot AI — Embeddable Floating Chat Widget
 * Usage on any website:
 * <script
 *   src="https://minor-project-zeta-eight.vercel.app/widget.js"
 *   data-workspace-id="1"
 *   data-color="#8b5cf6"
 *   data-position="right">
 * </script>
 */
(function () {
  'use strict';

  // Prevent multiple initializations
  if (window.__SUPPORTROOT_WIDGET_LOADED__) return;
  window.__SUPPORTROOT_WIDGET_LOADED__ = true;

  // Find the script element that loaded this widget
  var currentScript =
    document.currentScript ||
    (function () {
      var scripts = document.getElementsByTagName('script');
      for (var i = scripts.length - 1; i >= 0; i--) {
        if (scripts[i].src && scripts[i].src.indexOf('widget.js') !== -1) {
          return scripts[i];
        }
      }
      return scripts[scripts.length - 1];
    })();

  // Extract configuration attributes
  var workspaceId = currentScript ? currentScript.getAttribute('data-workspace-id') || '1' : '1';
  var primaryColor = currentScript ? currentScript.getAttribute('data-color') || '#8b5cf6' : '#8b5cf6';
  var position = currentScript ? currentScript.getAttribute('data-position') || 'right' : 'right';
  var customTitle = currentScript ? currentScript.getAttribute('data-title') || '' : '';
  var customGreeting = currentScript ? currentScript.getAttribute('data-greeting') || '' : '';

  // Determine base host URL (fall back to the deployed frontend)
  var scriptSrc = currentScript && currentScript.src ? currentScript.src : '';
  var hostUrl = 'https://minor-project-zeta-eight.vercel.app';
  if (scriptSrc) {
    try {
      var parsedUrl = new URL(scriptSrc);
      hostUrl = parsedUrl.origin;
    } catch (e) {
      // Keep default
    }
  }

  // Build the embed iframe target URL
  var iframeSrc =
    hostUrl +
    '/embed/' +
    encodeURIComponent(workspaceId) +
    '?embed=true&color=' +
    encodeURIComponent(primaryColor) +
    (customTitle ? '&title=' + encodeURIComponent(customTitle) : '') +
    (customGreeting ? '&greeting=' + encodeURIComponent(customGreeting) : '');

  // Inject Styles
  var style = document.createElement('style');
  style.id = 'supportroot-widget-styles';
  style.innerHTML = `
    #supportroot-widget-root {
      position: fixed;
      ${position === 'left' ? 'left: 20px;' : 'right: 20px;'}
      bottom: 20px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }

    #supportroot-launcher-btn {
      width: 58px;
      height: 58px;
      border-radius: 50%;
      background: ${primaryColor};
      color: #ffffff;
      border: none;
      outline: none;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25), 0 2px 6px rgba(0, 0, 0, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.2s ease;
      position: relative;
    }

    #supportroot-launcher-btn:hover {
      transform: scale(1.08);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
    }

    #supportroot-launcher-btn:active {
      transform: scale(0.95);
    }

    #supportroot-chat-window {
      position: absolute;
      ${position === 'left' ? 'left: 0;' : 'right: 0;'}
      bottom: 74px;
      width: 400px;
      height: 600px;
      max-width: calc(100vw - 32px);
      max-height: calc(100vh - 100px);
      background: #0f0f18;
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.1);
      opacity: 0;
      visibility: hidden;
      transform: translateY(20px) scale(0.95);
      transform-origin: ${position === 'left' ? 'bottom left' : 'bottom right'};
      transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
    }

    #supportroot-chat-window.supportroot-open {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
    }

    #supportroot-chat-iframe {
      width: 100%;
      height: 100%;
      border: none;
      display: block;
      background: #0f0f18;
    }

    @media (max-width: 640px) {
      #supportroot-chat-window {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100vw;
        height: 100vh;
        max-width: 100vw;
        max-height: 100vh;
        border-radius: 0;
        transform: translateY(100%);
      }
      #supportroot-chat-window.supportroot-open {
        transform: translateY(0);
      }
    }
  `;
  document.head.appendChild(style);

  // Widget Markup Container
  var container = document.createElement('div');
  container.id = 'supportroot-widget-root';

  var chatWindow = document.createElement('div');
  chatWindow.id = 'supportroot-chat-window';

  var iframe = document.createElement('iframe');
  iframe.id = 'supportroot-chat-iframe';
  iframe.src = iframeSrc;
  iframe.title = 'Supportroot AI Support Assistant';
  iframe.setAttribute('allow', 'clipboard-write');
  chatWindow.appendChild(iframe);

  var launcher = document.createElement('button');
  launcher.id = 'supportroot-launcher-btn';
  launcher.setAttribute('aria-label', 'Toggle Supportroot AI Support Assistant');

  var chatIconSvg = `
    <svg id="supportroot-icon-chat" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>
    </svg>
  `;

  var closeIconSvg = `
    <svg id="supportroot-icon-close" style="display:none;" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  `;

  launcher.innerHTML = chatIconSvg + closeIconSvg;

  container.appendChild(chatWindow);
  container.appendChild(launcher);
  document.body.appendChild(container);

  var isOpen = false;

  function toggleChat(forceState) {
    isOpen = typeof forceState === 'boolean' ? forceState : !isOpen;
    var chatIcon = document.getElementById('supportroot-icon-chat');
    var closeIcon = document.getElementById('supportroot-icon-close');

    if (isOpen) {
      chatWindow.classList.add('supportroot-open');
      if (chatIcon) chatIcon.style.display = 'none';
      if (closeIcon) closeIcon.style.display = 'block';
    } else {
      chatWindow.classList.remove('supportroot-open');
      if (chatIcon) chatIcon.style.display = 'block';
      if (closeIcon) closeIcon.style.display = 'none';
    }
  }

  launcher.addEventListener('click', function () {
    toggleChat();
  });

  // Listen for message from inside iframe (e.g., clicking close header)
  window.addEventListener('message', function (event) {
    if (event.data && event.data.type === 'SUPPORTROOT_WIDGET_CLOSE') {
      toggleChat(false);
    }
  });

  // Close on Escape key
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) {
      toggleChat(false);
    }
  });

  // Expose global controller
  window.SupportrootWidget = {
    open: function () {
      toggleChat(true);
    },
    close: function () {
      toggleChat(false);
    },
    toggle: function () {
      toggleChat();
    },
  };
})();

