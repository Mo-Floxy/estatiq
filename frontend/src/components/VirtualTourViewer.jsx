import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass, Images, Maximize2, Minimize2 } from 'lucide-react'
import 'pannellum/build/pannellum.css'
import '../styles/map-tour.css'

/**
 * Only true equirectangular 360° images belong here.
 * Accepted shapes: 'https://...pano.jpg' or { name: 'Living room', url: 'https://...pano.jpg' }.
 */
function normalizePanoramas(panoramas) {
  if (!Array.isArray(panoramas)) return []

  return panoramas
    .map((item, index) => {
      const url = typeof item === 'string' ? item : item?.url
      const name =
        typeof item === 'string'
          ? `Scene ${index + 1}`
          : item?.name || `Scene ${index + 1}`

      return url ? { id: `scene-${index}`, name, url } : null
    })
    .filter(Boolean)
}

export default function VirtualTourViewer({ panoramas = [], title = 'Property' }) {
  const scenes = useMemo(() => normalizePanoramas(panoramas), [panoramas])
  const sceneKey = scenes.map((scene) => `${scene.id}|${scene.name}|${scene.url}`).join(';;')

  const wrapperRef = useRef(null)
  const viewerContainerRef = useRef(null)
  const viewerRef = useRef(null)

  const [activeSceneId, setActiveSceneId] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [viewerError, setViewerError] = useState('')
  const [isPreparing, setIsPreparing] = useState(false)

  useEffect(() => {
    if (scenes.length === 0) return undefined

    let cancelled = false
    const firstSceneId = scenes[0].id
    const sceneConfig = {}

    scenes.forEach((scene) => {
      sceneConfig[scene.id] = {
        type: 'equirectangular',
        panorama: scene.url,
        northOffset: 0,
      }
    })

    setIsPreparing(true)
    setViewerError('')

    // Pannellum 2.x exposes window.libpannellum as a side effect of its build file.
    // A dynamic import keeps that browser-only code out of the initial module graph.
    import('pannellum')
      .then((module) => {
        if (cancelled || !viewerContainerRef.current) return

        const library =
          (typeof window !== 'undefined' && window.libpannellum) || module || {}

        if (typeof library.viewer !== 'function') {
          setViewerError('The 360° viewer could not be initialised on this device.')
          setIsPreparing(false)
          return
        }

        const viewer = library.viewer(viewerContainerRef.current, {
          type: 'equirectangular',
          firstScene: firstSceneId,
          panorama: sceneConfig[firstSceneId].panorama,
          scenes: sceneConfig,
          autoLoad: true,
          compass: true,
          showControls: true,
          showFullscreenCtrl: false,
          sceneFadeDuration: 400,
          hfov: 110,
          minHfov: 50,
          maxHfov: 120,
          backgroundColor: [17, 19, 24],
        })

        viewerRef.current = viewer
        setActiveSceneId(firstSceneId)
        setIsPreparing(false)

        viewer.on('load', () => {
          setViewerError('')
          setIsPreparing(false)
        })
        viewer.on('error', () => {
          setViewerError('This 360° panorama could not be loaded. Check the panorama image URL.')
          setIsPreparing(false)
        })
      })
      .catch(() => {
        if (cancelled) return
        setViewerError('The 360° viewer could not be loaded. Please try again later.')
        setIsPreparing(false)
      })

    return () => {
      cancelled = true
      viewerRef.current?.destroy?.()
      viewerRef.current = null
      if (viewerContainerRef.current) viewerContainerRef.current.innerHTML = ''
    }
    // sceneKey captures the actual scene list without reinitialising for new array identities.
  }, [sceneKey])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    const syncFullscreen = () => {
      const activeElement = document.fullscreenElement || document.webkitFullscreenElement
      setIsFullscreen(Boolean(activeElement && activeElement === wrapperRef.current))
    }

    document.addEventListener('fullscreenchange', syncFullscreen)
    document.addEventListener('webkitfullscreenchange', syncFullscreen)
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen)
      document.removeEventListener('webkitfullscreenchange', syncFullscreen)
    }
  }, [])

  const selectScene = (scene) => {
    if (!viewerRef.current || scene.id === activeSceneId) return
    viewerRef.current.loadScene(scene.id)
    setActiveSceneId(scene.id)
  }

  const enterFullscreen = async () => {
    const element = wrapperRef.current
    if (!element) return

    try {
      if (typeof element.requestFullscreen === 'function') {
        await element.requestFullscreen()
      } else if (typeof element.webkitRequestFullscreen === 'function') {
        element.webkitRequestFullscreen()
      }
    } catch {
      // Fullscreen can be denied by the browser; the viewer remains usable inline.
    }
  }

  const exitFullscreen = async () => {
    if (typeof document === 'undefined') return

    try {
      if (typeof document.exitFullscreen === 'function') {
        await document.exitFullscreen()
      } else if (typeof document.webkitExitFullscreen === 'function') {
        document.webkitExitFullscreen()
      }
    } catch {
      // Ignore unsupported browsers or a fullscreen request rejected by the user.
    }
  }

  return (
    <section
      className="virtual-tour-viewer"
      ref={wrapperRef}
      aria-label={`360 degree virtual tour for ${title}`}
    >
      <div className="virtual-tour-viewer__head">
        <div>
          <span className="eyebrow">Immersive Experience</span>
          <h3>
            <Compass size={21} /> {title}
          </h3>
        </div>

        {scenes.length > 0 && (
          <div className="virtual-tour-viewer__actions" role="group" aria-label="Fullscreen controls">
            <button
              type="button"
              className="btn btn--outline-dark btn--sm"
              onClick={enterFullscreen}
              disabled={isFullscreen}
              aria-label="Enter fullscreen"
            >
              <Maximize2 size={15} /> Enter Fullscreen
            </button>
            <button
              type="button"
              className="btn btn--outline-dark btn--sm"
              onClick={exitFullscreen}
              disabled={!isFullscreen}
              aria-label="Exit fullscreen"
            >
              <Minimize2 size={15} /> Exit Fullscreen
            </button>
          </div>
        )}
      </div>

      {scenes.length === 0 ? (
        <div className="virtual-tour-viewer__placeholder" role="status">
          <span className="virtual-tour-viewer__placeholder-icon"><Images size={30} /></span>
          <h4>Virtual Tour Coming Soon</h4>
          <p>
            No true 360° equirectangular panorama has been supplied for {title}. Ordinary gallery
            photos are not presented as a 360° tour — the interactive viewer will appear here once
            panorama images are available.
          </p>
        </div>
      ) : (
        <>
          <div className="virtual-tour-viewer__stage">
            <div
              ref={viewerContainerRef}
              className="virtual-tour-viewer__canvas"
              role="application"
              aria-label="Drag to look around the 360 degree panorama"
            />
            {isPreparing && (
              <p className="virtual-tour-viewer__loading" role="status">Preparing panorama…</p>
            )}
            {viewerError && (
              <p className="virtual-tour-viewer__error" role="status">{viewerError}</p>
            )}
          </div>

          <div className="virtual-tour-viewer__scenes" role="group" aria-label="Choose a panorama scene">
            {scenes.map((scene) => (
              <button
                key={scene.id}
                type="button"
                className={`virtual-tour-viewer__scene ${activeSceneId === scene.id ? 'is-active' : ''}`}
                onClick={() => selectScene(scene)}
                aria-pressed={activeSceneId === scene.id}
              >
                <Compass size={14} /> {scene.name}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
