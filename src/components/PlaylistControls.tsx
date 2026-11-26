import { useState } from 'react'
import { ListMusic, Play, Plus, Save, Settings2, Shuffle, Trash2, X } from 'lucide-react'
import type { Playlist } from '../types'

export default function PlaylistControls({ playlist, onUpdate, onDelete, onAddSongs, onPlayAll, onShuffle }: {
  playlist: Playlist
  onUpdate: (updates: Pick<Playlist, 'name' | 'description'>) => void
  onDelete: () => void
  onAddSongs: () => void
  onPlayAll: () => void
  onShuffle: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(playlist.name)
  const [description, setDescription] = useState(playlist.description ?? '')

  function cancelEditing() {
    setName(playlist.name)
    setDescription(playlist.description ?? '')
    setEditing(false)
  }

  function saveSettings() {
    const trimmedName = name.trim()
    if (!trimmedName) return
    onUpdate({
      name: playlist.system ? playlist.name : trimmedName,
      description: description.trim(),
    })
    setEditing(false)
  }

  function openSettings() {
    setName(playlist.name)
    setDescription(playlist.description ?? '')
    setEditing(true)
  }

  return <section className="playlist-controls" aria-label={`${playlist.name} playlist`}>
    <div className="playlist-summary">
      <span className="playlist-cover" aria-hidden="true"><ListMusic size={23} strokeWidth={1.6} /></span>
      <div className="playlist-info">
        <b>{playlist.name}</b>
        {playlist.description && <p>{playlist.description}</p>}
        <small>{playlist.songIds.length} {playlist.songIds.length === 1 ? 'song' : 'songs'}</small>
      </div>
    </div>
    <div className="playlist-control-actions">
      <button className="button button-secondary" disabled={!playlist.songIds.length} onClick={onPlayAll}><Play size={15} /> Play all</button>
      <button className="button button-secondary" disabled={!playlist.songIds.length} onClick={onShuffle}><Shuffle size={15} /> Shuffle</button>
      <button className="button button-primary" onClick={onAddSongs}><Plus size={16} /> Add Song</button>
      <button className="button button-secondary" aria-expanded={editing} onClick={() => editing ? cancelEditing() : openSettings()}><Settings2 size={15} /> Playlist settings</button>
      {!playlist.system && <button className="icon-button playlist-delete" aria-label={`Delete ${playlist.name} playlist`} onClick={onDelete}><Trash2 size={17} /></button>}
    </div>
    {editing && <div className="playlist-settings-editor">
      <label className="field-label">Playlist name
        <input value={name} disabled={playlist.system} maxLength={100} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="field-label">Description
        <textarea value={description} maxLength={500} rows={2} placeholder="Add a short description" onChange={(event) => setDescription(event.target.value)} />
      </label>
      <div className="playlist-settings-actions">
        <button className="button button-secondary" onClick={cancelEditing}><X size={15} /> Cancel</button>
        <button className="button button-primary" disabled={!name.trim()} onClick={saveSettings}><Save size={15} /> Save changes</button>
      </div>
    </div>}
  </section>
}
