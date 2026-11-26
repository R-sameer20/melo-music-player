import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check, ChevronRight, CircleHelp, Disc3, Heart, Home, ListMusic, LoaderCircle, Menu, Music2,
  Plus, Search, Settings, Sparkles, X,
} from 'lucide-react'
import { isValidArtworkUrl, parseLibraryBackup, saveLibrary } from './services/storage'
import { addSongToLibrary, deleteSongFromLibrary, ensureYouTubeSearchSong, toggleSongCollection, updateSongInLibrary } from './services/library'
import { getNextSongId } from './services/queue'
import { addSongToPlaylist, createPlaylistRecord, movePlaylistSong, togglePlaylistSong as togglePlaylistMembership } from './services/playlists'
import { useMediaSession } from './hooks/useMediaSession'
import { useWakeLock } from './hooks/useWakeLock'
import { useLibrary } from './hooks/useLibrary'
import { createId } from './utils/id'
import { createInitialData } from './types'
import { parseYouTubeUrl } from './services/youtubeUrl'
import { fetchYouTubeMetadata } from './services/youtubeMetadata'
import { applyTheme, getThemePreference, saveThemePreference, type ThemePreference } from './services/theme'
import type { YouTubePlayer } from './components/YouTubeFrame'
import PersistentPlayer, { type PlayerDisplayState } from './components/PersistentPlayer'
import EmptyState from './components/EmptyState'
import SongList from './components/SongList'
import PlaylistGrid from './components/PlaylistGrid'
import PlaylistControls from './components/PlaylistControls'
import PlaylistAddSongModal from './components/PlaylistAddSongModal'
import YouTubeSearchPanel from './components/YouTubeSearchPanel'
import HomePage from './pages/HomePage'
import SettingsPage from './pages/SettingsPage'
import type { MeloData, Section, Song, YouTubeSearchResult } from './types'
import './App.css'

const sections: { name: Section; icon: typeof Home }[] = [
  { name: 'Home', icon: Home },
  { name: 'Search', icon: Search },
  { name: 'My Playlists', icon: ListMusic },
  { name: 'Favorites', icon: Heart },
  { name: 'Listen Later', icon: Disc3 },
]

