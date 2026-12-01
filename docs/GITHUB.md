# Como publicar no GitHub

## 1. Criar o repositório
1. Em github.com → **New repository**.
2. Nome sugerido: `vigia-recife` · Descrição: *Mapa preventivo de espaços públicos do Recife — projeto de extensão UNINASSAU (Equipe SolarTec)*.
3. **Não** marque "Add a README" (já existe). Clique em **Create repository**.
4. Em *About* → engrenagem, adicione os topics: `nodejs` `express` `postgresql` `leaflet` `javascript` `smart-city` `recife` `uninassau`.

## 2. Enviar o projeto
Instale o [Git](https://git-scm.com). Na pasta `vigia-recife` (a que contém `backend`, `frontend`…):
```bash
git init
git add .
git status                  # confira: o arquivo .env NÃO pode aparecer
git commit -m "feat: Vigia Recife - API, banco de dados e front-end integrados"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/vigia-recife.git
git push -u origin main
```

## 3. Cuidados
- **Nunca suba o `.env`** (senha do banco). O `.gitignore` já o bloqueia; só `.env.example` vai.
- `node_modules/` também fica de fora: quem baixar roda `npm install`.
- Se subir o `.env` por engano, troque a senha do banco.

## 4. Trabalho em equipe
- Adicione os colegas em **Settings → Collaborators**.
- Cada um cria uma branch (`git checkout -b feature/nome`), faz commit e abre um **Pull Request**.
- Mensagens de commit: `feat:` (novo), `fix:` (correção), `docs:` (documentação).

## 5. Para a entrega
- Cole o link do repositório no trabalho.
- Opcional: em **Releases**, crie a versão `v1.0 — Checkpoint 2` e anexe o `.zip`.
- Adicione prints das telas em `docs/img/` e referencie no README: `![Mapa](docs/img/mapa.png)`.
