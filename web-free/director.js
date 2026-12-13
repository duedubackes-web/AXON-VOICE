'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const out=$('directorStatus'),cmd=$('directorCommand');
  const say=message=>{out.textContent=message;};
  const go=id=>$(id).scrollIntoView({behavior:'smooth',block:'center'});
  const run=(id,message)=>{
    const control=$(id);
    if(!control)return say('Esta ferramenta não está disponível nesta versão.');
    go(id);
    if(control.disabled)return say('A ferramenta ainda não está pronta. Confira os campos e tente novamente.');
    control.click();
    say(message);
  };
  $('directorRun').addEventListener('click',()=>{
    const raw=cmd.value.trim();
    const t=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    if(!t)return say('Digite ou fale um comando.');
    if(/adicionar cena|nova cena|incluir cena/.test(t))return run('sceneAdd','Solicitei a inclusão de uma cena editável.');
    if(/exportar storyboard|exportar plano de producao/.test(t))return run('sceneExport','Solicitei a exportação do storyboard. Confira o status da ferramenta.');
    if(/criar storyboard|montar storyboard|dividir em cenas/.test(t))return run('sceneBuild','Solicitei a montagem do storyboard a partir do roteiro.');
    if(/preparar publicacao|montar legenda|criar descricao/.test(t))return run('prepare','Solicitei a preparação de título e descrição. Revise o rascunho.');
    if(/exportar pacote social|exportar rascunho social/.test(t))return run('manifest','Solicitei a exportação do rascunho social.');
    if(/ouvir roteiro|ler roteiro|iniciar narracao/.test(t))return run('speak','Solicitei a leitura do roteiro com a voz pt-BR disponível no navegador.');
    if(/parar voz|parar audio|interromper narracao/.test(t))return run('stop','Leitura interrompida.');
    if(/salvar projeto|salvar roteiro/.test(t))return run('save','Solicitei o salvamento local do roteiro neste navegador.');
    if(/exportar roteiro|baixar roteiro/.test(t))return run('export','Solicitei a exportação do roteiro em TXT.');
    if(/exportar legenda|gerar srt|legenda srt/.test(t))return run('srt','Solicitei a exportação de legendas estimadas em SRT.');
    if(/backup|fazer copia do projeto/.test(t))return run('backupProject','Solicitei a exportação do backup textual do projeto.');
    if(/criar roteiro|montar roteiro|gerar roteiro/.test(t))return run('plan','Solicitei a criação de uma estrutura de roteiro a partir do tema.');
    if(/gerar video|renderizar video|exportar video/.test(t))return run('render','Solicitei a renderização local. Aguarde a mensagem do editor; é necessário ter roteiro e mídia válidos.');
    if(/publicar|poste|postar/.test(t)){go('network');return say('Área de distribuição aberta. O envio automático ainda não está conectado; revise e publique pelo serviço oficial.');}
    if(/imagem|foto/.test(t)){go('image');return say('Importe uma imagem própria ou licenciada. A geração de imagens por IA ainda não está conectada.');}
    if(/video|editor/.test(t)){go('render');return say('Editor de vídeo aberto. Adicione uma imagem, roteiro e, se desejar, uma narração; depois solicite Gerar vídeo.');}
    if(/narracao|audio|voz/.test(t)){go('voice');return say('Estúdio de voz aberto. A leitura usa as vozes pt-BR instaladas no navegador.');}
    if(/roteiro/.test(t)){go('topic');return say('Editor de roteiro aberto. Informe um tema e escolha Criar estrutura de roteiro.');}
    say('Comando não reconhecido. Tente: criar roteiro, montar storyboard, adicionar cena, ouvir roteiro, gerar vídeo, preparar publicação ou exportar.');
  });
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  $('directorMic').disabled=!Recognition;
  if(Recognition){
    $('directorMic').addEventListener('click',()=>{
      const rec=new Recognition();
      rec.lang='pt-BR';rec.interimResults=false;rec.maxAlternatives=1;
      $('directorMic').disabled=true;
      rec.onresult=e=>{cmd.value=e.results[0][0].transcript;say('Comando reconhecido. Revise e clique em Executar comando.');};
      rec.onerror=()=>say('Não foi possível reconhecer a fala. Digite o comando.');
      rec.onend=()=>{$('directorMic').disabled=false;};
      try{rec.start();say('Ouvindo em português brasileiro…');}
      catch{$('directorMic').disabled=false;say('Microfone indisponível.');}
    });
  }else say('Reconhecimento de voz indisponível neste navegador. Use comandos por texto.');
})();