function App() {
  const { data, setData, canSave, warning, allowSaving } = useLibrary()
  const [section, setSection] = useState<Section>('Home')
  const [activePlaylist, setActivePlaylist] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState<'add' | 'edit' | 'playlist' | null>(null)
  const [editingSongId, setEditingSongId] = useState<string | null>(null)
  const [url, setUrl] = useState('')
  const [draftSong, setDraftSong] = useState<{ videoId: string; title: string; artist: string; thumbnail: string } | null>(null)
  const [metadataError, setMetadataError] = useState('')
  const [formError, setFormError] = useState('')
  const [loadingMetadata, setLoadingMetadata] = useState(false)
  const [playlistName, setPlaylistName] = useState('')
  const [nowPlayingId, setNowPlayingId] = useState<string | null>(() =>
    data.currentSongId && data.songs.some((song) => song.id === data.currentSongId) ? data.currentSongId : null,
  )
  const [playerStatus, setPlayerStatus] = useState('Ready')
  const [isPlaying, setIsPlaying] = useState(false)
  const [playerDisplayState, setPlayerDisplayState] = useState<PlayerDisplayState>('expanded')
  const [queue, setQueue] = useState<string[]>(() => data.queue)
  const [shuffle, setShuffle] = useState(() => data.playbackPreferences.shuffle)
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>(() => data.playbackPreferences.repeat)
  const [volume, setVolume] = useState(() => data.playbackPreferences.volume)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [playlistMenu, setPlaylistMenu] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, setTheme] = useState<ThemePreference>(getThemePreference)
  const [playlistDescription, setPlaylistDescription] = useState('')
  const [addSongsPlaylistId, setAddSongsPlaylistId] = useState<string | null>(null)
  const wakeLock = useWakeLock(setToast)
  const playerRef = useRef<YouTubePlayer | null>(null)
  const pendingHiddenStateRef = useRef<Extract<PlayerDisplayState, 'floating-audio' | 'edge-hidden'> | null>(null)
  const advanceRef = useRef<(direction: 1 | -1) => void>(() => {})
  const pendingSearchSongs = useRef(new Map<string, Song>())

  useEffect(() => {
    if (!canSave) return
    const savedQueue = queue.filter((id) => data.songs.some((song) => song.id === id))
    try {
      saveLibrary({
        ...data,
        queue: savedQueue,
        currentSongId: nowPlayingId,
        playbackPreferences: { shuffle, repeat, volume },
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save your library.'
      window.setTimeout(() => setToast(message), 0)
    }
  }, [canSave, data, queue, nowPlayingId, shuffle, repeat, volume])

  useEffect(() => {
    const updateConnectivity = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateConnectivity)
    window.addEventListener('offline', updateConnectivity)
    return () => {
      window.removeEventListener('online', updateConnectivity)
      window.removeEventListener('offline', updateConnectivity)
    }
  }, [])

  useEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    const preference = window.matchMedia('(prefers-color-scheme: dark)')
    const updateSystemTheme = () => applyTheme('system')
    preference.addEventListener('change', updateSystemTheme)
    return () => preference.removeEventListener('change', updateSystemTheme)
  }, [theme])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSection('Search')
        setActivePlaylist(null)
        setQuery('')
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const currentSong = data.songs.find((song) => song.id === nowPlayingId) ?? null
  const currentPlaylist = data.playlists.find((playlist) => playlist.id === activePlaylist)
  const addSongsPlaylist = data.playlists.find((playlist) => playlist.id === addSongsPlaylistId) ?? null
  const reportPlayerStatus = useCallback((status: string) => {
    setPlayerStatus(status)
    if (status === 'Paused' && pendingHiddenStateRef.current) {
      setPlayerDisplayState(pendingHiddenStateRef.current)
      pendingHiddenStateRef.current = null
      setIsPlaying(false)
    }
    if (/could not|couldn't|did not load|trouble playing|unavailable|invalid|declined to embed/i.test(status)) setToast(status)
  }, [])
  useMediaSession(currentSong, {
    play: () => {
      if (playerDisplayState === 'floating-audio' || playerDisplayState === 'edge-hidden') {
        setPlayerDisplayState('floating-video')
        setIsPlaying(true)
      } else {
        playerRef.current?.playVideo()
        setIsPlaying(true)
      }
    },
    pause: () => { playerRef.current?.pauseVideo(); setIsPlaying(false) },
    next: () => advanceRef.current(1),
    previous: () => advanceRef.current(-1),
  })

  const visibleSongs = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    let result = data.songs
    if (section === 'Favorites') result = result.filter((song) => data.favorites.includes(song.id))
    else if (section === 'Listen Later') result = result.filter((song) => data.listenLater.includes(song.id))
    else if (currentPlaylist) result = result.filter((song) => currentPlaylist.songIds.includes(song.id))
    else if (section === 'Search' && normalized) {
      const matchingPlaylists = data.playlists.filter((playlist) => playlist.name.toLowerCase().includes(normalized))
      const playlistSongIds = new Set(matchingPlaylists.flatMap((playlist) => playlist.songIds))
      result = result.filter((song) => `${song.title} ${song.artist}`.toLowerCase().includes(normalized) || playlistSongIds.has(song.id))
    }
    if (currentPlaylist) return currentPlaylist.songIds.map((id) => result.find((song) => song.id === id)).filter((song): song is Song => Boolean(song))
    return [...result].sort((a, b) => b.addedAt - a.addedAt)
  }, [data, section, query, currentPlaylist])

  const updateData = (updater: (value: MeloData) => MeloData) => setData((value) => updater(value))

  useEffect(() => {
    for (const videoId of pendingSearchSongs.current.keys()) {
      if (data.songs.some((song) => song.videoId === videoId)) pendingSearchSongs.current.delete(videoId)
    }
  }, [data.songs])

  const advance = useCallback((direction: 1 | -1) => {
    const next = getNextSongId({
      queue,
      songIds: data.songs.map((song) => song.id),
      currentSongId: nowPlayingId,
      direction,
      shuffle,
      repeat,
    })
    if (!next) {
      setIsPlaying(false)
      return
    }
    if (playerDisplayState === 'floating-audio' || playerDisplayState === 'edge-hidden') {
      setPlayerDisplayState('floating-video')
    }
    setNowPlayingId(next)
    setIsPlaying(true)
    setData((value) => ({ ...value, recentlyPlayed: [next, ...value.recentlyPlayed.filter((id) => id !== next)].slice(0, 30) }))
  }, [queue, data.songs, nowPlayingId, shuffle, repeat, setData, playerDisplayState])

  useEffect(() => { advanceRef.current = advance }, [advance])

  function playSong(song: Song, inQueue = visibleSongs) {
    const restoreBeforePlay = playerDisplayState === 'floating-audio' || playerDisplayState === 'edge-hidden'
    pendingHiddenStateRef.current = null
    if (restoreBeforePlay) setPlayerDisplayState('floating-video')
    const ids = inQueue.map((item) => item.id)
    setQueue(ids.includes(song.id) ? ids : [song.id, ...ids])
    if (nowPlayingId === song.id && !restoreBeforePlay) playerRef.current?.playVideo()
    else if (nowPlayingId !== song.id) setNowPlayingId(song.id)
    setIsPlaying(true)
    setPlayerStatus('Loading')
    updateData((value) => ({
      ...value,
      songs: value.songs.map((item) => item.id === song.id ? { ...item, lastPlayedAt: Date.now() } : item),
      recentlyPlayed: [song.id, ...value.recentlyPlayed.filter((id) => id !== song.id)].slice(0, 30),
    }))
  }

  async function prepareSong() {
    setFormError('')
    setMetadataError('')
    setLoadingMetadata(true)
    try {
      const videoId = parseYouTubeUrl(url)
      if (data.songs.some((song) => song.videoId === videoId)) {
        setFormError('This video is already in your library.')
        return
      }
      try {
        const metadata = await fetchYouTubeMetadata(videoId)
        setDraftSong({ videoId, ...metadata })
      } catch {
        setDraftSong({ videoId, title: '', artist: '', thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` })
        setMetadataError('Could not fetch video details. Add the title and artist manually; embedding may still be restricted.')
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Check the YouTube URL and try again.')
    } finally {
      setLoadingMetadata(false)
    }
  }

  function saveSong() {
    if (!draftSong) return
    if (!draftSong.title.trim() || !draftSong.artist.trim()) {
      setFormError('Add a title and artist before saving.')
      return
    }
    const thumbnail = draftSong.thumbnail.trim()
    if (!isValidArtworkUrl(thumbnail)) {
      setFormError('Artwork must be a valid HTTPS image URL.')
      return
    }
    try {
      if (editingSongId) {
        setData(updateSongInLibrary(data, editingSongId, {
          title: draftSong.title.trim(),
          artist: draftSong.artist.trim(),
          thumbnail,
        }))
      } else {
        const song: Song = {
          ...draftSong,
          id: createId(),
          title: draftSong.title.trim(),
          artist: draftSong.artist.trim(),
          thumbnail,
          addedAt: Date.now(),
        }
        setData(addSongToLibrary(data, song))
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this song.')
      return
    }
    setModal(null)
    setDraftSong(null)
    setEditingSongId(null)
    setUrl('')
    setToast(editingSongId ? 'Song details updated' : 'Added to your library')
  }

  function createPlaylist() {
    const name = playlistName.trim()
    if (!name) return
    if (data.playlists.some((playlist) => playlist.name.toLowerCase() === name.toLowerCase())) {
      setFormError('A playlist with that name already exists.')
      return
    }
    const playlist = createPlaylistRecord(name, data.playlists.length, playlistDescription)
    updateData((value) => ({ ...value, playlists: [...value.playlists, playlist] }))
    setPlaylistName('')
    setPlaylistDescription('')
    setFormError('')
    setModal(null)
    setToast('Playlist created')
  }

  function toggleCollection(collection: 'favorites' | 'listenLater', songId: string) {
    updateData((value) => toggleSongCollection(value, collection, songId))
  }

  function getOrSaveSearchSong(result: YouTubeSearchResult): { song: Song; added: boolean } | null {
    if (!canSave) {
      setToast(warning ?? 'Library storage is unavailable, so this result cannot be saved.')
      return null
    }
    const existing = data.songs.find((song) => song.videoId === result.videoId)
    if (existing) return { song: existing, added: false }
    const pending = pendingSearchSongs.current.get(result.videoId)
    if (pending) return { song: pending, added: false }
    const saved = ensureYouTubeSearchSong(data, result, createId(), Date.now())
    const song = saved.song
    pendingSearchSongs.current.set(result.videoId, song)
    setData((value) => ensureYouTubeSearchSong(value, result, song.id, song.addedAt).data)
    return saved
  }

  function saveSearchResult(result: YouTubeSearchResult) {
    const saved = getOrSaveSearchSong(result)
    if (!saved) return
    const { added } = saved
    setToast(added ? 'Added to your library' : 'This video is already in your library')
  }

  function toggleSearchCollection(result: YouTubeSearchResult, collection: 'favorites' | 'listenLater') {
    const saved = getOrSaveSearchSong(result)
    if (!saved) return
    const { song } = saved
    updateData((value) => toggleSongCollection(value, collection, song.id))
    setToast(collection === 'favorites' ? 'Favorites updated' : 'Listen Later updated')
  }

  function addSearchResultToPlaylist(result: YouTubeSearchResult, playlistId: string) {
    const saved = getOrSaveSearchSong(result)
    if (!saved) return
    const { song } = saved
    const playlist = data.playlists.find((item) => item.id === playlistId)
    if (playlist?.songIds.includes(song.id)) {
      setToast(`Already in ${playlist.name}`)
      return
    }
    updateData((value) => ({
      ...value,
      playlists: value.playlists.map((item) => item.id === playlistId ? addSongToPlaylist(item, song.id) : item),
    }))
    setToast(`Added to ${playlist?.name ?? 'playlist'}`)
  }

  function addLibrarySongToPlaylist(playlistId: string, songId: string) {
    if (!canSave) {
      setToast(warning ?? 'Library storage is unavailable, so this song cannot be added.')
      return
    }
    const playlist = data.playlists.find((item) => item.id === playlistId)
    if (playlist?.songIds.includes(songId)) {
      setToast(`Already in ${playlist.name}`)
      return
    }
    updateData((value) => ({
      ...value,
      playlists: value.playlists.map((item) => item.id === playlistId ? addSongToPlaylist(item, songId) : item),
    }))
    setToast(`Added to ${playlist?.name ?? 'playlist'}`)
  }

  function addYouTubeResultToPlaylist(result: YouTubeSearchResult, playlistId: string) {
    if (!canSave) {
      setToast(warning ?? 'Library storage is unavailable, so this result cannot be saved.')
      return
    }
    const playlist = data.playlists.find((item) => item.id === playlistId)
    const existing = data.songs.find((song) => song.videoId === result.videoId)
    if (existing && playlist?.songIds.includes(existing.id)) {
      setToast(`Already in ${playlist.name}`)
      return
    }
    const pending = pendingSearchSongs.current.get(result.videoId)
    const songId = existing?.id ?? pending?.id ?? createId()
    const addedAt = existing?.addedAt ?? pending?.addedAt ?? Date.now()
    if (!existing && !pending) pendingSearchSongs.current.set(result.videoId, {
      id: songId,
      videoId: result.videoId,
      title: result.title,
      artist: result.channelTitle,
      thumbnail: result.thumbnail,
      addedAt,
    })
    setData((value) => {
      const saved = ensureYouTubeSearchSong(value, result, songId, addedAt)
      return {
        ...saved.data,
        playlists: saved.data.playlists.map((item) => item.id === playlistId ? addSongToPlaylist(item, saved.song.id) : item),
      }
    })
    setToast(existing ? `Added to ${playlist?.name ?? 'playlist'}` : `Saved to your library and added to ${playlist?.name ?? 'playlist'}`)
  }

  function playSearchResult(result: YouTubeSearchResult) {
    const saved = getOrSaveSearchSong(result)
    if (!saved) return
    const { song } = saved
    const nextQueue = [song, ...queue.filter((id) => id !== song.id)
      .map((id) => data.songs.find((item) => item.id === id))
      .filter((item): item is Song => Boolean(item))]
    playSong(song, nextQueue)
  }

  function editSong(song: Song) {
    setEditingSongId(song.id)
    setDraftSong({ videoId: song.videoId, title: song.title, artist: song.artist, thumbnail: song.thumbnail })
    setFormError('')
    setModal('edit')
  }

  function deleteSong(song: Song) {
    if (!window.confirm(`Delete “${song.title}” from your library? It will also be removed from playlists and collections.`)) return
    updateData((value) => deleteSongFromLibrary(value, song.id))
    setQueue((value) => value.filter((id) => id !== song.id))
    if (nowPlayingId === song.id) {
      setNowPlayingId(null)
      setIsPlaying(false)
    }
    setToast('Song deleted')
  }

  function togglePlaylistSong(playlistId: string, songId: string) {
    updateData((value) => ({
      ...value,
      playlists: value.playlists.map((playlist) => playlist.id === playlistId ? togglePlaylistMembership(playlist, songId) : playlist),
    }))
  }

  function moveSong(playlistId: string, songId: string, direction: -1 | 1) {
    updateData((value) => ({
      ...value,
      playlists: value.playlists.map((playlist) => playlist.id === playlistId ? movePlaylistSong(playlist, songId, direction) : playlist),
    }))
  }

  function playPlaylist(playlist: MeloData['playlists'][number], shuffled: boolean) {
    const songs = playlist.songIds.map((id) => data.songs.find((song) => song.id === id))
      .filter((song): song is Song => Boolean(song))
    if (!songs.length) return
    if (shuffled) {
      for (let index = songs.length - 1; index > 0; index -= 1) {
        const target = Math.floor(Math.random() * (index + 1))
        ;[songs[index], songs[target]] = [songs[target], songs[index]]
      }
    }
    setShuffle(shuffled)
    playSong(songs[0], songs)
  }

  async function toggleWakeLock(enabled: boolean) {
    if (!enabled) {
      try {
        await wakeLock.release()
        updateData((value) => ({ ...value, settings: { ...value.settings, wakeLock: false } }))
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not release the screen wake lock.')
      }
      return
    }
    try {
      await wakeLock.request()
      updateData((value) => ({ ...value, settings: { ...value.settings, wakeLock: true } }))
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not enable Wake Lock. Your browser may have restricted the request.')
    }
  }

  function changeTheme(preference: ThemePreference) {
    try {
      saveThemePreference(preference)
      setTheme(preference)
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Could not save your theme preference.')
    }
  }

  function exportLibrary() {
    const savedQueue = queue.filter((id) => data.songs.some((song) => song.id === id))
    const blob = new Blob([JSON.stringify({
      ...data,
      queue: savedQueue,
      currentSongId: nowPlayingId,
      playbackPreferences: { shuffle, repeat, volume },
    }, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'melo-library.json'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  function importLibrary(file?: File) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = parseLibraryBackup(String(reader.result))
        if (!window.confirm('Replace your current MELO library with this backup? This cannot be undone.')) return
        allowSaving()
        setData(parsed)
        setQueue(parsed.queue)
        setNowPlayingId(parsed.currentSongId)
        setIsPlaying(false)
        setShuffle(parsed.playbackPreferences.shuffle)
        setRepeat(parsed.playbackPreferences.repeat)
        setVolume(parsed.playbackPreferences.volume)
        setToast('Library restored')
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not read this backup file.')
      }
    }
    reader.onerror = () => setToast('Could not read the selected file.')
    reader.readAsText(file)
  }

  function resetLibrary() {
    if (!window.confirm('Reset your library? Songs, playlists, favorites, and history will be removed.')) return
    allowSaving()
    setData(createInitialData())
    setQueue([])
    setShuffle(false)
    setRepeat('off')
    setVolume(70)
    setNowPlayingId(null)
    setIsPlaying(false)
    setToast('Library reset')
  }

  const onEnded = useCallback(() => {
    if (repeat === 'one') {
      playerRef.current?.loadVideoById(currentSong?.videoId ?? '')
      return
    }
    advanceRef.current(1)
  }, [repeat, currentSong])

  const openSection = (name: Section) => {
    setSection(name)
    setActivePlaylist(null)
    setQuery('')
    setSidebarOpen(false)
  }

  const togglePlayback = () => {
    if (!currentSong) return
    if (playerDisplayState === 'floating-audio' || playerDisplayState === 'edge-hidden') {
      setPlayerDisplayState('floating-video')
      setToast('Restore the video before resuming YouTube playback.')
      return
    }
    if (isPlaying) {
      playerRef.current?.pauseVideo()
      setIsPlaying(false)
    } else {
      playerRef.current?.playVideo()
      setIsPlaying(true)
    }
  }

  function changePlayerDisplayState(next: PlayerDisplayState) {
    if ((next === 'floating-audio' || next === 'edge-hidden') && isPlaying && playerRef.current) {
      pendingHiddenStateRef.current = next
      playerRef.current.pauseVideo()
      setPlayerStatus('Pausing before hiding the video…')
      return
    }
    pendingHiddenStateRef.current = null
    if (next === 'floating-audio' || next === 'edge-hidden') setIsPlaying(false)
    setPlayerDisplayState(next)
  }

  const viewTitle = currentPlaylist ? currentPlaylist.name : section
  const subtitle = section === 'Home' ? 'Your music, exactly how you like it.' :
    section === 'Search' ? 'Find music on YouTube or in your library.' :
      currentPlaylist ? `${currentPlaylist.songIds.length} ${currentPlaylist.songIds.length === 1 ? 'song' : 'songs'}` : 'Your personal collection, all in one place.'

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <button className="brand" onClick={() => openSection('Home')} aria-label="MELO home">
          <span className="brand-mark"><Music2 size={20} fill="currentColor" /></span><span>melo<span className="brand-dot">.</span></span>
        </button>
        <div className="nav-label">YOUR SPACE</div>
        <nav className="primary-nav">
          {sections.map(({ name, icon: Icon }) => (
            <button key={name} className={`nav-item ${section === name && !currentPlaylist ? 'active' : ''}`} onClick={() => openSection(name)}>
              <Icon size={18} strokeWidth={1.9} /><span>{name}</span>
              {name === 'Favorites' && data.favorites.length > 0 && <span className="nav-count">{data.favorites.length}</span>}
            </button>
          ))}
        </nav>
        <div className="playlist-heading"><span className="nav-label">YOUR PLAYLISTS</span><button aria-label="Create playlist" onClick={() => { setFormError(''); setModal('playlist') }}><Plus size={17} /></button></div>
        <nav className="playlist-nav">
          {data.playlists.map((playlist) => (
            <button key={playlist.id} className={`nav-item playlist-link ${activePlaylist === playlist.id ? 'active' : ''}`} onClick={() => { setSection('My Playlists'); setActivePlaylist(playlist.id); setSidebarOpen(false) }}>
              <ListMusic size={17} strokeWidth={1.8} aria-hidden="true" /><span>{playlist.name}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><Sparkles size={16} /><span>Your library stays yours.<br /><b>Saved privately on this device.</b></span></div>
          <button className={`nav-item ${section === 'Settings' ? 'active' : ''}`} onClick={() => openSection('Settings')}><Settings size={18} /><span>Settings</span></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div className="breadcrumbs"><span>MELO</span><ChevronRight size={14} /><b>{viewTitle}</b></div>
          <div className="topbar-actions">
            {!isOnline && <span className="offline-indicator">Offline</span>}
            <button className="install-hint" onClick={() => setToast('In Brave on Android: open the ⋮ menu, then tap Install app or Add to Home screen.')}> <CircleHelp size={15} /> Install help</button>
            <button className="avatar" onClick={() => openSection('Settings')} aria-label="Open settings">M</button>
          </div>
        </header>

        <div className="content">
          {warning && <div className="storage-warning" role="alert">{warning}</div>}
          {section === 'Settings' ? (
            <SettingsPage data={data} theme={theme} onThemeChange={changeTheme} onWakeLock={toggleWakeLock} wakeLockActive={wakeLock.active} onExport={exportLibrary} onImport={importLibrary} onReset={resetLibrary} toast={setToast} />
          ) : section === 'Search' ? (
            <section className="search-page">
              <div className="eyebrow">YOUR LIBRARY</div><h1>Search</h1><p className="page-subtitle">{subtitle}</p>
                  <YouTubeSearchPanel data={data} onPlay={playSearchResult} onSave={saveSearchResult} onToggleCollection={toggleSearchCollection} onAddToPlaylist={addSearchResultToPlaylist} />
              <label className="search-box"><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Songs, artists, playlists..." /><kbd>⌘ K</kbd></label>
              {query && <SongList songs={visibleSongs} data={data} onPlay={playSong} onToggle={toggleCollection} playlistMenu={playlistMenu} setPlaylistMenu={setPlaylistMenu} onPlaylistToggle={togglePlaylistSong} onEditSong={editSong} onDeleteSong={deleteSong} />}
              {!query && <div className="search-tip"><Sparkles size={18} /><span>Search across songs, artists, and playlists you’ve saved.</span></div>}
            </section>
          ) : section === 'Home' ? (
            <HomePage data={data} onAdd={() => { setModal('add'); setEditingSongId(null); setDraftSong(null); setFormError('') }} onPlay={playSong} onNavigate={openSection} onPlaylist={(id) => { setSection('My Playlists'); setActivePlaylist(id) }} onToggle={toggleCollection} playlistMenu={playlistMenu} setPlaylistMenu={setPlaylistMenu} onPlaylistToggle={togglePlaylistSong} onEditSong={editSong} onDeleteSong={deleteSong} />
          ) : (
            <section className="library-page">
              <div className="page-heading-row">
                <div><div className="eyebrow">YOUR COLLECTION</div><h1>{viewTitle}</h1><p className="page-subtitle">{subtitle}</p></div>
                {section === 'My Playlists' && !currentPlaylist && <button className="button button-primary" onClick={() => { setModal('playlist'); setFormError('') }}><Plus size={17} /> New playlist</button>}
              </div>
              {currentPlaylist && <PlaylistControls
                key={currentPlaylist.id}
                playlist={currentPlaylist}
                onUpdate={(updates) => updateData((value) => ({
                  ...value,
                  playlists: value.playlists.map((item) => item.id === currentPlaylist.id ? {
                    ...item,
                    name: item.system ? item.name : updates.name,
                    description: updates.description || undefined,
                  } : item),
                }))}
                onAddSongs={() => setAddSongsPlaylistId(currentPlaylist.id)}
                onPlayAll={() => playPlaylist(currentPlaylist, false)}
                onShuffle={() => playPlaylist(currentPlaylist, true)}
                onDelete={() => {
                if (window.confirm(`Delete “${currentPlaylist.name}”? Songs will stay in your library.`)) {
                  updateData((value) => ({ ...value, playlists: value.playlists.filter((item) => item.id !== currentPlaylist.id) }))
                  setActivePlaylist(null)
                }
              }} />}
              {section === 'My Playlists' && !currentPlaylist ? (
                <PlaylistGrid playlists={data.playlists} songs={data.songs} onSelect={(id) => setActivePlaylist(id)} onCreate={() => setModal('playlist')} />
              ) : visibleSongs.length ? (
                <SongList songs={visibleSongs} data={data} onPlay={(song) => playSong(song, visibleSongs)} onToggle={toggleCollection} playlistMenu={playlistMenu} setPlaylistMenu={setPlaylistMenu} onPlaylistToggle={togglePlaylistSong} onEditSong={editSong} onDeleteSong={deleteSong} playlistId={currentPlaylist?.id} onMove={moveSong} />
              ) : (
                <EmptyState title={section === 'Favorites' ? 'Your favorites will live here' : section === 'Listen Later' ? 'Save a song for another time' : 'Nothing here yet'} description={section === 'My Playlists' ? 'Add songs from your library or search YouTube to build this playlist.' : 'Add a YouTube link to start building your personal music library.'} action={currentPlaylist ? () => setAddSongsPlaylistId(currentPlaylist.id) : section === 'My Playlists' ? undefined : () => { setModal('add'); setFormError('') }} actionLabel={currentPlaylist ? 'Add Song' : 'Add a song'} />
              )}
            </section>
          )}
        </div>
      </main>

      {sidebarOpen && <button className="sidebar-scrim" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />}

      {currentSong && <PersistentPlayer
        song={currentSong}
        displayState={playerDisplayState}
        playing={isPlaying}
        favorite={data.favorites.includes(currentSong.id)}
        shuffle={shuffle}
        repeat={repeat}
        volume={volume}
        status={playerStatus}
        onDisplayStateChange={changePlayerDisplayState}
        onTogglePlayback={togglePlayback}
        onToggleFavorite={() => toggleCollection('favorites', currentSong.id)}
        onToggleShuffle={() => setShuffle((value) => !value)}
        onToggleRepeat={() => setRepeat((value) => value === 'off' ? 'all' : value === 'all' ? 'one' : 'off')}
        onPrevious={() => advance(-1)}
        onNext={() => advance(1)}
        onVolumeChange={(next) => { setVolume(next); playerRef.current?.setVolume(next) }}
        onEnded={onEnded}
        onStatus={reportPlayerStatus}
        onPlayer={(player) => { playerRef.current = player; player.setVolume(volume) }}
        onPositionError={setToast}
      />}

      {addSongsPlaylist && addSongsPlaylistId && <Modal
        title={`Add songs to ${addSongsPlaylist.name}`}
        onClose={() => setAddSongsPlaylistId(null)}
      >
        <PlaylistAddSongModal
          data={data}
          playlist={addSongsPlaylist}
          canSave={canSave}
          onAddLibrarySong={(songId) => addLibrarySongToPlaylist(addSongsPlaylistId, songId)}
          onAddYouTubeResult={(result) => addYouTubeResultToPlaylist(result, addSongsPlaylistId)}
        />
      </Modal>}

      {(modal === 'add' || modal === 'edit') && <Modal title={modal === 'edit' ? 'Edit song details' : draftSong ? 'Review song details' : 'Add a song'} onClose={() => { setModal(null); setDraftSong(null); setEditingSongId(null); setFormError(''); setMetadataError('') }}>
        {!draftSong ? <div className="modal-form">
          <p className="modal-copy">Save any public YouTube video to your personal library. Some videos may not allow embedding.</p>
          <label className="field-label">YouTube link<input value={url} onChange={(event) => setUrl(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void prepareSong() }} placeholder="Paste a YouTube URL" autoFocus /></label>
          <div className="url-help"><Music2 size={15} /> youtube.com · youtu.be · YouTube Music links supported</div>
          {formError && <p className="form-error">{formError}</p>}
          <button className="button button-primary full-button" disabled={!url.trim() || loadingMetadata} onClick={() => void prepareSong()}>{loadingMetadata ? <LoaderCircle className="spin" size={17} /> : <Search size={16} />}{loadingMetadata ? 'Checking link…' : 'Continue'}</button>
        </div> : <div className="modal-form">
          <div className="metadata-preview"><img src={draftSong.thumbnail} alt="" /><div><span className="eyebrow">VIDEO DETAILS</span><b>Metadata is best effort</b></div></div>
          {metadataError && <p className="form-warning">{metadataError}</p>}
          <label className="field-label">Song title<input value={draftSong.title} onChange={(event) => setDraftSong({ ...draftSong, title: event.target.value })} placeholder="Song title" /></label>
          <label className="field-label">Artist / channel<input value={draftSong.artist} onChange={(event) => setDraftSong({ ...draftSong, artist: event.target.value })} placeholder="Artist or channel" /></label>
          <label className="field-label">Artwork URL<input value={draftSong.thumbnail} onChange={(event) => setDraftSong({ ...draftSong, thumbnail: event.target.value })} placeholder="https://example.com/artwork.jpg" /></label>
          {formError && <p className="form-error">{formError}</p>}
          <button className="button button-primary full-button" onClick={saveSong}>{modal === 'edit' ? <Check size={17} /> : <Plus size={17} />}{modal === 'edit' ? 'Save changes' : 'Add to library'}</button>
        </div>}
      </Modal>}

      {modal === 'playlist' && <Modal title="Create a playlist" onClose={() => { setModal(null); setFormError(''); setPlaylistName(''); setPlaylistDescription('') }}>
        <div className="modal-form"><p className="modal-copy">Give your collection a name. You can add songs from anywhere in your library.</p>
          <label className="field-label">Playlist name<input value={playlistName} onChange={(event) => setPlaylistName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') createPlaylist() }} placeholder="e.g. Sunday mornings" autoFocus /></label>
          <label className="field-label">Description <span className="optional-label">Optional</span><textarea value={playlistDescription} maxLength={500} rows={3} onChange={(event) => setPlaylistDescription(event.target.value)} placeholder="What is this playlist for?" /></label>
          {formError && <p className="form-error">{formError}</p>}
          <button className="button button-primary full-button" disabled={!playlistName.trim()} onClick={createPlaylist}><Plus size={17} /> Create playlist</button>
        </div>
      </Modal>}
      {toast && <div className="toast"><Check size={16} />{toast}</div>}
    </div>
  )

}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>{children}</section></div>
}

export default App
