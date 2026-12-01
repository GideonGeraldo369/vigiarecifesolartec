# Guia de uso do site

## 1. Subir o sistema
1. Abra o **PostgreSQL** (serviço ligado).
2. No terminal: `cd backend` e `npm start`.
3. Aguarde as mensagens `Vigia Recife em http://localhost:3000` e `Banco de dados conectado.`
4. Abra **http://localhost:3000** no navegador (precisa de internet para o mapa).

## 2. Navegação
O botão verde flutuante **"☰ 8 telas"** (canto superior direito) abre a lista de telas e pode ser **arrastado** para qualquer posição.

## 3. Como usar — Cidadão / turista
| Tela | O que fazer |
|---|---|
| **Início** | Clique em **Começar agora**. |
| **Entrar / Criar conta** | Escolha a aba **Entrar** (`ana@email.com` / `123456`) ou **Criar conta** (nome, e-mail, telefone opcional, senha e confirmação). Também dá para **Continuar como visitante**. |
| **Mapa preventivo** | Mapa **ao vivo**: os índices atualizam sozinhos a cada 15 s e sua posição aparece em tempo real (ponto azul). **Busque qualquer lugar do Recife** (rua, bairro, praça, shopping), ou toque em qualquer ponto do mapa. Botões: ◎ minha localização · ➤ seguir minha posição · 📌 marcar onde estou (se o GPS falhar) · ⇅ ordenar por prioridade. Ao escolher um lugar, o cartão mostra a distância, o índice da área monitorada mais próxima e **Traçar rota** (a pé, bicicleta ou carro). |
| **Detalhe do local** | Veja o índice, fluxo, iluminação, infraestrutura e ocorrências. **Ver pulso completo** abre o gráfico. |
| **Pulso do Recife** | Barras por hora do dia, com horário de atenção e melhor janela. |
| **Quero evitar** | Escolha o local, a data, o horário e o perfil. Clique em **Gerar recomendação**. |
| **Comunicar problema** | Escolha a categoria, o local (ou 📍 para usar sua localização), descreva, adicione foto (opcional) e **Enviar ocorrência**. Guarde o **protocolo** exibido. |

## 4. Como usar — Servidor público
1. Em **Entrar**, escolha a aba **Servidor público** e use `marina@sesec.pe.gov.br` / `123456`.
2. A **Visão geral** mostra o índice da cidade, os contadores, o mapa e as áreas prioritárias.
3. Clique em uma **área prioritária** para **acionar a equipe** (cria uma ação preventiva).
4. Em **Ocorrências recentes**, troque a situação (Recebida → Em análise → Equipe acionada → Resolvida). O histórico fica registrado no banco.
5. Dica: envie uma ocorrência como cidadão e atualize o painel para ver ela chegar.

## 5. Localização no celular
O navegador só libera o GPS em **https** ou em **localhost**. Para testar no celular, use um túnel https (ex.: ngrok) ou publique o site; se abrir por `http://IP-do-PC:3000` o GPS será bloqueado (use o botão 📌).

## 6. Problemas comuns
| Mensagem / sintoma | Causa e solução |
|---|---|
| `password authentication failed` | Senha errada no `DATABASE_URL` do arquivo `.env`. |
| `database "vigia_recife" does not exist` | Rode `createdb -U postgres vigia_recife`. |
| `ECONNREFUSED 5432` | PostgreSQL desligado. Inicie o serviço. |
| `EADDRINUSE :3000` | Porta ocupada. Troque `PORT` no `.env` ou feche o outro programa. |
| "Não foi possível conectar à API" no site | O `npm start` não está rodando ou você abriu o `index.html` direto. Acesse por `http://localhost:3000`. |
| Mapa cinza/sem fundo | Sem internet (tiles do OpenStreetMap). |
| Login servidor falha | Use a aba **Servidor público** e rode `npm run db:setup` de novo. |
| Quer recomeçar do zero | `npm run db:reset`. |
| Busca de lugares sem resultado / rota em linha reta | Sem internet ou serviço gratuito (OpenStreetMap/Nominatim) ocupado. Tente novamente em instantes. |
| Botão ◎ não acha você | Permissão de localização negada. Libere no cadeado do navegador ou use 📌. |
