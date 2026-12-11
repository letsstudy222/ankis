"use strict";
(() => {
  const KEY = "wl-audio-settings-v1";
  const defaults = {auto:true, lang:"en-GB", rate:0.85, effects:false};
  let config = {...defaults}, active = null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)||"null");
    if(saved && typeof saved === "object") {
      if(typeof saved.auto === "boolean") config.auto=saved.auto;
      if(["en-GB","en-US"].includes(saved.lang)) config.lang=saved.lang;
      if(Number.isFinite(saved.rate)&&saved.rate>=0.65&&saved.rate<=1.2) config.rate=saved.rate;
      if(typeof saved.effects === "boolean") config.effects=saved.effects;
    }
  } catch {}
  const supported=()=>!!window.speechSynthesis&&typeof window.SpeechSynthesisUtterance==="function";
  function clear(job) {
    clearTimeout(job.timer);
    if(job.u) job.u.onstart=job.u.onend=job.u.onerror=null;
  }
  function stop(owner) {
    if(!active || (owner && active.owner!==owner)) return;
    const job=active;active=null;clear(job);
    try { window.speechSynthesis.cancel(); } catch {}
  }
  function speak(text, opts={}) {
    const done=typeof opts.done==="function"?opts.done:()=>{};
    if(opts.auto&&!config.auto){done("disabled");return false;}
    if(!supported()||document.hidden||!String(text||"").trim()){done("unavailable");return false;}
    stop();
    const job={owner:opts.owner||"general",u:null,timer:0};active=job;
    const finish=(status)=>{
      if(active!==job)return;
      active=null;clear(job);
      if(status!=="ok")try{window.speechSynthesis.cancel()}catch{}
      done(status);
    };
    try {
      const u=new SpeechSynthesisUtterance(String(text).trim());job.u=u;
      u.lang=opts.lang||config.lang;u.rate=config.rate;
      const voices=window.speechSynthesis.getVoices?.()||[];
      const exact=voices.filter(v=>v.lang.toLowerCase()===u.lang.toLowerCase());
      // Prefer a local voice where the selected accent is available; never force a different language.
      const voice=exact.find(v=>v.localService)||exact[0];if(voice)u.voice=voice;
      u.onstart=()=>{if(active!==job)return;clearTimeout(job.timer);job.timer=setTimeout(()=>finish("timeout"),Math.min(30000,Math.max(3500,2200+String(text).length*240/config.rate)));};
      u.onend=()=>finish("ok");u.onerror=()=>finish("error");
      job.timer=setTimeout(()=>finish("timeout"),2200);
      window.speechSynthesis.speak(u);return true;
    } catch {finish("error");return false;}
  }
  function persist(){try{localStorage.setItem(KEY,JSON.stringify(config));return true}catch{return false}}
  const $=id=>document.getElementById(id);
  function paint(){
    $("wl-audio-auto").checked=config.auto;$("wl-audio-lang").value=config.lang;
    $("wl-audio-rate").value=String(config.rate);$("wl-audio-rate-value").textContent=config.rate.toFixed(2)+"×";
    $("wl-audio-effects").checked=config.effects;
    const b=$("sound");b.textContent="Âm báo khác: "+(config.effects?"bật":"tắt");b.setAttribute("aria-pressed",String(config.effects));
  }
  function change(patch){Object.assign(config,patch);const ok=persist();paint();$("wl-audio-status").textContent=ok?"":"Không lưu được tùy chọn trên thiết bị này.";}
  function init(){
    paint();$("wl-audio-auto").onchange=e=>change({auto:e.target.checked});
    $("wl-audio-lang").onchange=e=>change({lang:e.target.value});
    $("wl-audio-rate").oninput=e=>change({rate:Number(e.target.value)});
    $("wl-audio-effects").onchange=e=>change({effects:e.target.checked});
    $("wl-audio-test").onclick=()=>speak("Let's study English together.",{owner:"settings",done:s=>{$("wl-audio-status").textContent=s==="ok"?"Đã phát thử.":"Không phát được giọng đọc. Kiểm tra âm lượng và giọng đọc của thiết bị.";}});
  }
  // Section transitions cancel audio from the previous section. Game owns its own transition timer.
  window.WordLabAudio={speak,stop,isSpeaking:()=>!!active || !!window.speechSynthesis?.speaking,settings:()=>({...config}),toggleEffects:()=>change({effects:!config.effects}),init};
})();
