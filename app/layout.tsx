import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "JINGLE BREW JAM 3 // 2026",
  description: "Sensory decode terminal — Coffee Tasting Lab export to drip recipe.",
};

// Plain ES5 diagnostics: if the bundle never starts, or throws, print it on screen.
const DIAG = `(function(){
  var box=document.getElementById('jb-diag');
  function show(msg){
    if(!box)return;
    box.style.cssText='position:fixed;left:6px;right:6px;bottom:6px;z-index:9999;max-height:48vh;overflow:auto;padding:8px 10px;border:1px solid #ff5555;background:#1a0000;color:#ff9999;font:10px/1.45 monospace;white-space:pre-wrap;border-radius:6px';
    box.textContent=msg;
  }
  window.__JB_DIAG=show;
  window.addEventListener('error',function(e){
    show('ERROR: '+((e&&e.message)||'unknown error'));
  },true);
  window.addEventListener('unhandledrejection',function(e){
    var r=e&&e.reason;
    show('PROMISE: '+((r&&r.message)||r||'?'));
  });
  setTimeout(function(){
    if(window.__JB_READY) return;
    var list=[].slice.call(document.querySelectorAll('script[src]'));
    var out=['BUNDLE DID NOT START · v5','UA: '+String(navigator.userAgent).slice(0,58),'scripts: '+list.length,'href: '+location.href.slice(0,64)];
    if(!list.length){ show(out.join('\\n')); return; }
    var done=0;
    list.forEach(function(s,i){
      fetch(s.src,{cache:'no-store'}).then(function(r){
        return r.text().then(function(t){
          var p='parse-ok';
          try{ new Function(t); }catch(err){ p='PARSE_ERR'; }
          out.push('#'+i+' '+r.status+' '+(t.length>4096?Math.round(t.length/1024)+'KB':t.length+'B')+' '+p);
        });
      }).catch(function(){ out.push('#'+i+' FETCH_FAIL'); })
      .then(function(){ done++; if(done===list.length) show(out.join('\\n')); });
    });
  },3000);
})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <head>
        {process.env.NODE_ENV === "development" && (
          <Script
            src="//unpkg.com/react-grab/dist/index.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
            data-options={JSON.stringify(
              { activationMode: "hold", keyHoldDuration: 150, allowActivationInsideInput: true, maxContextLines: 3 }
            )}
          />
        )}
      </head>
      <body>
        <div id="jb-diag" suppressHydrationWarning />
        <noscript>
          <div style={{ padding: 16, color: "#ff8888", fontFamily: "monospace", fontSize: 12 }}>
            JavaScript ถูกปิดอยู่ในเบราว์เซอร์นี้ — เปิด JavaScript แล้วรีเฟรชอีกครั้ง
          </div>
        </noscript>
        {children}
        <script dangerouslySetInnerHTML={{ __html: DIAG }} />
      </body>
    </html>
  );
}
