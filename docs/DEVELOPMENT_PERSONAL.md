# Desenvolvimento Pessoal no Ritmo

## Acesso e conteúdo

Conta do Adilson: **Mais → Desenvolvimento Pessoal**. No computador, a área também aparece na navegação lateral. A tela inicial do app continua sendo Início.

O conteúdo veio integralmente de PROJECT-LEARNING_PROMPT.md. A cópia didática está em `PROJECT-LEARNING_CONTENT.md`. A área contém quatro módulos na ordem original, 27 aulas, tabelas de exemplos, referências, reflexões autorais, quatro desafios de 30 dias, biblioteca, recuperação ativa, revisão semanal, diário, checklist por data, calendário e plano de 90 dias. Resumos, atividades e perguntas complementam aulas que não traziam esses campos explicitamente. Não há transcrição de podcasts nem cópias integrais dos livros recomendados.

O progresso total e por módulo usa apenas aulas explicitamente concluídas. Leitura, favoritos, dias decorridos, checklist, desafios e autoavaliação não entram nesse percentual. A conclusão pode ser desmarcada.

## Armazenamento e permissões

**Nenhuma migração de tabela ou SQL é necessária.** O campo opcional `development` é salvo no payload diário de `ritmo_days`, por meio da API autenticada e da função `ritmo_save_day` já existentes. Cada operação tem ID próprio, data e conteúdo. Campos e atividades anteriores não são substituídos.

Favoritos, anotações, conclusão, ponto de leitura, diário, revisões e checklist usam esse mesmo armazenamento. Os backups do Ritmo passam a incluir esses registros. Cada lançamento é guardado na data da operação; a data de referência de um diário ou checklist pode ser anterior. O usuário continua vendo a confirmação do salvamento online existente.

O servidor recusa lançamentos de desenvolvimento vindos de outra conta e mantém o filtro por usuário autenticado. IDs de módulos e aulas são estáveis. A integração protege o campo de estudos contra gravações de abas antigas que ainda não o conhecem. Operações de aparelhos diferentes são combinadas por ID, sem apagar o histórico. Se houver alterações concorrentes do mesmo campo, a visão usa o evento de data/hora mais recente; as versões continuam preservadas no histórico.

## Arquivos principais

- `ritmo/development-content.js`: conteúdo estruturado e hash do arquivo de origem.
- `ritmo/development-core.js`: validação, progresso, calendário e reconstrução do histórico.
- `ritmo/development.js` e `ritmo/development.css`: interface responsiva e acessível.
- `ritmo/app.js`, `ritmo/cloud.js`, `ritmo/tracker.js`, `ritmo/index.html`: navegação, sincronização e backup existentes.
- `lib/ritmo.cjs`: validação e proteção dos registros no servidor.
- `tests/development.cjs`: integridade, cálculos, permissões e fluxos de uso.

## Executar e testar

Não há nova dependência ou variável de ambiente. Execute na raiz do repositório:

```bash
node --test tests/development.cjs
node --check ritmo/development.js
node --check ritmo/development-core.js
```

Os testes do Ritmo podem ser executados com os arquivos de `tests/`. O teste separado do álbum de Natal depende de um jsdom em caminho externo, ausente neste checkout; ele não integra a validação desta entrega.

O deploy segue o fluxo existente do Chave Verde. Em produção, conferir os casos: abrir a área na conta do Adilson; concluir e desmarcar uma aula; salvar anotação e favorito; escrever um diário em data escolhida; marcar um checklist; recarregar e verificar os registros; testar revisão e plano; confirmar que a conta da Leonarda não tem essa área. Use dados fictícios apenas em ambiente de teste; não gere progresso artificial na conta de produção.

## Referências e limites

Em 19/12/2026, foi possível abrir e conferir a página do episódio indicado do Huberman Lab. Os outros cinco links indicados não puderam ser confirmados pela ferramenta de consulta; a biblioteca preserva seus endereços e informa a pendência, sem afirmar disponibilidade. Abrir uma página não equivale a revisar integralmente seu conteúdo científico, filosófico ou religioso.

Os desafios organizam a prática; não prometem transformação em prazo fixo. Autoavaliações não geram diagnósticos nem nota de valor pessoal. A nota editorial completa do material está disponível em todas as telas da área.

A verificação responsiva em navegador não substitui testes em aparelhos físicos nem publicação nas lojas. Não foram criadas notificações externas, automações de mensagens ou novas integrações.
