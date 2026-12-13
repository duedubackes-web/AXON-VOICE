# AXON Local Intelligence — experimental
A branch adiciona um adaptador Piper e CLI independente; ainda não conecta a interface ou o servidor. Sem API paga. Requer Node 22+, Python com ambiente virtual, modelo ONNX e configuração correspondente, FFmpeg para MP3.
Em Endless OS, use um ambiente de desenvolvimento Toolbox compatível, sem modificar o sistema base. Dentro do ambiente, com Node e Python instalados:
```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install piper-tts
mkdir -p models
cd models
python -m piper.download_voices pt_BR-faber-medium
cd ..
export AXON_PIPER_PYTHON="$PWD/.venv/bin/python"
export AXON_PIPER_MODEL="$PWD/models/pt_BR-faber-medium.onnx"
node --test local-voice/engine.test.js
node local-voice/generate.js teste.wav "Bem-vindo ao AXON VOICE."
```
Verifique disponibilidade e licença do modelo antes do download/distribuição. Não inclua modelos, ambientes virtuais ou áudio no Git. Internet é necessária para instalação inicial. Não há garantia de desempenho sem conhecer o hardware.
## Próximos marcos
1. Validar síntese real e MP3 em Linux, verificar versão e licença do Piper e modelos.
2. Integrar API autenticada, fila limitada, cancelamento e interface de voz, sem caminhos de modelos fornecidos pelo cliente.
3. Instalador local e diagnóstico CPU/RAM/GPU; preservar modo privado.
4. Transcrição local, alinhamento de legendas, dicionário PT-BR, normalização de áudio.
5. Vídeo com mídia própria; geração neural opcional conforme hardware e licenças.
6. Testes de regressão antes de integrar a main. Nenhuma cobrança externa.
