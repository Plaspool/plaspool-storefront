/*
 * The page's text can arrive when its stylesheet does not: a dropped request, or an old tab whose
 * stylesheet is gone. `globals.css` undoes HIDE, so without it the visitor sees only this panel.
 */
const HIDE = `body{visibility:hidden}
#style-guard{visibility:visible;position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#fff;color:#0a0a0a;font:16px/1.6 ui-monospace,Menlo,Consolas,monospace;text-align:center}
#style-guard svg{width:28px;height:28px}
#style-guard span{display:inline-grid;place-items:center;width:64px;height:64px;border-radius:50%;background:#e9e7f3;color:#231c50}
#style-guard b{display:block;margin:20px 0 8px;font-size:28px;line-height:1.2}
#style-guard p{margin:0 auto 24px;max-width:26rem;color:#5c5c66}
#style-guard button{min-height:48px;padding:8px 24px;border:0;border-radius:6px;background:#231c50;color:#fff;font:inherit;cursor:pointer}`;

const RETRY = `addEventListener("load",function(){
var g=document.getElementById("style-guard"),k="plaspool:unstyled",n=0;
if(!g||getComputedStyle(g).display==="none"){try{sessionStorage.removeItem(k)}catch(e){}return}
document.documentElement.style.overflow="hidden";
g.querySelector("button").onclick=function(){location.reload()};
addEventListener("online",function(){location.reload()});
try{n=+sessionStorage.getItem(k)||0;if(n<3){sessionStorage.setItem(k,n+1);setTimeout(function(){location.reload()},[300,3000,8000][n])}}catch(e){}
})`;

export function StyleGuard() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HIDE }} />
      <div id="style-guard">
        <div>
          <span aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2 2 20 20" /><path d="M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193" /><path d="M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07" /></svg>
          </span>
          <b>Weak connection</b>
          <p>This page didn&apos;t load fully. Your basket and orders are safe.</p>
          <button type="button">Try again</button>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: RETRY }} />
    </>
  );
}
