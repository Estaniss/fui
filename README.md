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

## Fases 1 a 6

Incluem identidade visual e shell, domínio e armazenamento local-first, cadastro de experiências e artistas, galerias, eventos, metas, agenda, estatísticas anuais e retrospectiva compartilhável.

## Fase 7

Inclui exportação e restauração de backup JSON versionado, validação antes da importação, modos de mesclagem e substituição, configurações locais da retrospectiva e a base central de permissões gratuitas/Premium. Os backups incluem referências de mídia inline e são processados no navegador, sem envio a servidor. A integração de assinatura/pagamento não está ativa; o plano permanece gratuito até existir validação real de entitlement.
