import { useState } from 'react';
import { audioManager } from '../game/AudioManager';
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
  const [showImport, setShowImport] = useState(false);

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
          <PixelButton label="X" variant="pink" className="px-2.5 py-1 text-xs" onClick={onClose} />
        </div>

        {/* Audio independiente */}
        <div className="mb-4 space-y-2.5">
          <div className="flex items-center justify-between border-2 border-[#24192e] bg-[#f2dfb8] p-2.5">
            <div>
              <p className="text-xs font-bold">MÚSICA CHIPTUNE</p>
              <p className="text-[10px] text-[#5c476b]">Melodías 16-bit de menú y carrera</p>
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

        {/* Guía rápida PWA */}
        <div className="border-2 border-[#24192e] bg-[#2a2042] p-2.5 text-[#fff6e0]">
          <p className="mb-1.5 text-[11px] font-bold text-[#ffca3a]">INSTALAR EN PANTALLA DE INICIO</p>
          <p className="mb-1 text-[10px] leading-relaxed">
            <strong className="text-[#19c3fb]">iPhone (Safari):</strong> Toca el botón Compartir y elige{' '}
            <em>Agregar a inicio</em>.
          </p>
          <p className="text-[10px] leading-relaxed">
            <strong className="text-[#58b847]">Android (Chrome):</strong> Toca el menú (3 puntos) y elige{' '}
            <em>Instalar aplicación</em>.
          </p>
        </div>
      </div>
    </div>
  );
}
