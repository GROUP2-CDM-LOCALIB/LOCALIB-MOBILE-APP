import React, {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { PdfViewerHandle, PdfViewerProps } from '../types/reading';

function buildPdfJsHtml(pdfBase64: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes" />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #F3F0E6;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      padding: 12px 10px 40px 10px;
    }
    #viewer {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .page-wrapper {
      background: #FFFFFF;
      box-shadow: 0 2px 8px rgba(30, 28, 26, 0.08);
      border-radius: 6px;
      overflow: hidden;
      width: 100%;
      display: flex;
      justify-content: center;
      position: relative;
      min-height: 220px;
    }
    canvas {
      display: block;
      width: 100% !important;
      height: auto !important;
    }
    .page-badge {
      position: absolute;
      bottom: 8px;
      right: 10px;
      background: rgba(30, 28, 26, 0.65);
      color: #FAF9F5;
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 999px;
    }
    #error-box {
      display: none;
      text-align: center;
      padding: 40px 20px;
      color: #5C5346;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <div id="viewer"></div>
  <div id="error-box">Unable to render PDF inline. Use the external open button below.</div>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const PDF_BASE64 = "${pdfBase64}";
    let pdfDoc = null;
    let totalPages = 0;
    const renderedPages = new Set();

    function base64ToUint8Array(base64) {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    }

    function postToApp(payload) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }

    async function renderSinglePage(pageNum) {
      if (!pdfDoc || renderedPages.has(pageNum)) return;
      renderedPages.add(pageNum);
      const page = await pdfDoc.getPage(pageNum);
      const containerWidth = Math.max(window.innerWidth - 20, 300);
      const unscaledViewport = page.getViewport({ scale: 1 });
      const scale = (containerWidth / unscaledViewport.width) * (window.devicePixelRatio || 1.5);
      const viewport = page.getViewport({ scale });
      const wrapper = document.getElementById('page-' + pageNum);
      if (!wrapper) return;

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      wrapper.innerHTML = '';
      wrapper.appendChild(canvas);
      const badge = document.createElement('div');
      badge.className = 'page-badge';
      badge.textContent = pageNum + ' / ' + totalPages;
      wrapper.appendChild(badge);
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;
    }

    function renderVisibleRange(centerPage) {
      const start = Math.max(1, centerPage - 2);
      const end = Math.min(totalPages, centerPage + 3);
      for (let page = start; page <= end; page++) {
        renderSinglePage(page);
      }
    }

    window.jumpToPage = function(pageNum) {
      const target = Math.min(Math.max(1, parseInt(pageNum, 10) || 1), totalPages || 1);
      renderVisibleRange(target);
      const element = document.getElementById('page-' + target);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        postToApp({ type: 'PAGE_CHANGED', page: target, totalPages });
      }
    };

    let scrollTimer = null;
    window.addEventListener('scroll', function() {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function() {
        const wrappers = document.querySelectorAll('.page-wrapper');
        let closestPage = 1;
        let minDistance = Infinity;
        wrappers.forEach(function(element) {
          const rect = element.getBoundingClientRect();
          const distance = Math.abs(rect.top - 20);
          if (distance < minDistance) {
            minDistance = distance;
            closestPage = parseInt(element.dataset.page, 10);
          }
        });
        renderVisibleRange(closestPage);
        postToApp({ type: 'PAGE_CHANGED', page: closestPage, totalPages });
      }, 120);
    });

    (async function init() {
      try {
        const pdfBytes = base64ToUint8Array(PDF_BASE64);
        pdfDoc = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
        totalPages = pdfDoc.numPages;
        const viewer = document.getElementById('viewer');
        for (let page = 1; page <= totalPages; page++) {
          const element = document.createElement('div');
          element.className = 'page-wrapper';
          element.id = 'page-' + page;
          element.dataset.page = String(page);
          viewer.appendChild(element);
        }
        renderVisibleRange(1);
        postToApp({ type: 'LOADED', totalPages, page: 1 });
      } catch (error) {
        document.getElementById('error-box').style.display = 'block';
        postToApp({ type: 'ERROR', message: String(error) });
      }
    })();
  </script>
</body>
</html>`;
}

export const PdfReader = forwardRef<PdfViewerHandle, PdfViewerProps>(
  function PdfReader({ pdfBase64, warmTint, onMessage }, ref) {
    const webViewRef = useRef<WebView<object>>(null);
    const html = useMemo(() => buildPdfJsHtml(pdfBase64), [pdfBase64]);

    useImperativeHandle(
      ref,
      () => ({
        jumpToPage(page) {
          webViewRef.current?.injectJavaScript(
            `window.jumpToPage && window.jumpToPage(${page}); true;`
          );
        },
      }),
      []
    );

    return (
      <>
        <WebView<object>
          ref={webViewRef}
          source={{ html }}
          originWhitelist={['*']}
          onMessage={(event) => onMessage(event.nativeEvent.data)}
          javaScriptEnabled
          domStorageEnabled
          style={{ flex: 1, backgroundColor: '#F3F0E6' }}
        />
        {warmTint && (
          <View
            pointerEvents="none"
            className="absolute inset-0 bg-[#E8C872]/15"
          />
        )}
      </>
    );
  }
);
