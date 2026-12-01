# Roteiro de apresentação (≈ 6 minutos)

## Antes de apresentar (checklist)
- [ ] PostgreSQL ligado · `npm start` rodando · `http://localhost:3000` abre
- [ ] Internet funcionando (mapa) — ou use o celular como roteador
- [ ] Já logou uma vez e testou: cidadão **e** servidor
- [ ] `npm run db:reset` feito antes, para os dados começarem limpos
- [ ] Duas abas abertas: uma como cidadão, outra como servidor (janela anônima)
- [ ] Plano B: prints/vídeo de 1 min do sistema funcionando; protótipo do Figma aberto
- [ ] Zoom do navegador em 100–110% e notificações desligadas

## Sequência
| Tempo | Tela | O que falar / mostrar |
|---|---|---|
| 0:00 | **Início** | Problema: informação fragmentada, a cidade reage depois da ocorrência. Proposta: **antecipar problemas, proteger experiências**. |
| 0:40 | **Entrar** | Dois perfis: cidadão/turista e servidor. Mostre o login e o visitante. |
| 1:10 | **Mapa preventivo** | Semáforo por local. Busque "Jaqueira". Mostre o **Filtros** (prioridade). Dados vêm da API/PostgreSQL. |
| 2:00 | **Detalhe + Pulso** | Clique na Praça do Arsenal: índice e fatores. Abra o Pulso: o mesmo lugar muda ao longo do dia; atenção à noite. |
| 3:00 | **Quero evitar** | Local, hoje 21:00, perfil "Família com crianças" → recomendação personalizada. |
| 3:40 | **Comunicar problema** | Categoria Iluminação, local Praça Maciel Pinheiro, descrição, foto. Mostre o **protocolo**. |
| 4:30 | **Servidor** | Na outra aba: entrar como servidor, mostrar KPIs e mapa estratégico; a ocorrência recém-enviada aparece. Mude a situação para "Em análise" e acione a equipe numa área prioritária. |
| 5:30 | **Fechamento** | Tecnologias (Node, Express, PostgreSQL, Leaflet), banco com views/gatilhos/histórico, próxima etapa AV2: cálculo real do índice em Python, previsões, mais dados. |

## Perguntas prováveis
- **De onde vêm os dados?** Demonstrativos (`seed.sql`). Na AV2 virão de ocorrências, relatos e módulo de análise.
- **Como o índice é calculado?** Média ponderada de 7 fatores (ocorrências 25, iluminação 20, fluxo 15, infraestrutura 15, chamados 10, reincidência 10, eventos 5); faixas: ≥75 estável, 50–74 atenção, <50 prioridade.
- **E a segurança?** Senhas com bcrypt, login por token JWT, rotas do servidor protegidas por perfil.
- **Como o relato anônimo é tratado?** Ocorrência pode ser registrada sem login; o cidadão acompanha pelo protocolo.
- **E em emergência?** O sistema não substitui o 190; o formulário avisa isso.
- **Por que preventivo?** Cruza horário, fluxo, iluminação, infraestrutura e relatos para sinalizar risco *antes* da ocorrência.
