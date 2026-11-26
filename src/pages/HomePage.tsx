import { ArrowLeft, ChevronRight, Disc3, Heart, ListMusic, Music2, Play, Plus } from 'lucide-react'
import type { MeloData, Section, Song } from '../types'
import SongList from '../components/SongList'

export default function HomePage({ data, onAdd, onPlay, onNavigate, onPlaylist, onToggle, playlistMenu, setPlaylistMenu, onPlaylistToggle, onEditSong, onDeleteSong }: {
  data: MeloData
  onAdd: () => void
  onPlay: (song: Song, queue?: Song[]) => void
  onNavigate: (section: Section) => void
  onPlaylist: (id: string) => void
  onToggle: (collection: 'favorites' | 'listenLater', songId: string) => void
  playlistMenu: string | null
  setPlaylistMenu: (id: string | null) => void
  onPlaylistToggle: (playlistId: string, songId: string) => void
  onEditSong: (song: Song) => void
  onDeleteSong: (song: Song) => void
}) {
  const recent = data.recentlyPlayed.map((id) => data.songs.find((song) => song.id === id)).filter((song): song is Song => Boolean(song))
  const added = [...data.songs].sort((a, b) => b.addedAt - a.addedAt).slice(0, 5)
  return <section className="home-page">
    <div className="hero-panel">
      <div className="hero-copy"><div className="eyebrow">YOUR PERSONAL MUSIC SPACE</div><h1>Have a<br /><span>peace.</span></h1><p>Keep every song you love, together in one place.</p>
        <button className="button button-primary" onClick={onAdd}><Plus size={17} /> Add a song</button>
      </div>
    </div>
    <div className="quick-stats">
      <button className="stat-card" onClick={() => onNavigate('My Playlists')}><span className="stat-icon mint"><ListMusic size={19} /></span><span><b>{data.playlists.length}</b><small>PLAYLISTS</small></span><ChevronRight size={16} /></button>
      <button className="stat-card" onClick={() => onNavigate('Favorites')}><span className="stat-icon pink"><Heart size={19} /></span><span><b>{data.favorites.length}</b><small>FAVORITES</small></span><ChevronRight size={16} /></button>
      <button className="stat-card" onClick={() => onNavigate('Listen Later')}><span className="stat-icon purple"><Disc3 size={19} /></span><span><b>{data.listenLater.length}</b><small>LISTEN LATER</small></span><ChevronRight size={16} /></button>
    </div>
    <section className="home-section">
      <div className="section-title-row"><div><div className="eyebrow">PICK UP WHERE YOU LEFT OFF</div><h2>Recently played</h2></div>{recent.length > 0 && <button className="text-button" onClick={() => onNavigate('My Playlists')}>Your library <ChevronRight size={15} /></button>}</div>
      {recent.length ? <SongList songs={recent.slice(0, 4)} data={data} onPlay={(song) => onPlay(song, recent)} onToggle={onToggle} playlistMenu={playlistMenu} setPlaylistMenu={setPlaylistMenu} onPlaylistToggle={onPlaylistToggle} onEditSong={onEditSong} onDeleteSong={onDeleteSong} compact /> :
        <div className="welcome-strip"><span className="welcome-art"><Music2 size={22} /></span><span><b>Your listening journey starts here</b><small>Add a YouTube link and your songs will show up here.</small></span><button onClick={onAdd}>Add first song <ArrowLeft size={15} /></button></div>}
    </section>
    <section className="home-section">
      <div className="section-title-row"><div><div className="eyebrow">MADE FOR YOUR MOMENTS</div><h2>Your playlists</h2></div><button className="text-button" onClick={() => onNavigate('My Playlists')}>See all <ChevronRight size={15} /></button></div>
      <div className="playlist-grid">
        {data.playlists.slice(0, 4).map((playlist) => <button key={playlist.id} className="playlist-card" onClick={() => onPlaylist(playlist.id)}>
          <span className="playlist-card-icon"><ListMusic size={19} strokeWidth={1.6} /></span><span className="playlist-card-title">{playlist.name}</span><small>{playlist.songIds.length} {playlist.songIds.length === 1 ? 'song' : 'songs'}</small><span className="playlist-card-play"><Play size={15} fill="currentColor" /></span>
        </button>)}
      </div>
    </section>
    <section className="home-section">
      <div className="section-title-row"><div><div className="eyebrow">FRESH IN YOUR LIBRARY</div><h2>Recently added</h2></div><button className="text-button" onClick={() => onNavigate('My Playlists')}>View library <ChevronRight size={15} /></button></div>
      {added.length ? <SongList songs={added} data={data} onPlay={(song) => onPlay(song, added)} onToggle={onToggle} playlistMenu={playlistMenu} setPlaylistMenu={setPlaylistMenu} onPlaylistToggle={onPlaylistToggle} onEditSong={onEditSong} onDeleteSong={onDeleteSong} compact /> :
        <div className="empty-inline">No songs saved yet. <button onClick={onAdd}>Add your first song <ChevronRight size={14} /></button></div>}
    </section>
  </section>
}
