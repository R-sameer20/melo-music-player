import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Check, Heart, LoaderCircle, ListPlus, Play, Plus, Search } from 'lucide-react'
import type { MeloData, Song, YouTubeSearchResult } from '../types'
import { searchYouTube } from '../services/youtubeSearch'

type Props = {
  data: MeloData
  onPlay: (result: YouTubeSearchResult) => void
  onSave: (result: YouTubeSearchResult) => void
  onToggleCollection: (result: YouTubeSearchResult, collection: 'favorites' | 'listenLater') => void
  onAddToPlaylist: (result: YouTubeSearchResult, playlistId: string) => void
}

function songForResult(data: MeloData, result: YouTubeSearchResult): Song | undefined {
  return data.songs.find((song) => song.videoId === result.videoId)
}

export default function YouTubeSearchPanel({ data, onPlay, onSave, onToggleCollection, onAddToPlaylist }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<YouTubeSearchResult[]>([])
  const [searchedQuery, setSearchedQuery] = useState('')
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const controller = useRef<AbortController | null>(null)

  useEffect(() => () => controller.current?.abort(), [])

  async function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    controller.current?.abort()
    const requestController = new AbortController()
    const requestQuery = query.trim()
    controller.current = requestController
    setLoading(true)
    setError('')
    setSearched(true)
    setSearchedQuery(requestQuery)
    try {
      const matches = await searchYouTube(requestQuery, requestController.signal)
      setResults(matches)
    } catch (reason) {
      if (requestController.signal.aborted) return
      setError(reason instanceof Error ? reason.message : 'Search could not be completed. Try again.')
      setResults([])
    } finally {
      if (controller.current === requestController) setLoading(false)
    }
  }

  return (
    <section className="youtube-search-panel" aria-labelledby="youtube-search-heading">
      <div className="eyebrow">INTERNET SEARCH</div>
      <h2 id="youtube-search-heading">Find music on YouTube</h2>
      <p className="page-subtitle">Search YouTube and play results through the official embedded player.</p>
      <form className="youtube-search-form" onSubmit={(event) => void submitSearch(event)}>
        <label className="search-box">
          <Search size={19} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Song title, artist, or album..." maxLength={100} />
        </label>
        <button className="button button-primary" type="submit" disabled={loading || query.trim().length < 2}>
          {loading ? <LoaderCircle className="spin" size={17} /> : <Search size={16} />}
          Search YouTube
        </button>
      </form>

      {error && <p className="search-error" role="alert">{error}</p>}
      {loading && <div className="search-loading" role="status"><LoaderCircle className="spin" size={19} /> Searching YouTube…</div>}
      {!loading && searched && !error && results.length === 0 && <div className="search-empty">No YouTube videos found for “{searchedQuery}”. Try another search.</div>}

      {results.length > 0 && (
        <div className="youtube-search-results" aria-live="polite">
          {results.map((result) => {
            const song = songForResult(data, result)
            const saved = Boolean(song)
            return (
              <article className="youtube-result" key={result.videoId}>
                <img className="youtube-result-art" src={result.thumbnail} alt="" loading="lazy" />
                <div className="youtube-result-info">
                  <strong title={result.title}>{result.title}</strong>
                  <span title={result.channelTitle}>{result.channelTitle}</span>
                  {result.publishedAt && <small>{new Date(result.publishedAt).toLocaleDateString()}</small>}
                </div>
                <div className="youtube-result-actions">
                  <button className="button button-primary result-play" onClick={() => onPlay(result)}><Play size={15} fill="currentColor" /> Play</button>
                  <button className="icon-button" disabled={saved} aria-label={saved ? 'Already in library' : `Save ${result.title} to library`} title={saved ? 'Already in library' : 'Save to library'} onClick={() => onSave(result)}>
                    {saved ? <Check size={17} /> : <Plus size={17} />}
                  </button>
                  <button className={`icon-button ${song && data.favorites.includes(song.id) ? 'selected' : ''}`} aria-label={song && data.favorites.includes(song.id) ? 'Remove from Favorites' : 'Add to Favorites'} title={song && data.favorites.includes(song.id) ? 'Remove from Favorites' : 'Add to Favorites'} onClick={() => onToggleCollection(result, 'favorites')}><Heart size={17} /></button>
                  <button className={`icon-button ${song && data.listenLater.includes(song.id) ? 'selected' : ''}`} aria-label={song && data.listenLater.includes(song.id) ? 'Remove from Listen Later' : 'Add to Listen Later'} title={song && data.listenLater.includes(song.id) ? 'Remove from Listen Later' : 'Add to Listen Later'} onClick={() => onToggleCollection(result, 'listenLater')}><ListPlus size={17} /></button>
                  {data.playlists.length > 0 && (
                    <details className="youtube-playlist-menu">
                      <summary aria-label="Add to playlist" title="Add to playlist"><ListPlus size={17} /></summary>
                      <div>{data.playlists.map((playlist) => (
                        <button key={playlist.id} onClick={() => onAddToPlaylist(result, playlist.id)}>
                          {song && playlist.songIds.includes(song.id) ? <Check size={14} /> : <Plus size={14} />}
                          {playlist.name}
                        </button>
                      ))}</div>
                    </details>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
      <p className="youtube-search-note">Results may be unavailable for embedding, and YouTube playback includes its own restrictions and advertisements.</p>
    </section>
  )
}
