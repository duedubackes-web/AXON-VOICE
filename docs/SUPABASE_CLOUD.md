# AXON VOICE — base de nuvem Supabase

Esta pasta contém a primeira migração proposta para persistência multiusuário do AXON. **A migração ainda não foi aplicada a nenhum banco.**

## O que prepara

- Projetos por usuário.
- Metadados de arquivos privados, com direitos de uso declarados.
- Fila de renderização e chave de idempotência por usuário; o navegador só pode criar trabalhos na fila, e apenas o backend confiável pode atualizar o estado.
- Campanhas e revisões aprovadas.
- Bucket privado `axon-private`, com limite de 20 MiB por objeto e caminhos isolados por UUID do usuário.
- RLS em todas as tabelas públicas; cada usuário só acessa linhas cujo `owner_id` corresponde ao seu `auth.uid()`.

## Segurança

- O cliente deve usar somente uma chave publishable/anon e a sessão Auth do usuário.
- Nunca colocar `service_role`, secret key ou token de administração em HTML, JavaScript público, Workers variables expostas ao cliente ou repositório.
- O servidor deve validar a sessão e manter autorização por usuário; RLS é a última barreira de isolamento.
- A migração não cria usuários, não importa arquivos locais e não publica nada.
- Não há Stripe, billing, plano pago, IA paga ou fornecedor de voz/vídeo nesta etapa.

## Pré-condição para aplicar

A organização Supabase conectada está no plano Free, mas o projeto atualmente visível está `INACTIVE`. Antes de retomar ou aplicar a migração, confirme que o projeto `cbofgqeqdmscmhwfcikx` é realmente o banco do AXON VOICE. Retomar um projeto pausado o torna ativo e pode consumir cota de computação do plano Free. Não aplicar esta migração em projeto de outro produto.

## Aplicação e verificação

Depois da confirmação do projeto e da retomada pelo proprietário:

1. Conferir o nome, região, status e plano no Dashboard.
2. Aplicar a migração por Supabase CLI ou SQL Editor, após revisar o diff.
3. Conferir tabelas, índices, políticas RLS e bucket privado.
4. Executar testes de isolamento com dois usuários de teste: cada usuário deve ver, criar, atualizar e excluir apenas seus próprios registros/objetos.
5. Executar os Security Advisors e corrigir alertas antes de conectar a interface.

A tabela `axon_assets` guarda metadados; o binário fica no bucket privado. O aplicativo ainda precisa de uma camada de sincronização entre o estúdio atual, o Supabase Auth, a API e a fila de renderização. A migração isolada não transforma o renderizador local em um serviço de renderização na nuvem.
