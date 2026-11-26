import { ArrowDown, ArrowUp, Check, Disc3, Heart, MoreHorizontal, Play } from 'lucide-react'
import type { MeloData, Song } from '../types'
import EmptyState from './EmptyState'

export default function SongList({ songs, data, onPlay, onToggle, playlistMenu, setPlaylistMenu, onPlaylistToggle, onEditSong, onDeleteSong, playlistId, onMove, compact = false }: {
  songs: Song[]
  data: MeloData
  onPlay: (song: Song) => void
  onToggle: (collection: 'favorites' | 'listenLater', songId: string) => void
  playlistMenu: string | null
  setPlaylistMenu: (id: string | null) => void
  onPlaylistToggle: (playlistId: string, songId: string) => void
  onEditSong: (song: Song) => void
  onDeleteSong: (song: Song) => void
  playlistId?: string
  onMove?: (playlistId: string, songId: string, direction: -1 | 1) => void
  compact?: boolean
}) {
  if (!songs.length) return <EmptyState title="No songs found" description="Try another search, or add a YouTube link to your library." />
  return <div className={`song-list ${compact ? 'song-list-compact' : ''}`}>
    {songs.map((song, index) => {
      const isFavorite = data.favorites.includes(song.id)
      const inLater = data.listenLater.includes(song.id)
      return <div className="song-row" key={song.id}>
        <button className="song-index" onClick={() => onPlay(song)} aria-label={`Play ${song.title}`}><span>{String(index + 1).padStart(2, '0')}</span><Play size={15} fill="currentColor" /></button>
        <button className="song-art" onClick={() => onPlay(song)} aria-label={`Play ${song.title}`}><img src={song.thumbnail} alt="" loading="lazy" /><span><Play size={16} fill="currentColor" /></span></button>
        <button className="song-title" onClick={() => onPlay(song)}><b>{song.title}</b><span>{song.artist}</span></button>
        {!compact && <span className="song-added">{new Date(song.addedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>}
        <div className="song-actions">
          {playlistId && onMove && <><button className="icon-button row-action" aria-label="Move up" onClick={() => onMove(playlistId, song.id, -1)}><ArrowUp size={15} /></button><button className="icon-button row-action" aria-label="Move down" onClick={() => onMove(playlistId, song.id, 1)}><ArrowDown size={15} /></button></>}
          <button className={`icon-button row-action ${isFavorite ? 'liked' : ''}`} aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'} onClick={() => onToggle('favorites', song.id)}><Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} /></button>
          <button className={`icon-button row-action ${inLater ? 'selected' : ''}`} aria-label={inLater ? 'Remove from Listen Later' : 'Save for later'} onClick={() => onToggle('listenLater', song.id)}><Disc3 size={16} /></button>
          <div className="playlist-action">
            <button className="icon-button row-action" aria-label="Add to playlist" onClick={() => setPlaylistMenu(playlistMenu === song.id ? null : song.id)}><MoreHorizontal size={18} /></button>
            {playlistMenu === song.id && <div className="playlist-popover">
              <button onClick={() => onEditSong(song)}>Edit song details</button>
              <button className="danger-text" onClick={() => onDeleteSong(song)}>Delete from library</button>
              <b>Add to playlist</b>
              {data.playlists.map((playlist) => <button key={playlist.id} onClick={() => onPlaylistToggle(playlist.id, song.id)}><span>{playlist.name}</span>{playlist.songIds.includes(song.id) && <Check size={15} />}</button>)}
              {!data.playlists.length && <small>Create a playlist first.</small>}
            </div>}
          </div>
        </div>
      </div>
    })}
  </div>
}
