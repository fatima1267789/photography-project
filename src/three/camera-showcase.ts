import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const MAX_PIXEL_RATIO = 2
const CAMERA_FOV = 30
const TARGET_VIEW_WIDTH = 4.35
const CAMERA_MODEL_SCALE = 0.88
const LENS_LIGHT_BASE_INTENSITY = 5

function createCanvasTexture(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Unable to create a 2D canvas context for the camera model.')
  }

  paint(context)

  return new THREE.CanvasTexture(canvas)
}

function createKnurlTexture(
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const texture = createCanvasTexture(96, 24, (context) => {
    context.fillStyle = '#707070'
    context.fillRect(0, 0, 96, 24)

    for (let x = 0; x < 96; x += 6) {
      context.fillStyle = '#ebebeb'
      context.fillRect(x, 0, 2, 24)
      context.fillStyle = '#262626'
      context.fillRect(x + 3, 0, 1, 24)
    }
  })

  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(12, 1)
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  return texture
}

function createLeatherTexture(
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const texture = createCanvasTexture(160, 160, (context) => {
    context.fillStyle = '#7a7a7a'
    context.fillRect(0, 0, 160, 160)

    for (let index = 0; index < 5200; index += 1) {
      const shade = Math.floor(55 + Math.random() * 115)
      context.fillStyle = `rgb(${shade}, ${shade}, ${shade})`
      context.fillRect(
        Math.random() * 160,
        Math.random() * 160,
        1 + Math.random(),
        1 + Math.random(),
      )
    }
  })

  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(6, 5)
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  return texture
}

function createBrandTexture(
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const texture = createCanvasTexture(512, 128, (context) => {
    context.clearRect(0, 0, 512, 128)
    context.fillStyle = '#f0eee9'
    context.font = '600 54px Georgia, "Times New Roman", serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText('FATIMA', 256, 56)

    context.fillStyle = 'rgba(224, 221, 214, 0.66)'
    context.font = '400 18px Georgia, "Times New Roman", serif'
    context.fillText('L E N S', 256, 98)
  })

  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  return texture
}

function createGlintTexture(
  renderer: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const texture = createCanvasTexture(128, 128, (context) => {
    const gradient = context.createRadialGradient(54, 72, 2, 54, 72, 58)
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.92)')
    gradient.addColorStop(0.18, 'rgba(221, 236, 244, 0.56)')
    gradient.addColorStop(0.52, 'rgba(154, 185, 202, 0.14)')
    gradient.addColorStop(1, 'rgba(154, 185, 202, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)

    context.globalCompositeOperation = 'destination-out'
    context.beginPath()
    context.arc(82, 42, 48, 0, Math.PI * 2)
    context.fill()
  })

  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  return texture
}

function addPart(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...position)
  parent.add(mesh)
  return mesh
}

