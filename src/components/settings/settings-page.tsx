'use client';

import { useEffect, useRef, useState } from 'react';
import { fuiRepository } from '@/data/indexedDbRepo';
import { createLocalBackup, downloadBackupFile, restoreLocalBackup, type RestoreMode } from '@/data/backupService';
import { countBackupRecords, parseBackup, type FuiBackup } from '@/domain/backup';
import type { RetrospectiveConfig } from '@/domain/schemas';

type RetrospectiveToggle = 'showMonthlyChart' | 'showAverageRating' | 'showFavoriteGenre' | 'showSpending' | 'showArtists' | 'showCities' | 'showGoals';

const CURRENT_YEAR = new Date().getFullYear();
const DEFAULT_CONFIG: RetrospectiveConfig = {
  id: `retrospective-${CURRENT_YEAR}`,
  year: CURRENT_YEAR,
  coverFit: 'cover',
  coverFocus: 'center',
  showMonthlyChart: true,
  showAverageRating: true,
  showFavoriteGenre: true,
  showSpending: true,
  showArtists: true,
  showCities: true,
  showGoals: true,
  title: `Meu ${CURRENT_YEAR}`,
  intro: 'Uma coleção de lugares, encontros e histórias que merecem ser lembradas.',
  updatedAt: new Date().toISOString(),
};

