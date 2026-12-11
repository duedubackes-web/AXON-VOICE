'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const list=$('sceneList');
  let scenes=[];
  const shots=['Plano geral','Plano médio','Close-up','Plano detalhe'];
  const MAX_SCENES=50, MAX_SECONDS=180;
  const total=()=>scenes.reduce((n,s)=>n+s.seconds,0);
  function status(message){$('sceneStatus').textContent=message;}
  function makeField(label,value,onInput,kind='text'){
    const wrap=document.createElement('label');
    wrap.textContent=label;
    const input=kind==='number'?document.createElement('input'):document.createElement('textarea');
    if(kind==='number'){input.type='number';input.min='1';input.max=String(MAX_SECONDS);input.step='1';}
    else {input.rows=2;input.maxLength=2000;}
    input.value=value;
    input.addEventListener('input',()=>onInput(input.value));
    wrap.append(input);
    return wrap;
  }
  function draw(){
    list.replaceChildren();
    scenes.forEach((scene,index)=>{
      const box=document.createElement('fieldset');
      const legend=document.createElement('legend');
      legend.textContent='Cena '+(index+1);
      box.append(legend);
      box.append(makeField('Duração (segundos)',scene.seconds,value=>{
        const seconds=Number(value);
        if(Number.isInteger(seconds)&&seconds>=1&&seconds<=MAX_SECONDS){
          scene.seconds=seconds;
          status(scenes.length+' cenas · '+total()+' segundos planejados.');
        }
      },'number'));
      for(const [key,label] of [['narration','Narração'],['visual','Direção visual'],['shot','Enquadramento']]){
        box.append(makeField(label,scene[key],value=>{scene[key]=value;}));
      }
      const remove=document.createElement('button');
      remove.type='button';remove.textContent='Remover cena';
      remove.addEventListener('click',()=>{scenes.splice(index,1);draw();});
      box.append(remove);
      list.append(box);
    });
    $('sceneExport').disabled=!scenes.length;
    $('sceneAdd').disabled=scenes.length>=MAX_SCENES;
    status(scenes.length+' cenas · '+total()+' segundos planejados. Plano editável; não gera vídeo.');
  }
  $('sceneBuild').addEventListener('click',()=>{
    const words=$('script').value.trim().split(/\s+/).filter(Boolean);
    if(!words.length)return status('Preencha o roteiro primeiro.');
    if(words.length>600)return status('Use até 600 palavras por storyboard.');
    if(scenes.length&&!confirm('Substituir storyboard atual?'))return;
    scenes=[];
    for(let i=0;i<words.length;i+=12){
      const narration=words.slice(i,i+12).join(' ');
      scenes.push({
        seconds:Math.max(2,Math.ceil(words.slice(i,i+12).length/2.5)),
        narration,
        visual:'Defina o cenário e a ação para: '+narration,
        shot:shots[scenes.length%shots.length]
      });
    }
    draw();
  });
  $('sceneAdd').addEventListener('click',()=>{
    if(scenes.length>=MAX_SCENES)return status('Limite de 50 cenas atingido.');
    scenes.push({seconds:5,narration:'',visual:'Descreva a ação e o cenário.',shot:shots[scenes.length%shots.length]});
    draw();
  });
  $('sceneExport').addEventListener('click',()=>{
    if(!scenes.length)return status('Adicione ao menos uma cena.');
    if(scenes.some(s=>!s.narration.trim()||!s.visual.trim()||!s.shot.trim()))return status('Preencha narração, direção visual e enquadramento em todas as cenas.');
    if(total()>MAX_SECONDS)return status('O storyboard ultrapassa 180 segundos. Reduza as durações.');
    const payload={schemaVersion:1,kind:'axon-storyboard',locale:'pt-BR',aspectRatio:'9:16',totalSeconds:total(),scenes};
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='axon-storyboard.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status('Plano de produção exportado: '+scenes.length+' cenas, '+total()+' segundos.');
  });
  draw();
})();