export function initCameraShowcase(
  onCameraActivate: (focusReturnTarget: HTMLElement) => void,
): () => void {
  const stage = document.querySelector<HTMLElement>('[data-camera-showcase]')

  if (!stage) return () => {}

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')

  let renderer: THREE.WebGLRenderer

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
  } catch (error) {
    console.warn(
      'The 3D camera showcase is disabled because WebGL is unavailable.',
      error,
    )
    return () => {}
  }

  stage.append(canvas)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO))
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 40)
  camera.position.set(0, 0.62, 5)

  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  const roomEnvironment = new RoomEnvironment()
  const environmentTarget = pmremGenerator.fromScene(roomEnvironment, 0.04)
  scene.environment = environmentTarget.texture
  scene.environmentIntensity = 0.58
  roomEnvironment.dispose()
  pmremGenerator.dispose()

  scene.add(new THREE.HemisphereLight('#e5e0d7', '#0c0c0d', 0.7))

  const warmKeyLight = new THREE.DirectionalLight('#ffe8ca', 2.35)
  warmKeyLight.position.set(-3.8, 4.6, 5.5)
  scene.add(warmKeyLight)

  const silverFillLight = new THREE.DirectionalLight('#d5e0e8', 1.5)
  silverFillLight.position.set(4.2, 2.2, 3)
  scene.add(silverFillLight)

  const rimLight = new THREE.PointLight('#edf2f5', 11, 14, 2)
  rimLight.position.set(2.6, 2.3, -3.4)
  scene.add(rimLight)

  const lensLight = new THREE.PointLight('#f0d0a0', 5, 7, 2)
  lensLight.position.set(-1.8, 0.9, 2.3)
  scene.add(lensLight)

  const textures = new Set<THREE.Texture>()
  const trackTexture = <Texture extends THREE.Texture>(
    texture: Texture,
  ): Texture => {
    textures.add(texture)
    return texture
  }

  const leatherTexture = trackTexture(createLeatherTexture(renderer))
  const knurlTexture = trackTexture(createKnurlTexture(renderer))
  const brandTexture = trackTexture(createBrandTexture(renderer))
  const glintTexture = trackTexture(createGlintTexture(renderer))

  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: '#303135',
    metalness: 0.64,
    roughness: 0.34,
    clearcoat: 0.28,
    clearcoatRoughness: 0.45,
  })

  const leatherMaterial = new THREE.MeshStandardMaterial({
    color: '#191a1c',
    metalness: 0.08,
    roughness: 0.78,
    bumpMap: leatherTexture,
    bumpScale: 0.02,
  })

  const satinSilverMaterial = new THREE.MeshPhysicalMaterial({
    color: '#c3c4c3',
    metalness: 0.94,
    roughness: 0.21,
    clearcoat: 0.24,
    clearcoatRoughness: 0.3,
  })

  const darkMetalMaterial = new THREE.MeshStandardMaterial({
    color: '#1a1c1f',
    metalness: 0.86,
    roughness: 0.28,
  })

  const knurledMaterial = new THREE.MeshStandardMaterial({
    color: '#202226',
    metalness: 0.72,
    roughness: 0.36,
    bumpMap: knurlTexture,
    bumpScale: 0.024,
  })

  const warmMetalMaterial = new THREE.MeshStandardMaterial({
    color: '#b7986a',
    metalness: 0.82,
    roughness: 0.27,
  })

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: '#11191d',
    metalness: 0.38,
    roughness: 0.032,
    clearcoat: 1,
    clearcoatRoughness: 0.028,
    iridescence: 0.46,
    iridescenceIOR: 1.32,
    iridescenceThicknessMinimum: 120,
    iridescenceThicknessMaximum: 380,
    envMapIntensity: 2.4,
  })

  const darkGlassMaterial = new THREE.MeshStandardMaterial({
    color: '#171b1d',
    metalness: 0.8,
    roughness: 0.12,
    side: THREE.DoubleSide,
  })

  const cameraModel = new THREE.Group()
  cameraModel.scale.setScalar(CAMERA_MODEL_SCALE)
  cameraModel.rotation.set(0.02, -0.36, 0)
  scene.add(cameraModel)

  // Main body and metal plates.
  addPart(
    cameraModel,
    new RoundedBoxGeometry(2.95, 1.7, 0.95, 6, 0.12),
    bodyMaterial,
  )
  addPart(
    cameraModel,
    new RoundedBoxGeometry(2.9, 0.22, 0.92, 5, 0.07),
    satinSilverMaterial,
    [0, 0.86, 0],
  )
  addPart(
    cameraModel,
    new RoundedBoxGeometry(2.86, 0.12, 0.88, 4, 0.045),
    darkMetalMaterial,
    [0, -0.88, 0],
  )
  addPart(
    cameraModel,
    new RoundedBoxGeometry(2.4, 1.18, 0.06, 5, 0.055),
    leatherMaterial,
    [-0.16, -0.06, 0.49],
  )

  // Moulded handgrip with a fine silver seam and subtle grip ridges.
  addPart(
    cameraModel,
    new RoundedBoxGeometry(0.48, 1.32, 0.46, 6, 0.12),
    leatherMaterial,
    [1.13, -0.06, 0.31],
  )
  addPart(
    cameraModel,
    new RoundedBoxGeometry(0.02, 1.08, 0.016, 3, 0.006),
    satinSilverMaterial,
    [0.9, -0.04, 0.535],
  )

  for (let index = 0; index < 3; index += 1) {
    addPart(
      cameraModel,
      new RoundedBoxGeometry(0.014, 0.98, 0.014, 2, 0.005),
      darkMetalMaterial,
      [1.03 + index * 0.085, -0.05, 0.548],
    )
  }

  // Strap lugs.
  for (const side of [-1, 1]) {
    addPart(
      cameraModel,
      new RoundedBoxGeometry(0.13, 0.22, 0.16, 3, 0.035),
      darkMetalMaterial,
      [side * 1.51, 0.44, -0.12],
    )

    const lugRing = addPart(
      cameraModel,
      new THREE.TorusGeometry(0.075, 0.015, 8, 22),
      satinSilverMaterial,
      [side * 1.58, 0.44, -0.12],
    )
    lugRing.rotation.y = Math.PI / 2
  }

  // Viewfinder housing and hot shoe.
  addPart(
    cameraModel,
    new RoundedBoxGeometry(0.6, 0.2, 0.42, 4, 0.055),
    darkMetalMaterial,
    [-0.62, 0.98, -0.04],
  )
  addPart(
    cameraModel,
    new RoundedBoxGeometry(0.5, 0.022, 0.32, 2, 0.009),
    satinSilverMaterial,
    [-0.62, 1.085, -0.04],
  )
  addPart(
    cameraModel,
    new RoundedBoxGeometry(0.5, 0.055, 0.34, 3, 0.014),
    darkMetalMaterial,
    [-0.03, 0.995, -0.02],
  )

  for (const side of [-1, 1]) {
    addPart(
      cameraModel,
      new THREE.BoxGeometry(0.52, 0.042, 0.028),
      satinSilverMaterial,
      [-0.03, 1.035, -0.02 + side * 0.14],
    )
  }

  addPart(
    cameraModel,
    new THREE.BoxGeometry(0.12, 0.02, 0.07),
    warmMetalMaterial,
    [-0.03, 1.055, -0.02],
  )

  // Shutter release.
  addPart(
    cameraModel,
    new THREE.CylinderGeometry(0.16, 0.17, 0.065, 32),
    darkMetalMaterial,
    [1.02, 1.02, 0.1],
  )
  const shutterRing = addPart(
    cameraModel,
    new THREE.TorusGeometry(0.115, 0.014, 8, 32),
    warmMetalMaterial,
    [1.02, 1.06, 0.1],
  )
  shutterRing.rotation.x = Math.PI / 2
  addPart(
    cameraModel,
    new THREE.CylinderGeometry(0.1, 0.11, 0.055, 32),
    satinSilverMaterial,
    [1.02, 1.075, 0.1],
  )

  // Mode and exposure dials.
  addPart(
    cameraModel,
    new THREE.CylinderGeometry(0.16, 0.17, 0.08, 40),
    knurledMaterial,
    [0.58, 1.015, -0.17],
  )
  addPart(
    cameraModel,
    new THREE.CylinderGeometry(0.13, 0.13, 0.025, 32),
    satinSilverMaterial,
    [0.58, 1.067, -0.17],
  )
  addPart(
    cameraModel,
    new THREE.BoxGeometry(0.012, 0.006, 0.05),
    darkMetalMaterial,
    [0.58, 1.083, -0.23],
  )

  addPart(
    cameraModel,
    new THREE.CylinderGeometry(0.12, 0.13, 0.07, 36),
    knurledMaterial,
    [-1.11, 1.01, -0.12],
  )
  addPart(
    cameraModel,
    new THREE.CylinderGeometry(0.09, 0.09, 0.022, 28),
    satinSilverMaterial,
    [-1.11, 1.056, -0.12],
  )

  // Front branding and small body details.
  const brandMaterial = new THREE.MeshBasicMaterial({
    map: brandTexture,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    toneMapped: false,
  })
  const brand = new THREE.Mesh(
    new THREE.PlaneGeometry(0.66, 0.165),
    brandMaterial,
  )
  brand.position.set(-1.04, 0.58, 0.523)
  cameraModel.add(brand)

  const afLamp = addPart(
    cameraModel,
    new THREE.CircleGeometry(0.045, 24),
    new THREE.MeshBasicMaterial({
      color: '#f1d5ac',
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    }),
    [-1.14, 0.18, 0.524],
  )
  afLamp.renderOrder = 2

  const lampRim = addPart(
    cameraModel,
    new THREE.TorusGeometry(0.061, 0.009, 8, 28),
    satinSilverMaterial,
    [-1.14, 0.18, 0.522],
  )
  lampRim.renderOrder = 2

  const releaseButton = addPart(
    cameraModel,
    new THREE.CylinderGeometry(0.06, 0.06, 0.035, 24),
    satinSilverMaterial,
    [-0.84, -0.08, 0.53],
  )
  releaseButton.rotation.x = Math.PI / 2

  // Layered lens assembly.
  const lensGroup = new THREE.Group()
  lensGroup.position.set(0, -0.04, 0.46)
  cameraModel.add(lensGroup)

  const addLensCylinder = (
    topRadius: number,
    bottomRadius: number,
    height: number,
    z: number,
    material: THREE.Material,
    segments = 64,
  ): THREE.Mesh => {
    const mesh = addPart(
      lensGroup,
      new THREE.CylinderGeometry(
        topRadius,
        bottomRadius,
        height,
        segments,
        1,
        false,
      ),
      material,
      [0, 0, z],
    )
    mesh.rotation.x = Math.PI / 2
    return mesh
  }

  addLensCylinder(0.76, 0.78, 0.18, 0.02, darkMetalMaterial)
  addLensCylinder(0.71, 0.71, 0.055, 0.115, satinSilverMaterial)
  addLensCylinder(0.65, 0.67, 0.17, 0.21, darkMetalMaterial)
  addLensCylinder(0.67, 0.67, 0.3, 0.45, knurledMaterial, 80)

  const focusRingTop = addPart(
    lensGroup,
    new THREE.TorusGeometry(0.672, 0.009, 8, 72),
    satinSilverMaterial,
    [0, 0, 0.605],
  )
  focusRingTop.renderOrder = 1

  addLensCylinder(0.69, 0.69, 0.05, 0.62, satinSilverMaterial)
  addLensCylinder(0.65, 0.65, 0.23, 0.76, knurledMaterial, 80)
  addLensCylinder(0.68, 0.68, 0.045, 0.895, satinSilverMaterial)
  addLensCylinder(0.6, 0.62, 0.14, 0.985, darkMetalMaterial)

  const silverLip = addPart(
    lensGroup,
    new THREE.TorusGeometry(0.565, 0.045, 12, 80),
    satinSilverMaterial,
    [0, 0, 1.075],
  )
  silverLip.renderOrder = 1

  const innerBarrel = addLensCylinder(
    0.45,
    0.54,
    0.18,
    1.02,
    darkGlassMaterial,
    56,
  )
  innerBarrel.renderOrder = 1

  const innerAccent = addPart(
    lensGroup,
    new THREE.TorusGeometry(0.47, 0.012, 8, 72),
    warmMetalMaterial,
    [0, 0, 1.1],
  )
  innerAccent.renderOrder = 2

  const lensGlass = addPart(
    lensGroup,
    new THREE.CircleGeometry(0.44, 64),
    glassMaterial,
    [0, 0, 1.105],
  )
  lensGlass.renderOrder = 2

  const glintMaterial = new THREE.MeshBasicMaterial({
    map: glintTexture,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  const lensGlint = addPart(
    lensGroup,
    new THREE.CircleGeometry(0.43, 64),
    glintMaterial,
    [0, 0, 1.108],
  )
  lensGlint.renderOrder = 3

  const highlightMaterial = new THREE.MeshBasicMaterial({
    color: '#dfe8ec',
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  })
  const upperHighlight = addPart(
    lensGroup,
    new THREE.RingGeometry(
      0.31,
      0.375,
      64,
      1,
      Math.PI * 0.55,
      Math.PI * 0.45,
    ),
    highlightMaterial,
    [0, 0, 1.112],
  )
  upperHighlight.renderOrder = 4

  const lowerHighlight = addPart(
    lensGroup,
    new THREE.RingGeometry(
      0.17,
      0.22,
      48,
      1,
      -Math.PI * 0.45,
      Math.PI * 0.26,
    ),
    new THREE.MeshBasicMaterial({
      color: '#cbd8de',
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
    [0, 0, 1.112],
  )
  lowerHighlight.renderOrder = 4

  const raycaster = new THREE.Raycaster()
  const raycastPointer = new THREE.Vector2()
  let isCameraHovered = false
  let shutterPulse = 0
  let pressedPointerId: number | null = null

  const isCameraAtPoint = (event: PointerEvent): boolean => {
    const bounds = canvas.getBoundingClientRect()
    if (
      bounds.width <= 0 ||
      bounds.height <= 0 ||
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      return false
    }

    raycastPointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    cameraModel.updateMatrixWorld(true)
    raycaster.setFromCamera(raycastPointer, camera)
    return raycaster.intersectObject(cameraModel, true).length > 0
  }

  const resize = () => {
    const bounds = stage.getBoundingClientRect()
    const width = Math.max(bounds.width, 1)
    const height = Math.max(bounds.height, 1)
    const aspect = width / height
    const halfFov = THREE.MathUtils.degToRad(CAMERA_FOV / 2)
    const distance = THREE.MathUtils.clamp(
      TARGET_VIEW_WIDTH / (2 * Math.tan(halfFov) * aspect),
      4.4,
      6.6,
    )

    camera.aspect = aspect
    camera.position.set(0, 0.62, distance)
    camera.lookAt(0, -0.04, 0)
    camera.updateProjectionMatrix()

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO),
    )
    renderer.setSize(width, height, false)
    renderer.render(scene, camera)
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const isLowPower =
    window.matchMedia('(max-width: 760px)').matches ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)
  const frameInterval = 1000 / (isLowPower ? 30 : 60)
  const pointer = new THREE.Vector2()

  let visible = false
  let pageVisible = document.visibilityState === 'visible'
  let disposed = false
  let animationFrame: number | null = null
  let lastRenderTime = 0
  let elapsed = 0
  let previousTime = 0
  let scrollTilt = 0
  let resizeObserver: ResizeObserver | null = null
  let intersectionObserver: IntersectionObserver | null = null

  const updateScrollTilt = () => {
    const bounds = stage.getBoundingClientRect()
    const progress = THREE.MathUtils.clamp(
      (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height),
      0,
      1,
    )
    scrollTilt = (progress - 0.5) * 0.16
  }

  const animate = (time: number) => {
    animationFrame = null

    if (
      disposed ||
      !visible ||
      !pageVisible ||
      reducedMotion.matches
    ) {
      return
    }

    if (!previousTime) previousTime = time
    const delta = Math.min((time - previousTime) / 1000, 0.05)
    previousTime = time
    elapsed += delta

    const damping = 1 - Math.exp(-delta * 7.5)
    const baseRotationY = -0.36 + scrollTilt
    const targetRotationX = 0.02 + pointer.y * 0.15
    const targetRotationY = baseRotationY + pointer.x * 0.28
    const targetRotationZ = pointer.x * -0.03
    const idleLift = Math.sin(elapsed * 0.7) * 0.024
    shutterPulse *= Math.exp(-delta * 5.5)

    cameraModel.rotation.x +=
      (targetRotationX - cameraModel.rotation.x) * damping
    cameraModel.rotation.y +=
      (targetRotationY - cameraModel.rotation.y) * damping
    cameraModel.rotation.z +=
      (targetRotationZ - cameraModel.rotation.z) * damping
    cameraModel.position.x += (pointer.x * 0.055 - cameraModel.position.x) * damping
    cameraModel.position.y +=
      (idleLift - pointer.y * 0.03 - cameraModel.position.y) * damping
    cameraModel.scale.setScalar(
      CAMERA_MODEL_SCALE *
        (1 + (isCameraHovered ? 0.035 : 0) + shutterPulse * 0.05),
    )
    lensLight.intensity +=
      (LENS_LIGHT_BASE_INTENSITY +
        (isCameraHovered ? 1.5 : 0) +
        shutterPulse * 7 -
        lensLight.intensity) *
      damping

    if (time - lastRenderTime >= frameInterval) {
      lastRenderTime = time
      renderer.render(scene, camera)
    }

    animationFrame = window.requestAnimationFrame(animate)
  }

  const requestAnimation = () => {
    if (
      disposed ||
      !visible ||
      !pageVisible ||
      reducedMotion.matches ||
      animationFrame !== null
    ) {
      return
    }

    previousTime = 0
    animationFrame = window.requestAnimationFrame(animate)
  }

  const stopAnimation = () => {
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame)
      animationFrame = null
    }
  }

  const renderStaticFrame = () => {
    cameraModel.rotation.set(0.02, -0.36 + scrollTilt, 0)
    cameraModel.position.set(0, 0, 0)
    cameraModel.scale.setScalar(
      CAMERA_MODEL_SCALE * (1 + (isCameraHovered ? 0.035 : 0)),
    )
    lensLight.intensity =
      LENS_LIGHT_BASE_INTENSITY + (isCameraHovered ? 1.5 : 0)
    renderer.render(scene, camera)
  }

  const setCameraHovered = (hovered: boolean) => {
    if (hovered === isCameraHovered) return
    isCameraHovered = hovered
    stage.classList.toggle('is-camera-hovered', hovered)
    canvas.style.cursor = hovered ? 'pointer' : ''

    if (reducedMotion.matches) {
      renderStaticFrame()
    } else {
      requestAnimation()
    }
  }

  const activateCamera = () => {
    shutterPulse = reducedMotion.matches ? 0 : 1
    onCameraActivate(stage)

    if (reducedMotion.matches) {
      renderStaticFrame()
    } else {
      requestAnimation()
    }
  }

  const handleCanvasPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
    setCameraHovered(isCameraAtPoint(event))
  }

  const handleCanvasPointerLeave = () => {
    pressedPointerId = null
    setCameraHovered(false)
  }

  const handleCanvasPointerDown = (event: PointerEvent) => {
    pressedPointerId = isCameraAtPoint(event) ? event.pointerId : null
  }

  const handleCanvasPointerUp = (event: PointerEvent) => {
    const activated =
      pressedPointerId === event.pointerId && isCameraAtPoint(event)
    pressedPointerId = null
    if (activated) activateCamera()
  }

  const handleCanvasPointerCancel = () => {
    pressedPointerId = null
  }

  const handleStageKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    activateCamera()
  }

  const handleStageClick = (event: MouseEvent) => {
    if (event.detail === 0) activateCamera()
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (
      !visible ||
      reducedMotion.matches ||
      (event.pointerType !== 'mouse' && event.pointerType !== 'pen')
    ) {
      return
    }

    const bounds = stage.getBoundingClientRect()
    const marginX = bounds.width * 0.4
    const marginY = bounds.height * 0.65
    const isNear =
      event.clientX >= bounds.left - marginX &&
      event.clientX <= bounds.right + marginX &&
      event.clientY >= bounds.top - marginY &&
      event.clientY <= bounds.bottom + marginY

    if (!isNear) {
      pointer.set(0, 0)
      return
    }

    pointer.set(
      THREE.MathUtils.clamp(
        (event.clientX - bounds.left - bounds.width / 2) /
          (bounds.width / 2),
        -1,
        1,
      ),
      THREE.MathUtils.clamp(
        (event.clientY - bounds.top - bounds.height / 2) /
          (bounds.height / 2),
        -1,
        1,
      ),
    )
  }

  const handlePointerLeave = () => pointer.set(0, 0)

  const handleVisibilityChange = () => {
    pageVisible = document.visibilityState === 'visible'

    if (!pageVisible) {
      stopAnimation()
    } else {
      requestAnimation()
    }
  }

  const handleMotionChange = () => {
    if (reducedMotion.matches) {
      stopAnimation()
      renderStaticFrame()
    } else {
      requestAnimation()
    }
  }

  const handleScroll = () => {
    updateScrollTilt()

    if (reducedMotion.matches) {
      renderStaticFrame()
    }
  }

  if ('IntersectionObserver' in window) {
    intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting)

        if (!visible) {
          stopAnimation()
        } else {
          updateScrollTilt()
          renderer.render(scene, camera)
          requestAnimation()
        }
      },
      { threshold: 0.05 },
    )

    intersectionObserver.observe(stage)
  } else {
    visible = true
  }

  resize()
  updateScrollTilt()
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerleave', handlePointerLeave)
  canvas.addEventListener('pointermove', handleCanvasPointerMove, {
    passive: true,
  })
  canvas.addEventListener('pointerleave', handleCanvasPointerLeave)
  canvas.addEventListener('pointerdown', handleCanvasPointerDown)
  canvas.addEventListener('pointerup', handleCanvasPointerUp)
  canvas.addEventListener('pointercancel', handleCanvasPointerCancel)
  stage.addEventListener('keydown', handleStageKeydown)
  stage.addEventListener('click', handleStageClick)
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', resize, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange)
  reducedMotion.addEventListener('change', handleMotionChange)

  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(stage)
  }

  requestAnimation()

  const cleanup = () => {
    if (disposed) return
    disposed = true
    stopAnimation()

    intersectionObserver?.disconnect()
    resizeObserver?.disconnect()
    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerleave', handlePointerLeave)
    canvas.removeEventListener('pointermove', handleCanvasPointerMove)
    canvas.removeEventListener('pointerleave', handleCanvasPointerLeave)
    canvas.removeEventListener('pointerdown', handleCanvasPointerDown)
    canvas.removeEventListener('pointerup', handleCanvasPointerUp)
    canvas.removeEventListener('pointercancel', handleCanvasPointerCancel)
    stage.removeEventListener('keydown', handleStageKeydown)
    stage.removeEventListener('click', handleStageClick)
    stage.classList.remove('is-camera-hovered')
    window.removeEventListener('scroll', handleScroll)
    window.removeEventListener('resize', resize)
    window.removeEventListener('pagehide', handlePageHide)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    reducedMotion.removeEventListener('change', handleMotionChange)

    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()

    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        geometries.add(object.geometry)
        const meshMaterials = Array.isArray(object.material)
          ? object.material
          : [object.material]
        meshMaterials.forEach((material) => materials.add(material))
      }
    })

    geometries.forEach((geometry) => geometry.dispose())
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())

    scene.environment = null
    environmentTarget.texture.dispose()
    environmentTarget.dispose()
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
