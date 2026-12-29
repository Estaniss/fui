# Fui!

Aplicação web local-first para colecionar memórias de shows, festivais e experiências culturais.

## Stack

- Next.js App Router + React + TypeScript
- Tailwind CSS v4 e tokens semânticos em CSS variables
- IndexedDB com fallback em memória
- Canvas para compressão de imagens e exportação PNG

## Requisitos

- Node.js 20.9 ou superior
- npm 10 ou superior

## Desenvolvimento

```bash
npm install
npm run dev
```

## Validação

```bash
npm run typecheck
npm run test
npm run lint
npm run build
```

## Arquitetura local-first

As telas dependem do contrato `FuiRepository`, não diretamente do IndexedDB. `IndexedDbRepository` usa IndexedDB quando disponível e muda para armazenamento em memória caso o acesso falhe. O fallback em memória preserva a experiência na sessão atual, mas não é persistente após recarregar a página.

A interface `SyncAdapter` começa com `LocalSyncAdapter`. O adaptador `CloudSyncAdapter` é somente uma fronteira arquitetural e falha explicitamente até que autenticação e backend sejam implementados.

## Fase 1

Inclui identidade visual, shell responsivo, tema, tipos de domínio, regras de entitlements, cálculos de domínio, repositório local-first, adaptador de sincronização, compressão de imagens e base de exportação PNG.

## Fase 4

Inclui perfis e gerenciamento de artistas, histórico de shows por artista, links externos e galeria de fotos por experiência. As imagens são comprimidas no navegador e armazenadas como referências inline no IndexedDB, sem serviço externo.


## Fase 5

Inclui gestão local de metas culturais (categoria, data desejada, conclusão e exclusão), agenda cronológica com shows, eventos e metas datadas, além de filtros para experiências próximas e anteriores. Os dados continuam no repositório local-first (IndexedDB, com fallback em memória).

## Fase 6

Inclui estatísticas anuais calculadas a partir dos registros locais: experiências por mês, avaliações, ingressos e valores informados, artistas, gêneros, cidades e metas concluídas. A rota `/retrospective/[year]` apresenta uma retrospectiva anual e permite exportar uma arte PNG para compartilhar. Nenhum dado é enviado para serviços externos.