export function SettingsPage() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [config, setConfig] = useState<RetrospectiveConfig>(DEFAULT_CONFIG);
  const [backup, setBackup] = useState<FuiBackup | null>(null);
  const [restoreMode, setRestoreMode] = useState<RestoreMode>('merge');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fuiRepository.get('retrospectiveConfigs', DEFAULT_CONFIG.id).then((saved) => {
      if (active && saved) setConfig({ ...DEFAULT_CONFIG, ...saved });
    }).catch(() => { if (active) setError('Não foi possível carregar as configurações.'); });
    return () => { active = false; };
  }, []);

  async function saveConfig() {
    setBusy(true); setMessage(''); setError('');
    try {
      const next = { ...config, updatedAt: new Date().toISOString() };
      await fuiRepository.put('retrospectiveConfigs', next);
      setConfig(next);
      setMessage('Configurações da retrospectiva salvas neste dispositivo.');
    } catch {
      setError('Não foi possível salvar as configurações.');
    } finally { setBusy(false); }
  }

  async function exportBackup() {
    setBusy(true); setMessage(''); setError('');
    try {
      const result = await createLocalBackup();
      downloadBackupFile(result);
      setMessage('Backup exportado. Guarde o arquivo em um local seguro.');
    } catch {
      setError('Não foi possível criar o backup. Verifique o espaço disponível e tente novamente.');
    } finally { setBusy(false); }
  }

  async function readBackup(file?: File) {
    setBackup(null); setMessage(''); setError('');
    if (!file) return;
    try {
      const parsed = parseBackup(JSON.parse(await file.text()));
      setBackup(parsed);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível ler este backup.');
    }
  }

  async function restoreBackup() {
    if (!backup) return;
    const confirmed = window.confirm(restoreMode === 'replace'
      ? 'A restauração completa substituirá os dados atuais. O backup do estado atual é recomendado antes de continuar. Deseja prosseguir?'
      : 'Deseja adicionar os registros do backup aos dados atuais? Registros com o mesmo ID serão atualizados.');
    if (!confirmed) return;
    setBusy(true); setMessage(''); setError('');
    try {
      const count = await restoreLocalBackup(backup, restoreMode);
      setMessage(`${count} registros restaurados com sucesso. Atualize a página para recarregar todas as telas.`);
      setBackup(null);
      if (fileInput.current) fileInput.current.value = '';
    } catch {
      setError('A restauração falhou. Os dados anteriores foram preservados sempre que possível.');
    } finally { setBusy(false); }
  }

  function toggle(key: RetrospectiveToggle, checked: boolean) {
    setConfig((current) => ({ ...current, [key]: checked }));
  }

  return <section className="settings-page">
    <div className="page-heading"><div><span className="eyebrow">PREFERÊNCIAS E SEGURANÇA</span><h1>Configurações<span>!</span></h1><p>Cuide das suas memórias e escolha como rever seu ano.</p></div></div>
    {error && <p className="settings-feedback is-error" role="alert">{error}</p>}
    {message && <p className="settings-feedback is-success" role="status">{message}</p>}

    <section className="settings-section">
      <div className="settings-section-heading"><div><span className="eyebrow">SEUS DADOS</span><h2>Backup e restauração</h2><p>Exporte uma cópia de todas as suas experiências para guardar ou transferir para outro dispositivo.</p></div></div>
      <div className="settings-action-row"><div><strong>Backup completo</strong><span>Inclui experiências, artistas, locais, metas, eventos e configurações. As imagens armazenadas no Fui! também são incluídas.</span></div><button className="primary-button" type="button" onClick={exportBackup} disabled={busy}>{busy ? 'Aguarde…' : 'Exportar backup'}</button></div>
      <div className="settings-restore"><label htmlFor="fui-backup-file">Restaurar de um arquivo JSON</label><input ref={fileInput} id="fui-backup-file" type="file" accept="application/json,.json" onChange={(event) => void readBackup(event.target.files?.[0])} />
        {backup && <div className="backup-preview"><strong>Backup válido · {new Date(backup.createdAt).toLocaleString('pt-BR')}</strong><span>{countBackupRecords(backup)} registros encontrados.</span><label htmlFor="restore-mode">Modo de restauração</label><select id="restore-mode" value={restoreMode} onChange={(event) => setRestoreMode(event.target.value as RestoreMode)}><option value="merge">Mesclar — mantém os dados atuais e atualiza IDs iguais</option><option value="replace">Substituir — troca todos os dados pelos do backup</option></select><button type="button" className="primary-button" onClick={restoreBackup} disabled={busy}>Restaurar dados</button></div>}
      </div>
      <p className="settings-note">O backup é processado localmente no navegador. Nenhum dado é enviado para um servidor. Recomendamos exportar um backup antes de trocar de dispositivo ou usar a restauração completa.</p>
    </section>

    <section className="settings-section">
      <div className="settings-section-heading"><div><span className="eyebrow">YEARBOOK</span><h2>Configurar retrospectiva</h2><p>Personalize a apresentação e escolha quais informações aparecem no seu resumo anual de {CURRENT_YEAR}.</p></div></div>
      <div className="settings-fields"><label>Título<input value={config.title ?? ''} maxLength={70} onChange={(event) => setConfig((current) => ({ ...current, title: event.target.value }))} /></label><label>Mensagem de abertura<textarea rows={3} maxLength={220} value={config.intro ?? ''} onChange={(event) => setConfig((current) => ({ ...current, intro: event.target.value }))} /></label></div>
      <div className="settings-check-grid">
        {([
          ['showMonthlyChart', 'Experiências por mês'], ['showAverageRating', 'Avaliação média'],
          ['showFavoriteGenre', 'Gênero em destaque'], ['showSpending', 'Gastos com ingressos'],
          ['showArtists', 'Artistas mais vistos'], ['showCities', 'Cidades visitadas'],
          ['showGoals', 'Metas concluídas'],
        ] as const).map(([key, label]) => <label key={key}><input type="checkbox" checked={Boolean(config[key])} onChange={(event) => toggle(key, event.target.checked)} /><span>{label}</span></label>)}
      </div>
      <button className="primary-button" type="button" onClick={saveConfig} disabled={busy}>Salvar retrospectiva</button>
    </section>

    <section className="settings-section">
      <div className="settings-section-heading"><div><span className="eyebrow">FUI! PLUS</span><h2>Plano e recursos</h2><p>O Fui! mantém seus recursos essenciais disponíveis sem exigir assinatura.</p></div><span className="settings-plan-pill">PLANO GRATUITO</span></div>
      <div className="settings-plan-grid"><div><strong>Incluído no gratuito</strong><ul><li>Cadastro e organização de experiências</li><li>Armazenamento local no dispositivo</li><li>Backup e restauração manual</li><li>Estatísticas e retrospectiva anual</li></ul></div><div><strong>Preparado para o Premium</strong><ul><li>Sincronização entre dispositivos</li><li>Temas e modelos de ingresso exclusivos</li><li>Armazenamento de mídia em alta resolução</li></ul><span className="settings-note">A assinatura e o pagamento ainda não estão disponíveis. Nenhum recurso pago é ativado por simulação.</span></div></div>
      <p className="settings-note">Limites e permissões são centralizados em <code>src/domain/entitlements.ts</code> e aplicados por <code>FeatureGate</code>. O plano exibido permanece gratuito até existir uma integração real de assinatura.</p>
    </section>
  </section>;
}
