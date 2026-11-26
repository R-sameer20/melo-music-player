import { ChevronRight, ListMusic, Play, Plus } from 'lucide-react'
import type { Playlist, Song } from '../types'

export default function PlaylistGrid({ playlists, songs, onSelect, onCreate, showCreate = true, indicator = 'play' }: {
  playlists: Playlist[]
  songs: Song[]
  onSelect: (id: string) => void
  onCreate: () => void
  showCreate?: boolean
  indicator?: 'play' | 'open'
}) {
  return <div className="playlist-grid playlist-page-grid">
    {playlists.map((playlist) => <button key={playlist.id} type="button" className="playlist-card" onClick={() => onSelect(playlist.id)}>
      <span className="playlist-card-icon"><ListMusic size={19} strokeWidth={1.6} aria-hidden="true" /></span><span className="playlist-card-title">{playlist.name}</span><small>{playlist.songIds.length} {playlist.songIds.length === 1 ? 'song' : 'songs'}</small><span className="playlist-card-play" aria-hidden="true">{indicator === 'open' ? <ChevronRight size={16} /> : <Play size={15} fill="currentColor" />}</span>
      <span className="playlist-collage" aria-hidden="true">{playlist.songIds.slice(0, 4).map((id) => songs.find((song) => song.id === id)).filter((song): song is Song => Boolean(song)).map((song) => <img key={song.id} src={song.thumbnail} alt="" width={32} height={23} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.hidden = true }} />)}</span>
    </button>)}
    {showCreate && <button className="create-playlist-card" type="button" onClick={onCreate}><span><Plus size={20} aria-hidden="true" /></span><b>Create a playlist</b><small>Curate the mood</small></button>}
  </div>
}
