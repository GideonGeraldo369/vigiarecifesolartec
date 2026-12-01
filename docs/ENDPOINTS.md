# Endpoints da API

Base: `http://localhost:3000/api` · Rotas de servidor exigem `Authorization: Bearer <token>`.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | /health | público | Confere API e banco |
| GET | /catalogos | público | Categorias, perfis de passeio, tipos de local, semáforo |
| POST | /auth/registrar | público | `{nome,email,senha,telefone?}` cria conta de cidadão |
| POST | /auth/login | público | `{email,senha,perfil:'cidadao'\|'servidor'}` → token |
| POST | /auth/visitante | público | Token de visitante (2 h) |
| GET | /auth/me | logado | Dados do token |
| GET | /locais?busca=&ordem=prioridade | público | Marcadores do Mapa Preventivo (`vw_mapa_preventivo`) |
| GET | /locais/proximo?lat=&lng=&limite= | público | Local mais próximo (`fn_local_mais_proximo`) |
| GET | /locais/:id | público | Detalhe + fatores do índice atual |
| GET | /locais/:id/pulso?dia=0..6 | público | Pulso do Recife por hora, janelas de atenção e melhor janela |
| POST | /recomendacao | público | `{local_id,data,horario,perfil}` → grava em `consultas_recomendacao` |
| POST | /ocorrencias | público | `{categoria,descricao,local_id \| latitude+longitude,foto?}` → protocolo |
| GET | /ocorrencias/protocolo/:protocolo | público | Acompanhar relato (com histórico) |
| GET | /ocorrencias?situacao=&limite= | servidor | Lista de ocorrências |
| PATCH | /ocorrencias/:id/situacao | servidor | `{situacao,comentario?}` (gatilho registra o histórico) |
| GET | /painel/resumo | servidor | Contadores (`vw_painel_servidor`) + índice geral |
| GET | /painel/prioridades | servidor | Onde agir primeiro (`vw_prioridade_atuacao`) |
| GET | /painel/alertas | servidor | Alertas abertos |
| GET | /painel/acoes | servidor | Ações preventivas |
| POST | /painel/acoes | servidor | `{local_id,titulo?,categoria?,prioridade?}` aciona equipe |
| PATCH | /painel/acoes/:id | servidor | `{situacao,resultado?}` |

Situações de ocorrência: `recebida`, `em_analise`, `encaminhada`, `resolvida`, `descartada`.
