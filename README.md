# 🛡 Vigia Recife — Mapa Preventivo de Espaços Públicos

> **Antecipar problemas. Proteger experiências.**
> Plataforma web que reúne informações sobre praças, parques, orlas e pontos turísticos do Recife em um **Mapa Preventivo**, com o **Índice Preventivo** e o **Pulso do Recife**.

Projeto de Intervenção (Disciplina de Extensão) · **UNINASSAU** · Análise e Desenvolvimento de Sistemas · Turma 2NA · Disciplina *Desenvolvimento de Aplicações para Internet* · **Equipe SolarTec**

## O problema
Situações de iluminação, infraestrutura, aglomeração e conflitos afetam a segurança e a experiência de quem usa os espaços públicos, mas a informação é fragmentada e só se age depois que a ocorrência acontece. O Vigia Recife organiza esses dados para uma atuação **preventiva**.

## Funcionalidades
| Perfil | O que faz |
|---|---|
| **Cidadão / turista** | Cria conta ou entra · mapa ao vivo com sua localização, busca de qualquer lugar do Recife e rota · índice de cada local · vê o Pulso hora a hora · recebe recomendação personalizada ("Quero evitar") · comunica problemas com foto e recebe protocolo |
| **Servidor público** | Painel com índice geral, regiões prioritárias/em atenção/estáveis · mapa estratégico · áreas que pedem ação · acompanha ocorrências e muda a situação · aciona equipes preventivas |

**Índice Preventivo (0–100):** média ponderada de 7 fatores (ocorrências 25, iluminação 20, fluxo 15, infraestrutura 15, chamados 10, reincidência 10, eventos 5).
Semáforo: 🟢 Estável ≥ 75 · 🟡 Atenção 50–74 · 🔴 Prioridade < 50.

## Tecnologias
HTML5, CSS3 e JavaScript · Leaflet + OpenStreetMap (busca Nominatim, rotas OSM) · Node.js + Express · PostgreSQL · JWT + bcrypt

## Estrutura do repositório
```
vigia-recife/
├── backend/     API Node.js/Express (rotas, middleware, scripts) — também serve o site
├── database/    schema.sql (estrutura completa) · seed.sql (dados demonstrativos)
├── frontend/    index.html · css/style.css · js/app.js
├── docs/        ENDPOINTS.md · GUIA_DE_USO.md · APRESENTACAO.md · GITHUB.md
└── README.md
```

## Como executar
Requisitos: **Node.js 18+** e **PostgreSQL 12+**.
```bash
# 1. criar o banco
createdb -U postgres vigia_recife

# 2. configurar e instalar
cd backend
cp .env.example .env        # (Windows: copy .env.example .env) e ajuste a senha em DATABASE_URL
npm install

# 3. criar tabelas, dados demonstrativos e contas de teste
npm run db:setup

# 4. iniciar
npm start
```
Abra **http://localhost:3000**. Para apagar tudo e recomeçar: `npm run db:reset`.

**Contas de teste** (senha `123456`): `ana@email.com` (cidadão) · `marina@sesec.pe.gov.br` (servidor).

## Documentação
- [Guia de uso do site](docs/GUIA_DE_USO.md)
- [Endpoints da API](docs/ENDPOINTS.md)
- [Roteiro de apresentação](docs/APRESENTACAO.md)
- [Como publicar no GitHub](docs/GITHUB.md)

## Observações
- Os dados de `database/seed.sql` são **demonstrativos**; `schema.sql` não contém dados fictícios.
- O índice é simulado nesta etapa. O cálculo real e a previsão ficam para a **AV2** (módulo de análise em Python).

## Equipe SolarTec
Gideon Geraldo da Silva · Miguel Fonseca Alves Santos · Juan Pablo Riquelme da Silva · Gabriel Felipe de França Wanderley · Gilson José Pereira da Silva
