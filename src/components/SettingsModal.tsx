import { useState } from 'react';
import { audioManager } from '../game/AudioManager';
import { usePwaInstall } from '../services/pwaInstall';
import { exportSaveJson, importSaveJson, type SaveDataV1 } from '../services/storage';
import { PixelButton } from './PixelButton';

interface SettingsModalProps {
  save: SaveDataV1;
  onClose: () => void;
  onUpdateSettings: (musicEnabled: boolean, sfxEnabled: boolean) => void;
  onImportSave: (imported: SaveDataV1) => void;
}

export function SettingsModal({
  save,
  onClose,
  onUpdateSettings,
  onImportSave,
}: SettingsModalProps) {
  const [backupText, setBackupText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [installMsg, setInstallMsg] = useState('');
  const [showImport, setShowImport] = useState(false);
  const { canInstall, isInstalled, isSecureContext, triggerInstall } = usePwaInstall();

  const handleInstallClick = async () => {
    const res = await triggerInstall();
    if (res === 'accepted') {
      audioManager.playUnlock();
      setInstallMsg('¡Instalando SubwayLoki en tu pantalla de inicio!');
    } else if (res === 'dismissed') {
      setInstallMsg('Puedes instalarla cuando quieras desde este botón o el menú de Chrome.');
    }
  };

  const handleExport = async () => {
    const json = exportSaveJson(save);
    setBackupText(json);
    setShowImport(true);
    try {
      await navigator.clipboard.writeText(json);
      setStatusMsg('¡Respaldo copiado al portapapeles!');
    } catch {
      setStatusMsg('Copia el texto JSON de abajo para guardar tu progreso.');
    }
  };

  const handleImport = () => {
    try {
      const parsed = importSaveJson(backupText.trim());
      audioManager.setSettings(parsed.settings.musicEnabled, parsed.settings.sfxEnabled);
      onImportSave(parsed);
      audioManager.playUnlock();
      setStatusMsg('¡Progreso restaurado con éxito!');
      setShowImport(false);
    } catch {
      setStatusMsg('Error: el JSON no es válido.');
    }
  };

  const handleToggleSfx = () => {
    const nextSfx = !save.settings.sfxEnabled;
    audioManager.setSettings(save.settings.musicEnabled, nextSfx);
    if (nextSfx) audioManager.playClick();
    onUpdateSettings(save.settings.musicEnabled, nextSfx);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#140e22]/85 p-4">
      <div className="pixel-panel pixel-scroll max-h-[88dvh] w-full max-w-[400px] p-4">
        <div className="mb-3 flex items-center justify-between border-b-[3px] border-[#24192e] pb-2">
          <h2 className="font-pixel-title text-xs text-[#24192e]">AJUSTES</h2>
          <PixelButton
            label="X"
            variant="pink"
            className="min-h-[40px] min-w-[40px] px-2.5 py-1 text-xs"
            onClick={onClose}
          />
        </div>

        {/* Audio independiente */}
        <div className="mb-4 space-y-2.5">
          <div className="flex items-center justify-between border-2 border-[#24192e] bg-[#f2dfb8] p-2.5">
            <div>
              <p className="text-xs font-bold">MÚSICA 8-BIT</p>
              <p className="text-[10px] text-[#5c476b]">Vibra K-pop 8-bit suave de menú y carrera</p>
            </div>
            <PixelButton
              label={save.settings.musicEnabled ? 'ON' : 'OFF'}
              variant={save.settings.musicEnabled ? 'green' : 'dark'}
              className="min-w-[64px] px-3 py-1.5 text-xs"
              onClick={() => onUpdateSettings(!save.settings.musicEnabled, save.settings.sfxEnabled)}
            />
          </div>

          <div className="flex items-center justify-between border-2 border-[#24192e] bg-[#f2dfb8] p-2.5">
            <div>
              <p className="text-xs font-bold">EFECTOS (SFX)</p>
              <p className="text-[10px] text-[#5c476b]">Saltos, huellitas y ladridos de Loki</p>
            </div>
            <PixelButton
              silent
              label={save.settings.sfxEnabled ? 'ON' : 'OFF'}
              variant={save.settings.sfxEnabled ? 'green' : 'dark'}
              className="min-w-[64px] px-3 py-1.5 text-xs"
              onClick={handleToggleSfx}
            />
          </div>
        </div>

        {/* Respaldo JSON */}
        <div className="mb-4 border-2 border-[#24192e] bg-[#f2dfb8] p-2.5">
          <p className="mb-1 text-xs font-bold">RESPALDO LOCAL (SIN CUENTA)</p>
          <p className="mb-2.5 text-[10px] text-[#5c476b]">
            Tu progreso se guarda en este celular. Puedes exportarlo o pasarlo a otro teléfono.
          </p>
          <div className="flex gap-2">
            <PixelButton label="EXPORTAR" variant="cyan" className="flex-1 py-1.5 text-[11px]" onClick={handleExport} />
            <PixelButton
              label="IMPORTAR"
              variant="gold"
              className="flex-1 py-1.5 text-[11px]"
              onClick={() => {
                setShowImport(true);
                setBackupText('');
                setStatusMsg('Pega tu JSON de respaldo y pulsa Restaurar.');
              }}
            />
          </div>

          {showImport && (
            <div className="mt-2.5 space-y-2">
              <textarea
                value={backupText}
                onChange={(e) => setBackupText(e.target.value)}
                rows={4}
                placeholder='{"version":1,...}'
                className="w-full border-2 border-[#24192e] bg-[#fff6e0] p-2 font-mono text-[10px] text-[#24192e]"
              />
              <PixelButton
                label="RESTAURAR RESPALDO"
                variant="orange"
                className="w-full py-1.5 text-[11px]"
                onClick={handleImport}
              />
            </div>
          )}
          {statusMsg && <p className="mt-2 text-[10px] font-bold text-[#2b6cb0]">{statusMsg}</p>}
        </div>

        {/* Guía rápida PWA + Botón nativo (Solo Android Chrome) */}
        <div className="border-2 border-[#24192e] bg-[#2a2042] p-2.5 text-[#fff6e0] shadow-[inset_0_2px_0_#94a3b8]">
          <p className="mb-1.5 text-[11px] font-bold text-[#fda4af]">INSTALAR EN PANTALLA DE INICIO</p>

          {isInstalled ? (
            <div className="mb-2 border-2 border-[#24192e] bg-[#58b847] px-2.5 py-1.5 text-center text-[10px] font-bold text-[#24192e]">
              ✓ SUBWAYLOKI YA ESTÁ INSTALADA
            </div>
          ) : canInstall ? (
            <div className="mb-2.5">
              <PixelButton
                label="INSTALAR SUBWAYLOKI"
                variant="pink"
                className="animate-pixel-cta w-full py-2 text-[11px]"
                onClick={handleInstallClick}
              />
            </div>
          ) : null}

          {installMsg && (
            <p className="mb-2 text-[10px] font-bold text-[#e2e8f0]">{installMsg}</p>
          )}

          <p className="mb-1.5 text-[10px] font-bold text-[#e2e8f0]">Android (Chrome):</p>
          <ol className="list-decimal space-y-1 pl-4 text-[10px] leading-relaxed text-[#fff6e0]/95">
            <li>Toca el menú de los tres puntos (⋮) arriba a la derecha.</li>
            <li>
              Selecciona <strong>&quot;Instalar aplicación&quot;</strong> o{' '}
              <strong>&quot;Añadir a pantalla de inicio&quot;</strong>.
            </li>
            <li>¡Listo! Abre SubwayLoki desde tu inicio a pantalla completa.</li>
          </ol>

          {!isSecureContext && (
            <p className="mt-2 border-t border-[#94a3b8]/30 pt-1.5 text-[9px] text-[#cbd5e1]">
              Nota: Chrome requiere abrir el enlace seguro (HTTPS) para activar la instalación nativa.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
