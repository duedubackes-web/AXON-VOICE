'use strict';
const $=id=>document.getElementById(id);
const script=$('script'), status=$('status'), synth=window.speechSynthesis;
let voices=[];
function refresh(){voices=synth?synth.getVoices():[];$('voice').replaceChildren(...voices.map((v,i)=>new Option(v.name+' — '+v.lang,String(i))));}
if(synth){refresh();synth.addEventListener('voiceschanged',refresh);}
try{script.value=localStorage.getItem('axon-free-script')||'';}catch{}
$('speak').onclick=()=>{if(!synth||!script.value.trim()){status.textContent='Voz indisponível ou roteiro vazio.';return;}synth.cancel();const u=new SpeechSynthesisUtterance(script.value);u.voice=voices[Number($('voice').value)]||null;u.onerror=()=>status.textContent='Falha na leitura.';synth.speak(u);};
$('stop').onclick=()=>synth?.cancel();
$('save').onclick=()=>{try{localStorage.setItem('axon-free-script',script.value);status.textContent='Salvo neste navegador.';}catch{status.textContent='Não foi possível salvar.';}};
function download(name,body){const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('export').onclick=()=>download('axon-roteiro.txt',script.value);
function stamp(s){return new Date(s*1000).toISOString().slice(11,23).replace('.',',');}
$('srt').onclick=()=>{const words=script.value.trim().split(/\s+/).filter(Boolean);let t=0;const cues=[];for(let i=0;i<words.length;i+=8){const w=words.slice(i,i+8),end=t+Math.max(2,Math.ceil(w.length/2.5));cues.push([cues.length+1,stamp(t)+' --> '+stamp(end),w.join(' ')].join('\n'));t=end;}download('axon-estimado.srt',cues.join('\n\n'));status.textContent='Legendas estimadas; revise a sincronização.';};
