import * as THREE from 'three'

const MAX_PIXEL_RATIO = 2
const DESKTOP_PARTICLE_COUNT = 132
const MOBILE_PARTICLE_COUNT = 84

const vertexShader = `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aAlpha;
  attribute float aRise;
  attribute float aPhase;
  attribute float aDrift;

  varying float vAlpha;
  varying float vTint;

  void main() {
    vec3 particlePosition = position;

    // Slow upward drift with a gentle horizontal sway, wrapped in screen space.
    particlePosition.y = mod(
      position.y + uTime * aRise,
      max(uResolution.y, 1.0)
    );
    particlePosition.x = mod(
      position.x + sin(uTime * 0.075 + aPhase) * (2.5 + aDrift * 4.0),
      max(uResolution.x, 1.0)
    );

    vec4 viewPosition = modelViewMatrix * vec4(particlePosition, 1.0);
    gl_Position = projectionMatrix * viewPosition;

    float shimmer = 0.82 + 0.18 * sin(uTime * 0.22 + aPhase * 1.7);
    vAlpha = aAlpha * shimmer;
    vTint = fract(aPhase * 4.31);

    gl_PointSize = aSize * uPixelRatio;
  }
`

const fragmentShader = `
  uniform vec3 uSilver;
  uniform vec3 uWarm;
  uniform float uOpacity;

  varying float vAlpha;
  varying float vTint;

  void main() {
    float distanceFromCenter = length(gl_PointCoord - vec2(0.5)) * 2.0;
    float core = 1.0 - smoothstep(0.0, 0.82, distanceFromCenter);
    float halo = 1.0 - smoothstep(0.18, 1.0, distanceFromCenter);
    float glow = core * core * 0.78 + halo * 0.22;
    float alpha = glow * vAlpha * uOpacity;

    if (alpha < 0.003) discard;

    vec3 color = mix(uSilver, uWarm, smoothstep(0.72, 1.0, vTint));
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`

function getParticleCount(): number {
  const isNarrow = window.matchMedia('(max-width: 760px)').matches
  const hardwareConcurrency = navigator.hardwareConcurrency || 0
  const isLimited = hardwareConcurrency > 0 && hardwareConcurrency <= 4

  return isNarrow || isLimited
    ? MOBILE_PARTICLE_COUNT
    : DESKTOP_PARTICLE_COUNT
}

