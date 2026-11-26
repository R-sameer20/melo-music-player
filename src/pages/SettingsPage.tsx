import { Album, ChevronRight, CircleHelp, Download, SlidersHorizontal, Upload } from 'lucide-react'
import type { MeloData } from '../types'
import type { ThemePreference } from '../services/theme'

export default function SettingsPage({ data, theme, onThemeChange, onWakeLock, wakeLockActive, onExport, onImport, onReset, toast }: {
  data: MeloData
  theme: ThemePreference
  onThemeChange: (theme: ThemePreference) => void
  onWakeLock: (enabled: boolean) => Promise<void>
  wakeLockActive: boolean
  onExport: () => void
  onImport: (file?: File) => void
  onReset: () => void
  toast: (message: string) => void
}) {
  return <section className="settings-page"><div className="eyebrow">MAKE MELO YOURS</div><h1>Settings</h1><p className="page-subtitle">Your library is stored locally on this device.</p>
    <div className="settings-card"><div className="settings-card-heading"><span className="setting-icon"><SlidersHorizontal size={17} /></span><div><b>Playback & display</b><small>Optional browser features</small></div></div>
      <div className="setting-row theme-setting-row"><div><b>Appearance</b><small>Choose how MELO looks on this device</small></div><label className="theme-select-label"><span className="sr-only">Theme</span><select value={theme} onChange={(event) => onThemeChange(event.target.value === 'light' || event.target.value === 'dark' ? event.target.value : 'system')}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label></div>
      <div className="setting-row"><div><b>Keep screen awake</b><small>Best effort only. This does not guarantee background audio.</small></div><button role="switch" aria-checked={wakeLockActive} className={`toggle ${wakeLockActive ? 'on' : ''}`} onClick={() => void onWakeLock(!wakeLockActive)}><span /></button></div>
    </div>
    <div className="settings-card"><div className="settings-card-heading"><span className="setting-icon"><Album size={17} /></span><div><b>Library backup</b><small>Export or restore your MELO data as JSON</small></div></div>
      <div className="backup-actions"><button className="button button-secondary" onClick={onExport}><Download size={16} /> Export library</button><label className="button button-secondary upload-button"><Upload size={16} /> Import backup<input type="file" accept="application/json,.json" onChange={(event) => { onImport(event.target.files?.[0]); event.currentTarget.value = '' }} /></label></div>
    </div>
    <div className="settings-card"><div className="settings-card-heading"><span className="setting-icon"><CircleHelp size={17} /></span><div><b>About playback</b><small>How YouTube and browser playback works</small></div></div>
      <p className="settings-explainer">MELO uses YouTube’s official embedded player. Videos may show ads, be unavailable for embedding, or stop when your browser or operating system restricts background playback. Screen Wake Lock does not guarantee background audio. Saved titles and playlists remain available offline; video playback requires an internet connection.</p>
    </div>
    <div className="settings-card install-card"><div className="settings-card-heading"><span className="setting-icon"><Download size={17} /></span><div><b>Install MELO</b><small>Keep your library close at hand</small></div></div><p className="settings-explainer">On Brave for Android, open the browser menu (⋮) and choose <b>Install app</b> or <b>Add to Home screen</b>. Installation is available when MELO is served over HTTPS.</p><button className="text-button" onClick={() => toast('On Brave for Android, use the ⋮ menu and choose Install app or Add to Home screen.')}>Show install instructions <ChevronRight size={15} /></button></div>
    <button className="reset-button" onClick={onReset}>Reset library</button>
    <p className="settings-footnote">MELO · Local library schema v{data.version} · No account required</p>
  </section>
}
