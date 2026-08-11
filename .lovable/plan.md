# Nº RPC no Kanban/Arquivo, comentários direcionados e cargo Supervisor SENAI — Consultoria

## 1. Nº RPC visível no processo
- No card do Kanban: quando o contrato já tiver o Nº RPC preenchido, exibir um selo compacto "RPC 12345" junto ao valor. Cards sem RPC seguem iguais.
- Na capa do processo (cabeçalho do modal de detalhe): mostrar o Nº RPC ao lado do CNPJ, com botão de copiar.
- Na página Arquivo: exibir o Nº RPC em cada item da lista (a busca por RPC já funciona), facilitando a consulta do processo arquivado.

## 2. Comentários com destinatários selecionáveis (por pessoa)
- No campo "Observações (Comentários)" do resumo do processo, incluir um seletor de pessoas com busca.
- A lista traz apenas responsáveis ativos com WhatsApp cadastrado e ligados à casa do processo (SESI Educação, SESI Saúde, SENAI, REDE), inferida pela entidade do contrato e pela função do responsável; o Agente PJ e o Supervisor do próprio processo aparecem no topo.
- Se nada for marcado: mantém-se exatamente a rota automática atual (Backoffice da entidade + Agente PJ + Supervisor).
- Se houver marcação: a notificação vai somente para as pessoas marcadas (o autor nunca recebe cópia).
- Os destinatários escolhidos ficam registrados no comentário e aparecem no histórico como "Direcionado a: ...".

## 3. Novo cargo e nova subdivisão SENAI
- Criar a função **Supervisor SENAI — Consultoria**, disponível no cadastro de responsáveis e em Editar Conta.
- Adicionar **Consultoria** às subdivisões do SENAI, junto a Cursos Técnicos, Qualificação Profissional e Aprendizagem.
- Incluir o novo cargo nas matrizes de permissões por etapa e de notificações, com as mesmas permissões dos demais supervisores SENAI (inclusive lançamento de visitas e etapa Supervisor).
- Rotear notificações de SENAI para esse supervisor quando a subdivisão do contrato for Consultoria.

## Detalhes técnicos
- Migrações: novo valor no enum `funcao_responsavel` ("Supervisor SENAI — Consultoria"); nova coluna `destinatarios` (uuid[]) em `contrato_comentarios`; linhas em `etapa_cargo_permissoes` e `notificacao_permissoes` para o novo cargo (entidade SENAI, rotas `padrao` e `crm_direto`); registro da subdivisão Consultoria em `unit_subdivisions` para SENAI.
- Frontend: `KanbanCard.tsx` (selo RPC), `ContratoDetailHeader.tsx` (RPC na capa), `Arquivo.tsx` (RPC na lista), `ContratoDetailResumo.tsx` + `useContratoComentarios.ts` (seletor e envio dos destinatários), `types/contracts.ts` (função e subdivisão), `lib/permissions.ts` e `useUserRole.ts` (flags do novo supervisor).
- Edge function `enviar-whatsapp`: no tipo `comentario`, quando houver destinatários explícitos, resolver os números desses responsáveis e ignorar a rota automática; caso contrário manter o comportamento atual, com a regra de turno/fila inalterada.