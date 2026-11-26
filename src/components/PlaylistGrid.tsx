import { ListMusic, Play, Plus } from 'lucide-react'
import type { Playlist, Song } from '../types'

export default function PlaylistGrid({ playlists, songs, onSelect, onCreate }: {
  playlists: Playlist[]
  songs: Song[]
  onSelect: (id: string) => void
  onCreate: () => void
}) {
  return <div className="playlist-grid playlist-page-grid">
    {playlists.map((playlist) => <button key={playlist.id} className="playlist-card" onClick={() => onSelect(playlist.id)}>
      <span className="playlist-card-icon"><ListMusic size={19} strokeWidth={1.6} /></span><span className="playlist-card-title">{playlist.name}</span><small>{playlist.songIds.length} {playlist.songIds.length === 1 ? 'song' : 'songs'}</small><span className="playlist-card-play"><Play size={15} fill="currentColor" /></span>
      <span className="playlist-collage">{playlist.songIds.slice(0, 4).map((id) => songs.find((song) => song.id === id)).filter((song): song is Song => Boolean(song)).map((song) => <img key={song.id} src={song.thumbnail} alt="" />)}</span>
    </button>)}
    <button className="create-playlist-card" onClick={onCreate}><span><Plus size={20} /></span><b>Create a playlist</b><small>Curate the mood</small></button>
  </div>
}
