import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Check, LoaderCircle, Plus, Search } from 'lucide-react'
import type { MeloData, Playlist, Song, YouTubeSearchResult } from '../types'
import { searchYouTube } from '../services/youtubeSearch'

export default function PlaylistAddSongModal({ data, playlist, canSave, onAddLibrarySong, onAddYouTubeResult }: {
  data: MeloData
  playlist: Playlist
  canSave: boolean
  onAddLibrarySong: (songId: string) => void
  onAddYouTubeResult: (result: YouTubeSearchResult) => void
}) {
  const [source, setSource] = useState<'library' | 'youtube'>('library')
  const [libraryQuery, setLibraryQuery] = useState('')
  const [youtubeQuery, setYoutubeQuery] = useState('')
  const [results, setResults] = useState<YouTubeSearchResult[]>([])
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  const matchingSongs = useMemo(() => {
    const query = libraryQuery.trim().toLocaleLowerCase()
    return data.songs.filter((song) => !query || `${song.title} ${song.artist}`.toLocaleLowerCase().includes(query))
      .slice(0, 40)
  }, [data.songs, libraryQuery])

  async function submitYouTubeSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    controller.current?.abort()
    const request = new AbortController()
    controller.current = request
    setLoading(true)
    setError('')
    setSearched(true)
    try {
      setResults(await searchYouTube(youtubeQuery, request.signal))
    } catch (reason) {
      if (request.signal.aborted) return
      setResults([])
      setError(reason instanceof Error ? reason.message : 'Search could not be completed. Try again.')
    } finally {
      if (controller.current === request) setLoading(false)
    }
  }

  function songAlreadyInPlaylist(song: Song) {
    return playlist.songIds.includes(song.id)
  }

  function resultAlreadyInPlaylist(result: YouTubeSearchResult) {
    const song = data.songs.find((item) => item.videoId === result.videoId)
    return Boolean(song && playlist.songIds.includes(song.id))
  }

  return <div className="playlist-add-modal">
    <p className="modal-copy">Add songs to <b>{playlist.name}</b>. You can add several before closing this window.</p>
    {!canSave && <p className="form-warning" role="alert">Browser storage is unavailable, so songs cannot be added right now.</p>}
    <div className="playlist-add-tabs" role="tablist" aria-label="Choose song source">
      <button role="tab" aria-selected={source === 'library'} className={source === 'library' ? 'active' : ''} onClick={() => setSource('library')}>My library</button>
      <button role="tab" aria-selected={source === 'youtube'} className={source === 'youtube' ? 'active' : ''} onClick={() => setSource('youtube')}>YouTube</button>
    </div>

    {source === 'library' ? <>
      <label className="search-box playlist-add-search"><Search size={17} /><input value={libraryQuery} onChange={(event) => setLibraryQuery(event.target.value)} placeholder="Search songs and artists" /></label>
      {matchingSongs.length ? <div className="playlist-add-results">
        {matchingSongs.map((song) => {
          const added = songAlreadyInPlaylist(song)
          return <article className="playlist-add-result" key={song.id}>
            <img src={song.thumbnail} alt="" loading="lazy" />
            <div className="playlist-add-result-info"><b title={song.title}>{song.title}</b><span>{song.artist}</span></div>
            <button className={`button ${added ? 'button-secondary' : 'button-primary'}`} disabled={added || !canSave} onClick={() => onAddLibrarySong(song.id)}>
              {added ? <><Check size={15} /> Added</> : <><Plus size={15} /> Add</>}
            </button>
          </article>
        })}
      </div> : <div className="playlist-add-empty">{data.songs.length ? 'No library songs match this search.' : 'Your library is empty. Switch to YouTube to find a song.'}</div>}
    </> : <>
      <form className="playlist-add-search-form" onSubmit={(event) => void submitYouTubeSearch(event)}>
        <label className="search-box playlist-add-search"><Search size={17} /><input value={youtubeQuery} onChange={(event) => setYoutubeQuery(event.target.value)} placeholder="Search YouTube" maxLength={100} /></label>
        <button className="button button-primary" type="submit" disabled={loading || youtubeQuery.trim().length < 2}>
          {loading ? <LoaderCircle className="spin" size={16} /> : <Search size={15} />} Search
        </button>
      </form>
      {error && <p className="search-error" role="alert">{error}</p>}
      {loading && <div className="search-loading" role="status"><LoaderCircle className="spin" size={18} /> Searching YouTube…</div>}
      {!loading && searched && !error && !results.length && <div className="playlist-add-empty">No YouTube videos found. Try another search.</div>}
      {!loading && results.length > 0 && <div className="playlist-add-results">
        {results.map((result) => {
          const added = resultAlreadyInPlaylist(result)
          const saved = data.songs.some((song) => song.videoId === result.videoId)
          return <article className="playlist-add-result" key={result.videoId}>
            <img src={result.thumbnail} alt="" loading="lazy" />
            <div className="playlist-add-result-info"><b title={result.title}>{result.title}</b><span>{result.channelTitle}</span></div>
            <button className={`button ${added ? 'button-secondary' : 'button-primary'}`} disabled={added || !canSave} onClick={() => onAddYouTubeResult(result)}>
              {added ? <><Check size={15} /> Added</> : <><Plus size={15} /> {saved ? 'Add' : 'Save & add'}</>}
            </button>
          </article>
        })}
      </div>}
      <p className="playlist-add-note">YouTube results are saved to your library before being added to this playlist.</p>
    </>}
  </div>
}
