import './style.css'
import { initCameraCursor } from './ui/camera-cursor'
import { initWelcomeCard } from './ui/welcome-card'

initCameraCursor()
const openWelcomeCard = initWelcomeCard()

void import('./three/ambient-particles')
  .then(({ initAmbientParticles }) => initAmbientParticles())
  .catch((error: unknown) => {
    console.error('Unable to load the ambient particle effect.', error)
  })

void import('./three/camera-showcase')
  .then(({ initCameraShowcase }) => initCameraShowcase(openWelcomeCard))
  .catch((error: unknown) => {
    console.error('Unable to load the 3D camera showcase.', error)
  })