export function initAmbientParticles(): () => void {
  const canvas = document.createElement('canvas')
  canvas.className = 'ambient-particles'
  canvas.setAttribute('aria-hidden', 'true')

  let renderer: THREE.WebGLRenderer

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    })
  } catch (error) {
    console.warn(
      'Ambient particles are disabled because WebGL is unavailable.',
      error,
    )
    return () => {}
  }

  let width = Math.max(document.documentElement.clientWidth, 1)
  let height = Math.max(window.innerHeight, 1)
  const particleCount = getParticleCount()

  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(0, width, height, 0, 0.1, 10)
  camera.position.z = 5

  const positions = new Float32Array(particleCount * 3)
  const sizes = new Float32Array(particleCount)
  const alphas = new Float32Array(particleCount)
  const rises = new Float32Array(particleCount)
  const phases = new Float32Array(particleCount)
  const drifts = new Float32Array(particleCount)

  for (let index = 0; index < particleCount; index += 1) {
    const isBokeh = Math.random() < 0.1

    positions[index * 3] = Math.random() * width
    positions[index * 3 + 1] = Math.random() * height
    positions[index * 3 + 2] = 0

    sizes[index] = isBokeh
      ? 7 + Math.random() * 6.5
      : 1.5 + Math.random() * 3.8
    alphas[index] = isBokeh
      ? 0.18 + Math.random() * 0.22
      : 0.34 + Math.random() * 0.44
    rises[index] = 1.2 + Math.random() * 4.2
    phases[index] = Math.random() * Math.PI * 2
    drifts[index] = Math.random() * 2 - 1
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1))
  geometry.setAttribute('aRise', new THREE.BufferAttribute(rises, 1))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geometry.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1))

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(width, height) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO) },
      uSilver: { value: new THREE.Color('#e1e2e1') },
      uWarm: { value: new THREE.Color('#e7d6bd') },
      uOpacity: { value: 0.42 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })

  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)

  let pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  renderer.setPixelRatio(pixelRatio)
  renderer.setSize(width, height, false)
  renderer.setClearColor(0x000000, 0)

  document.body.prepend(canvas)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const isLowPower =
    window.matchMedia('(max-width: 760px)').matches ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
  const frameInterval = 1000 / (isLowPower ? 24 : 30)
  const visibleSections = new Set<Element>()

  let animationFrame: number | null = null
  let lastFrameTime = 0
  let lastRenderTime = 0
  let elapsed = 0
  let pageVisible = document.visibilityState === 'visible'
  let disposed = false
  let sectionObserver: IntersectionObserver | null = null

  const renderFrame = () => {
    material.uniforms.uTime.value = elapsed
    renderer.render(scene, camera)
  }

  const stopAnimation = () => {
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame)
      animationFrame = null
    }
  }

  const animate = (time: number) => {
    animationFrame = null

    if (
      disposed ||
      reducedMotion.matches ||
      !pageVisible ||
      visibleSections.size === 0
    ) {
      return
    }

    if (!lastFrameTime) lastFrameTime = time
    const delta = Math.min((time - lastFrameTime) / 1000, 0.1)
    lastFrameTime = time
    elapsed += delta

    if (time - lastRenderTime >= frameInterval) {
      lastRenderTime = time
      renderFrame()
    }

    animationFrame = window.requestAnimationFrame(animate)
  }

  const updateAnimation = () => {
    if (
      disposed ||
      reducedMotion.matches ||
      !pageVisible ||
      visibleSections.size === 0
    ) {
      stopAnimation()
      return
    }

    if (animationFrame === null) {
      lastFrameTime = 0
      animationFrame = window.requestAnimationFrame(animate)
    }
  }

  const resize = () => {
    const nextWidth = Math.max(document.documentElement.clientWidth, 1)
    const nextHeight = Math.max(window.innerHeight, 1)
    const nextPixelRatio = Math.min(
      window.devicePixelRatio || 1,
      MAX_PIXEL_RATIO,
    )
    const sizeChanged = nextWidth !== width || nextHeight !== height
    const ratioChanged = nextPixelRatio !== pixelRatio

    if (!sizeChanged && !ratioChanged) return

    if (sizeChanged) {
      const scaleX = nextWidth / width
      const scaleY = nextHeight / height
      const positionAttribute = geometry.getAttribute(
        'position',
      ) as THREE.BufferAttribute
      const positionArray = positionAttribute.array as Float32Array

      for (let index = 0; index < particleCount; index += 1) {
        positionArray[index * 3] *= scaleX
        positionArray[index * 3 + 1] *= scaleY
      }

      positionAttribute.needsUpdate = true
      width = nextWidth
      height = nextHeight
      camera.right = width
      camera.top = height
      camera.updateProjectionMatrix()
      material.uniforms.uResolution.value.set(width, height)
    }

    pixelRatio = nextPixelRatio
    material.uniforms.uPixelRatio.value = pixelRatio
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height, false)
    renderFrame()
  }

  const handleVisibilityChange = () => {
    pageVisible = document.visibilityState === 'visible'
    updateAnimation()
  }

  const handleMotionChange = () => {
    if (reducedMotion.matches) {
      stopAnimation()
      renderFrame()
    } else {
      updateAnimation()
    }
  }

  const handleContextLost = (event: Event) => {
    event.preventDefault()
    stopAnimation()
  }

  const handleContextRestored = () => {
    resize()
    updateAnimation()
  }

  if ('IntersectionObserver' in window) {
    sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.add(entry.target)
          } else {
            visibleSections.delete(entry.target)
          }
        })

        updateAnimation()
      },
      { threshold: 0.01 },
    )

    document
      .querySelectorAll('.top-bar, .site-header, .section, .site-footer')
      .forEach((section) => sectionObserver?.observe(section))
  } else {
    document
      .querySelectorAll('.top-bar, .site-header, .section, .site-footer')
      .forEach((section) => visibleSections.add(section))
  }

  window.addEventListener('resize', resize, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange)
  reducedMotion.addEventListener('change', handleMotionChange)
  canvas.addEventListener('webglcontextlost', handleContextLost)
  canvas.addEventListener('webglcontextrestored', handleContextRestored)

  renderFrame()
  updateAnimation()

  const cleanup = () => {
    if (disposed) return
    disposed = true
    stopAnimation()

    sectionObserver?.disconnect()
    window.removeEventListener('resize', resize)
    window.removeEventListener('pagehide', handlePageHide)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    reducedMotion.removeEventListener('change', handleMotionChange)
    canvas.removeEventListener('webglcontextlost', handleContextLost)
    canvas.removeEventListener('webglcontextrestored', handleContextRestored)

    geometry.dispose()
    material.dispose()
    renderer.dispose()
    canvas.remove()
  }

  const handlePageHide = (event: PageTransitionEvent) => {
    if (!event.persisted) cleanup()
  }

  window.addEventListener('pagehide', handlePageHide)

  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup)
  }

  return cleanup
}
