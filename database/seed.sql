-- =====================================================================
-- VIGIA RECIFE · DADOS DEMONSTRATIVOS (opcional)
-- Carga fictícia para demonstrar o protótipo. Rode depois do schema.sql.
-- Contas de teste são criadas por: npm run db:setup (backend)
-- =====================================================================
BEGIN;

INSERT INTO orgaos (sigla, nome) VALUES
  ('SESEC',  'Secretaria de Segurança Cidadã'),
  ('EMLURB', 'Autarquia de Manutenção e Limpeza Urbana');

UPDATE categorias_ocorrencia SET orgao_id = (SELECT id FROM orgaos WHERE sigla = 'SESEC')
 WHERE codigo IN ('seguranca', 'aglomeracao');
UPDATE categorias_ocorrencia SET orgao_id = (SELECT id FROM orgaos WHERE sigla = 'EMLURB')
 WHERE codigo IN ('iluminacao', 'limpeza', 'infraestrutura', 'outro');

INSERT INTO equipes (orgao_id, nome, descricao)
SELECT id, 'Equipe Preventiva Centro', 'Ações preventivas nas regiões centrais' FROM orgaos WHERE sigla = 'SESEC';
INSERT INTO equipes (orgao_id, nome, descricao)
SELECT id, 'Equipe de Iluminação e Manutenção', 'Reparos de iluminação e infraestrutura' FROM orgaos WHERE sigla = 'EMLURB';

INSERT INTO regioes (nome, rpa) VALUES
  ('Recife Antigo', 1), ('Boa Vista', 1), ('Santo Amaro', 1), ('São José', 1),
  ('Graças', 3), ('Jaqueira', 3), ('Casa Forte', 3), ('Boa Viagem', 6);

INSERT INTO locais (regiao_id, tipo_local_id, nome, latitude, longitude)
SELECT r.id, t.id, v.nome, v.lat, v.lng
  FROM (VALUES
    ('Recife Antigo', 'praca',           'Praça do Arsenal',      -8.0634, -34.8706),
    ('Graças',        'parque',          'Parque das Graças',     -8.0383, -34.8996),
    ('Jaqueira',      'parque',          'Parque da Jaqueira',    -8.0376, -34.9049),
    ('Casa Forte',    'parque',          'Parque de Casa Forte',  -8.0346, -34.9160),
    ('Boa Vista',     'praca',           'Praça Maciel Pinheiro', -8.0587, -34.8858),
    ('Boa Viagem',    'orla',            'Orla de Boa Viagem',    -8.1185, -34.8995),
    ('São José',      'ponto_turistico', 'Mercado de São José',   -8.0644, -34.8794),
    ('Santo Amaro',   'praca',           'Praça Chora Menino',    -8.0507, -34.8806)
  ) AS v(regiao, tipo, nome, lat, lng)
  JOIN regioes r ON r.nome = v.regiao
  JOIN tipos_local t ON t.codigo = v.tipo;

-- Índice atual de cada local; a nota é calculada pela média ponderada dos fatores.
INSERT INTO indices_preventivos (local_id, referencia_em, nota, origem)
SELECT id, now() - interval '5 minutes', 0, 'simulado' FROM locais;

-- Níveis (1 a 3) na ordem dos fatores: fluxo, iluminação, infraestrutura,
-- ocorrências, chamados, eventos, reincidência.
INSERT INTO indice_fatores (indice_id, fator_id, nota, nivel)
SELECT ip.id, f.id, CASE u.nivel WHEN 1 THEN 35 WHEN 2 THEN 65 ELSE 92 END, u.nivel
  FROM (VALUES
    ('Praça do Arsenal',      ARRAY[2,3,2,3,3,3,3]),
    ('Parque das Graças',     ARRAY[3,2,2,2,2,3,3]),
    ('Parque da Jaqueira',    ARRAY[2,3,3,3,3,3,3]),
    ('Parque de Casa Forte',  ARRAY[3,2,2,2,2,3,2]),
    ('Praça Maciel Pinheiro', ARRAY[1,1,1,1,1,3,1]),
    ('Orla de Boa Viagem',    ARRAY[3,2,2,2,2,2,2]),
    ('Mercado de São José',   ARRAY[3,2,2,2,1,1,2]),
    ('Praça Chora Menino',    ARRAY[1,1,2,1,1,3,1])
  ) AS v(nome, niveis)
  JOIN locais l ON l.nome = v.nome
  JOIN indices_preventivos ip ON ip.local_id = l.id
  CROSS JOIN LATERAL unnest(v.niveis) WITH ORDINALITY AS u(nivel, ord)
  JOIN fatores f ON f.ordem = u.ord;

UPDATE indices_preventivos SET nota = fn_nota_ponderada(id);

-- Pulso do Recife: curva típica do dia, deslocada pela nota atual de cada local.
INSERT INTO pulso_horario (local_id, dia_semana, hora, nota, amostras, fonte, atencao_recomendada)
SELECT l.id, d, h.hora, x.n, 30, 'simulado', x.n < 60
  FROM locais l
  JOIN vw_indice_atual ia ON ia.local_id = l.id
  CROSS JOIN generate_series(0, 6) AS d
  CROSS JOIN (VALUES (8,78),(10,84),(12,89),(14,91),(16,86),(18,82),(20,68),(22,42)) AS h(hora, base)
  CROSS JOIN LATERAL (SELECT GREATEST(10, LEAST(98, h.base + ia.nota - 86)) AS n) x;

INSERT INTO ocorrencias (local_id, categoria_id, orgao_id, descricao, gravidade, situacao)
SELECT l.id, c.id, c.orgao_id, v.descricao, v.gravidade, v.situacao
  FROM (VALUES
    ('Praça Maciel Pinheiro', 'iluminacao',     'Postes apagados no trecho da Rua da Aurora.',       2, 'em_analise'),
    ('Praça Chora Menino',    'infraestrutura', 'Calçada quebrada perto do ponto de ônibus.',        2, 'encaminhada'),
    ('Mercado de São José',   'aglomeracao',    'Aglomeração na saída do mercado no fim da tarde.',  1, 'recebida'),
    ('Praça Maciel Pinheiro', 'seguranca',      'Relatos de furtos no fim da noite.',                3, 'recebida')
  ) AS v(local_nome, categoria, descricao, gravidade, situacao)
  JOIN locais l ON l.nome = v.local_nome
  JOIN categorias_ocorrencia c ON c.codigo = v.categoria;

INSERT INTO alertas (local_id, status_codigo, titulo, descricao, recomendacao, janela_inicio, janela_fim, origem, confianca)
SELECT l.id, v.status, v.titulo, v.descricao, v.recomendacao,
       date_trunc('day', now()) + interval '21 hours', date_trunc('day', now()) + interval '23 hours', 'ia', 0.82
  FROM (VALUES
    ('Praça Maciel Pinheiro', 'prioridade', 'Queda do índice à noite',       'Iluminação ruim e relatos recentes de furtos.', 'Reforçar iluminação e ronda entre 21h e 23h.'),
    ('Praça Chora Menino',    'prioridade', 'Reincidência de infraestrutura', 'Problemas repetidos de calçada e iluminação.',  'Programar manutenção preventiva.'),
    ('Orla de Boa Viagem',    'atencao',    'Fluxo alto no fim do dia',       'Concentração de pessoas ao entardecer.',       'Acompanhar a movimentação.')
  ) AS v(local_nome, status, titulo, descricao, recomendacao)
  JOIN locais l ON l.nome = v.local_nome;

COMMIT;
