import { useEffect, useRef, useState } from 'react'

let apiPromise

const loadApi = () => {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise

  apiPromise = new Promise((resolve, reject) => {
    let settled = false

    const finish = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)

      if (error) reject(error)
      else resolve(window.YT)
    }

    const previousCallback = window.onYouTubeIframeAPIReady

    const timer = setTimeout(
      () => finish(new Error('YouTube player took too long to load.')),
      15000
    )

    window.onYouTubeIframeAPIReady = () => {
      try {
        previousCallback?.()
      } catch (error) {
        console.error('Previous YouTube callback failed:', error)
      }

      if (window.YT?.Player) finish()
      else finish(new Error('YouTube API initialized incorrectly.'))
    }

    let script = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    )

    if (!script) {
      script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      document.head.appendChild(script)
    }

    script.onerror = () => {
      finish(new Error('Could not load the YouTube player API.'))
    }
  }).catch(error => {
    apiPromise = null
    throw error
  })

  return apiPromise
}

const ERR = {
  2: 'Invalid playlist or video.',
  5: 'Player error.',
  100: 'A video was removed or is private. Skipping.',
  101: 'A video blocks embedding. Skipping.',
  150: 'A video blocks embedding. Skipping.'
}

export default function useYouTubePlayer(containerId) {
  const player = useRef(null)
  const skipTimer = useRef(null)
  const playlistTimer = useRef(null)
  const playlistRequest = useRef(0)
  const pendingPlaylistOptions = useRef(false)
  const expectedPlaylistId = useRef('')
  const activeLanguage = useRef('')
const previousPlaylistSignature = useRef('')
  const previousPlaylistId = useRef('')
  const staleRetried = useRef(false)

  const [st, setSt] = useState({
    ready: false,
    state: 'idle',
    time: 0,
    dur: 0,
    error: null,
    title: '',
    author: ''
  })

  useEffect(() => {
    let disposed = false
    let interval = null

    const clearTimers = () => {
      clearInterval(interval)
      clearTimeout(skipTimer.current)
      clearTimeout(playlistTimer.current)
    }

    loadApi()
      .then(YT => {
        if (disposed) return

        const instance = new YT.Player(containerId, {
          width: '100%',
          height: '100%',
          playerVars: {
            playsinline: 1,
            rel: 0,
            controls: 1
          },
          events: {
            onReady: () => {
              if (disposed) return
              setSt(s => ({ ...s, ready: true, error: null }))
            },

            onStateChange: event => {
              if (disposed) return

              const states = {
                [-1]: 'idle',
                0: 'ended',
                1: 'playing',
                2: 'paused',
                3: 'buffering',
                5: 'idle'
              }

              if (pendingPlaylistOptions.current && !staleRetried.current) {
                try {
                  const urlNow = player.current?.getVideoUrl?.() || ''
                  const listNow = new URL(urlNow).searchParams.get('list') || ''
                  const sigNow = (player.current?.getPlaylist?.() || []).slice(0, 5).join(',')

                  if (
                    listNow === expectedPlaylistId.current &&
                    previousPlaylistId.current !== expectedPlaylistId.current &&
                    sigNow &&
                    sigNow === previousPlaylistSignature.current
                  ) {
                    staleRetried.current = true
                    player.current.loadPlaylist({
                      listType: 'playlist',
                      list: expectedPlaylistId.current,
                      index: 0
                    })
                    return
                  }
                } catch {
                  // Ignore unavailable player data.
                }
              }

              if (event.data === 1 && pendingPlaylistOptions.current) {
                let currentPlaylistId = ''

                try {
                  const videoUrl = player.current?.getVideoUrl?.() || ''
                  currentPlaylistId = new URL(videoUrl).searchParams.get('list') || ''
                } catch {
                  // Ignore unavailable video URL.
                }

                if (currentPlaylistId === expectedPlaylistId.current) {
                  pendingPlaylistOptions.current = false

                  try {
                    player.current?.setShuffle(true)
                    player.current?.setLoop(true)
                  } catch {
                    // Ignore player transitions.
                  }
                }
              }

              const data = player.current?.getVideoData?.() || {}

              if (
                activeLanguage.current === 'Nepali' &&
                data.video_id === 'uj8h4rERJss'
              ) {
                clearTimeout(skipTimer.current)
                setSt(s => ({
                  ...s,
                  state: 'buffering',
                  title: '',
                  author: ''
                }))
                skipTimer.current = setTimeout(() => {
                  player.current?.nextVideo?.()
                }, 350)
                return
              }

              setSt(s => ({
                ...s,
                state: states[event.data] || s.state,
                error: null,
                title: data.title || s.title,
                author: data.author || s.author
              }))
            },

            onError: event => {
              if (disposed) return
              pendingPlaylistOptions.current = false

              setSt(s => ({
                ...s,
                state: 'error',
                error: ERR[event.data] || 'Playback error.'
              }))

              if ([100, 101, 150].includes(event.data)) {
                clearTimeout(skipTimer.current)

                skipTimer.current = setTimeout(() => {
                  if (!disposed) player.current?.nextVideo?.()
                }, 1200)
              }
            }
          }
        })

        player.current = instance

        interval = setInterval(() => {
          const current = player.current

          if (!current?.getCurrentTime) return

          try {
            setSt(s => ({
              ...s,
              time: current.getCurrentTime() || 0,
              dur: current.getDuration() || 0
            }))
          } catch {
            // Player may not be ready or may already be destroyed.
          }
        }, 500)
      })
      .catch(error => {
        if (disposed) return

        setSt(s => ({
          ...s,
          state: 'error',
          error: error.message || 'Could not initialize YouTube.'
        }))
      })

    return () => {
      disposed = true
      clearTimers()

      const current = player.current
      player.current = null

      try {
        current?.destroy?.()
      } catch {
        // Ignore cleanup errors during unmount.
      }
    }
  }, [containerId])

  return {
    ...st,

    start: (id, language) => {
      activeLanguage.current = language || ''
      const current = player.current

      if (!st.ready || !current?.loadPlaylist || !id) return false

      try {
        const requestId = ++playlistRequest.current
        clearTimeout(playlistTimer.current)

        setSt(s => ({
          ...s,
          state: 'buffering',
          time: 0,
          dur: 0,
          title: '',
          author: '',
          error: null
        }))

        try {
          previousPlaylistSignature.current = (current.getPlaylist?.() || []).slice(0, 5).join(',')
          previousPlaylistId.current = new URL(current.getVideoUrl?.() || '').searchParams.get('list') || ''
        } catch {
          previousPlaylistSignature.current = ''
          previousPlaylistId.current = ''
        }
        staleRetried.current = false
        expectedPlaylistId.current = id
        pendingPlaylistOptions.current = true

        current.loadPlaylist({
          listType: 'playlist',
          list: id,
          index: 0
        })

        return true
      } catch {
        return false
      }
    },

    play: () => player.current?.playVideo(),
    pause: () => player.current?.pauseVideo(),
    next: () => player.current?.nextVideo(),
    prev: () => player.current?.previousVideo(),
    seek: seconds => player.current?.seekTo(seconds, true),
    volume: value => player.current?.setVolume(value),
    mute: value =>
      value
        ? player.current?.mute()
        : player.current?.unMute()
  }
}