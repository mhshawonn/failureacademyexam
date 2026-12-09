import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  BoxGeometry,
  Quaternion,
  Scene,
  SphereGeometry,
  SpotLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  PointLight,
} from 'three'

/**
 * "Study at night" — the hero diorama, built entirely from primitives and
 * canvas textures (no model files to download). One scene, one canvas.
 * The same student builder also produces the greeting-card portrait.
 */

export const PALETTE = {
  crimson: '#C60024',
  deepCrimson: '#A9001F',
  bg: '#090909',
  skin: '#c88a62',
  hair: '#141212',
  hoodie: '#232326',
  desk: '#2b211d',
  metal: '#1b1b1d',
  paper: '#ecebe6',
}

const mat = (color: string, roughness = 0.65, metalness = 0, extra: Partial<MeshStandardMaterial> = {}) =>
  Object.assign(new MeshStandardMaterial({ color: new Color(color), roughness, metalness }), extra)

function shadowed<T extends Mesh>(m: T, cast = true, receive = true): T {
  m.castShadow = cast
  m.receiveShadow = receive
  return m
}

function at<T extends Mesh>(m: T, x: number | Vector3, y = 0, z = 0): T {
  if (x instanceof Vector3) m.position.copy(x)
  else m.position.set(x, y, z)
  return m
}

/** A capsule spanning two points (for limbs). */
function limb(a: Vector3, b: Vector3, radius: number, material: MeshStandardMaterial) {
  const dir = new Vector3().subVectors(b, a)
  const len = dir.length()
  const m = shadowed(new Mesh(new CapsuleGeometry(radius, Math.max(0.001, len), 6, 14), material))
  m.position.copy(a).addScaledVector(dir, 0.5)
  m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()))
  return m
}

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

// ───────────────────────── Student ─────────────────────────

export interface StudentParts {
  root: Group
  torso: Mesh
  head: Group
  eyes: Mesh[]
  writingHand?: Group
  wavingArm?: Group
  shoulderR?: Vector3
}

function buildHead(materials: Record<string, MeshStandardMaterial>) {
  const head = new Group()
  const skull = shadowed(new Mesh(new SphereGeometry(0.3, 40, 30), materials.skin))
  skull.scale.set(1, 1.04, 0.96)
  head.add(skull)

  // Hair: a cap tilted back so the forehead shows, plus a soft fringe.
  const cap = shadowed(new Mesh(new SphereGeometry(0.318, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), materials.hair))
  cap.rotation.x = -0.42
  cap.position.set(0, 0.03, -0.015)
  head.add(cap)
  for (const [x, rz, s] of [
    [-0.13, 0.5, 1],
    [-0.02, 0.15, 1.15],
    [0.11, -0.35, 0.95],
  ] as const) {
    const tuft = shadowed(new Mesh(new SphereGeometry(0.1, 20, 14), materials.hair))
    tuft.scale.set(1.25 * s, 0.55, 0.7)
    tuft.position.set(x, 0.205, 0.2)
    tuft.rotation.set(0.5, 0, rz)
    head.add(tuft)
  }

  // Face: eyes with catch-lights, determined brows, nose, small smile.
  const eyes: Mesh[] = []
  for (const s of [-1, 1]) {
    const eye = new Mesh(new SphereGeometry(0.036, 20, 14), materials.eye)
    eye.scale.set(1, 1.15, 0.45)
    eye.position.set(0.105 * s, 0.0, 0.272)
    const glint = new Mesh(new SphereGeometry(0.009, 8, 6), materials.glint)
    glint.position.set(0.012, 0.014, 0.03)
    eye.add(glint)
    head.add(eye)
    eyes.push(eye)
    const brow = new Mesh(new BoxGeometry(0.1, 0.02, 0.02), materials.hair)
    brow.position.set(0.105 * s, 0.085, 0.27)
    brow.rotation.set(-0.25, 0, -0.16 * s)
    head.add(brow)
    const ear = shadowed(new Mesh(new SphereGeometry(0.06, 16, 12), materials.skin))
    ear.scale.set(0.55, 1, 0.8)
    ear.position.set(0.295 * s, -0.02, 0)
    head.add(ear)
    const cheek = new Mesh(new SphereGeometry(0.04, 12, 10), materials.blush)
    cheek.scale.set(1, 0.6, 0.3)
    cheek.position.set(0.155 * s, -0.075, 0.24)
    head.add(cheek)
  }
  const nose = shadowed(new Mesh(new SphereGeometry(0.032, 16, 12), materials.skin))
  nose.position.set(0, -0.055, 0.3)
  head.add(nose)
  const smile = new Mesh(new TorusGeometry(0.045, 0.007, 8, 24, Math.PI * 0.8), materials.mouth)
  smile.position.set(0, -0.125, 0.272)
  smile.rotation.set(-0.15, 0, Math.PI + Math.PI * 0.1)
  head.add(smile)

  // Headphones: dark band, crimson cups — the signature accent.
  const band = shadowed(new Mesh(new TorusGeometry(0.335, 0.024, 10, 48, Math.PI), materials.metal))
  band.rotation.set(0, 0, 0)
  band.position.set(0, 0.0, -0.02)
  head.add(band)
  for (const s of [-1, 1]) {
    const cup = shadowed(new Mesh(new CylinderGeometry(0.095, 0.095, 0.075, 28), materials.crimson))
    cup.rotation.z = Math.PI / 2
    cup.position.set(0.33 * s, -0.01, -0.02)
    head.add(cup)
    const pad = new Mesh(new TorusGeometry(0.07, 0.018, 10, 28), materials.metal)
    pad.rotation.y = Math.PI / 2
    pad.position.set(0.37 * s, -0.01, -0.02)
    head.add(pad)
  }
  return { head, eyes }
}

function studentMaterials() {
  return {
    skin: mat(PALETTE.skin, 0.55),
    hair: mat(PALETTE.hair, 0.5),
    hoodie: mat(PALETTE.hoodie, 0.85),
    eye: mat('#0b0b0c', 0.2),
    glint: mat('#ffffff', 0.2, 0, { emissive: new Color('#ffffff'), emissiveIntensity: 0.8 }),
    blush: mat('#d9776b', 0.8, 0, { transparent: true, opacity: 0.35 }),
    mouth: mat('#5a2626', 0.6),
    metal: mat(PALETTE.metal, 0.35, 0.6),
    crimson: mat(PALETTE.crimson, 0.4, 0.1),
    pen: mat(PALETTE.crimson, 0.3, 0.3),
    string: mat('#e8e6e1', 0.7),
  }
}

/** Seated, leaning over the desk, writing. Faces +z. */
export function buildSeatedStudent(): StudentParts {
  const m = studentMaterials()
  const root = new Group()

  const torso = shadowed(new Mesh(new CapsuleGeometry(0.22, 0.3, 8, 20), m.hoodie))
  torso.scale.set(1.1, 1, 0.82)
  torso.position.set(0, 0.98, -0.9)
  torso.rotation.x = 0.28
  root.add(torso)
  // Hoodie drawstrings
  for (const s of [-1, 1]) root.add(limb(new Vector3(0.05 * s, 1.16, -0.7), new Vector3(0.06 * s, 1.02, -0.66), 0.009, m.string))
  // Hood bunched at the back of the neck
  const hood = shadowed(new Mesh(new TorusGeometry(0.14, 0.06, 10, 24), m.hoodie))
  hood.rotation.x = Math.PI / 2 - 0.5
  hood.position.set(0, 1.22, -0.93)
  root.add(hood)

  const neck = shadowed(new Mesh(new CylinderGeometry(0.075, 0.08, 0.14, 16), m.skin))
  neck.position.set(0, 1.25, -0.83)
  neck.rotation.x = 0.35
  root.add(neck)

  const { head, eyes } = buildHead(m)
  head.position.set(0, 1.5, -0.74)
  head.rotation.x = 0.42 // looking down at the notebook
  root.add(head)

  // Legs (mostly under the desk)
  for (const s of [-1, 1]) {
    root.add(limb(new Vector3(0.12 * s, 0.6, -0.95), new Vector3(0.13 * s, 0.6, -0.5), 0.085, m.hoodie))
    root.add(limb(new Vector3(0.13 * s, 0.6, -0.5), new Vector3(0.13 * s, 0.12, -0.48), 0.075, mat('#1a1a1d', 0.8)))
  }

  // Resting arm (student's right, -x)
  root.add(limb(new Vector3(-0.25, 1.12, -0.86), new Vector3(-0.36, 0.86, -0.52), 0.075, m.hoodie))
  root.add(limb(new Vector3(-0.36, 0.86, -0.52), new Vector3(-0.16, 0.83, -0.18), 0.068, m.hoodie))
  const restHand = shadowed(new Mesh(new SphereGeometry(0.062, 18, 14), m.skin))
  restHand.scale.set(1.1, 0.7, 1.2)
  restHand.position.set(-0.13, 0.83, -0.12)
  root.add(restHand)

  // Writing arm (student's left, +x — the side the camera sees)
  root.add(limb(new Vector3(0.25, 1.12, -0.86), new Vector3(0.38, 0.86, -0.5), 0.075, m.hoodie))
  const writingHand = new Group()
  writingHand.position.set(0.17, 0.835, -0.1)
  const forearm = limb(new Vector3(0.38 - 0.17, 0.86 - 0.835, -0.5 + 0.1), new Vector3(0.02, 0.01, -0.06), 0.068, m.hoodie)
  writingHand.add(forearm)
  const hand = shadowed(new Mesh(new SphereGeometry(0.064, 18, 14), m.skin))
  hand.scale.set(1, 0.8, 1.15)
  writingHand.add(hand)
  const pen = shadowed(new Mesh(new CylinderGeometry(0.012, 0.008, 0.22, 12), m.pen))
  pen.position.set(-0.03, 0.04, 0.05)
  pen.rotation.set(0.6, 0, 0.55)
  writingHand.add(pen)
  const nib = new Mesh(new ConeGeometry(0.008, 0.03, 10), mat('#d4b26a', 0.3, 0.8))
  nib.position.set(-0.075, -0.035, 0.115)
  nib.rotation.set(0.6 + Math.PI, 0, 0.55)
  writingHand.add(nib)
  root.add(writingHand)

  return { root, torso, head, eyes, writingHand }
}

/** Standing half-portrait facing the camera; right arm is a separate group so it can wave. */
export function buildPortraitStudent(): StudentParts {
  const m = studentMaterials()
  const root = new Group()
  const torso = shadowed(new Mesh(new CapsuleGeometry(0.25, 0.42, 8, 24), m.hoodie))
  torso.scale.set(1.12, 1, 0.8)
  torso.position.set(0, 0.95, 0)
  root.add(torso)
  for (const s of [-1, 1]) root.add(limb(new Vector3(0.055 * s, 1.24, 0.2), new Vector3(0.065 * s, 1.06, 0.215), 0.01, m.string))
  const hood = shadowed(new Mesh(new TorusGeometry(0.15, 0.065, 10, 24), m.hoodie))
  hood.rotation.x = Math.PI / 2 - 0.2
  hood.position.set(0, 1.3, -0.06)
  root.add(hood)
  // Front pocket
  const pocket = new Mesh(new BoxGeometry(0.3, 0.12, 0.02), mat('#1d1d20', 0.9))
  pocket.position.set(0, 0.78, 0.2)
  root.add(pocket)

  const neck = shadowed(new Mesh(new CylinderGeometry(0.075, 0.08, 0.12, 16), m.skin))
  neck.position.set(0, 1.36, 0)
  root.add(neck)
  const { head, eyes } = buildHead(m)
  head.position.set(0, 1.62, 0.02)
  head.rotation.set(-0.04, 0, 0.06)
  root.add(head)

  // Left arm (viewer's right) holding a crimson notebook against the chest
  root.add(limb(new Vector3(0.29, 1.2, 0), new Vector3(0.36, 0.92, 0.06), 0.08, m.hoodie))
  root.add(limb(new Vector3(0.36, 0.92, 0.06), new Vector3(0.12, 0.88, 0.24), 0.072, m.hoodie))
  const book = shadowed(new Mesh(new BoxGeometry(0.3, 0.38, 0.05), m.crimson))
  book.position.set(0.17, 0.98, 0.26)
  book.rotation.set(0.05, -0.2, -0.12)
  root.add(book)
  const page = new Mesh(new BoxGeometry(0.29, 0.36, 0.045), mat(PALETTE.paper, 0.8))
  page.position.set(0.165, 0.98, 0.255)
  page.rotation.copy(book.rotation)
  root.add(page)
  const hand = shadowed(new Mesh(new SphereGeometry(0.066, 18, 14), m.skin))
  hand.position.set(0.1, 0.89, 0.28)
  root.add(hand)

  // Right arm (viewer's left): raised, waving — pivots at the shoulder.
  const shoulderR = new Vector3(-0.29, 1.2, 0.02)
  const wavingArm = new Group()
  wavingArm.position.copy(shoulderR)
  const elbow = new Vector3(-0.2, 0.18, 0.06)
  const wrist = new Vector3(-0.27, 0.48, 0.1)
  wavingArm.add(limb(new Vector3(0, 0, 0), elbow, 0.08, m.hoodie))
  wavingArm.add(limb(elbow, wrist, 0.072, m.hoodie))
  const palm = shadowed(new Mesh(new SphereGeometry(0.075, 20, 16), m.skin))
  palm.scale.set(0.95, 1.1, 0.55)
  palm.position.copy(wrist).add(new Vector3(-0.01, 0.07, 0.01))
  wavingArm.add(palm)
  for (let f = 0; f < 4; f++) {
    const finger = shadowed(new Mesh(new CapsuleGeometry(0.016, 0.06, 4, 8), m.skin))
    finger.position.copy(wrist).add(new Vector3(-0.05 + f * 0.032, 0.17 - Math.abs(f - 1.5) * 0.012, 0.01))
    finger.rotation.z = (f - 1.5) * 0.12
    wavingArm.add(finger)
  }
  const thumb = shadowed(new Mesh(new CapsuleGeometry(0.017, 0.05, 4, 8), m.skin))
  thumb.position.copy(wrist).add(new Vector3(0.06, 0.07, 0.02))
  thumb.rotation.z = -0.9
  wavingArm.add(thumb)
  root.add(wavingArm)

  return { root, torso, head, eyes, wavingArm, shoulderR }
}

// ───────────────────────── Props ─────────────────────────

function buildDesk() {
  const g = new Group()
  const wood = mat(PALETTE.desk, 0.55)
  const top = shadowed(new Mesh(new BoxGeometry(2.3, 0.07, 1.15), wood))
  top.position.set(0, 0.74, -0.05)
  g.add(top)
  const edge = new Mesh(new BoxGeometry(2.3, 0.012, 0.012), mat(PALETTE.crimson, 0.4, 0, { emissive: new Color(PALETTE.deepCrimson), emissiveIntensity: 0.35 }))
  edge.position.set(0, 0.775, 0.525)
  g.add(edge)
  for (const [x, z] of [
    [-1.08, 0.44],
    [1.08, 0.44],
    [-1.08, -0.54],
    [1.08, -0.54],
  ])
    g.add(at(shadowed(new Mesh(new BoxGeometry(0.06, 0.72, 0.06), mat('#141414', 0.5, 0.4))), x, 0.36, z))

  // Chair
  const chairMat = mat('#161618', 0.6, 0.2)
  g.add(at(shadowed(new Mesh(new BoxGeometry(0.58, 0.06, 0.52), chairMat)), 0, 0.46, -0.95))
  g.add(at(shadowed(new Mesh(new BoxGeometry(0.58, 0.62, 0.05), chairMat)), 0, 0.82, -1.24))
  g.add(at(new Mesh(new CylinderGeometry(0.03, 0.03, 0.42, 10), chairMat), 0, 0.23, -0.95))
  return g
}

function buildNotebook() {
  const g = new Group()
  const lines = canvasTexture(512, 360, (c) => {
    c.fillStyle = PALETTE.paper
    c.fillRect(0, 0, 512, 360)
    c.strokeStyle = 'rgba(80,110,160,0.35)'
    c.lineWidth = 2
    for (let y = 40; y < 360; y += 26) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(512, y)
      c.stroke()
    }
    c.strokeStyle = 'rgba(198,0,36,0.55)'
    c.beginPath()
    c.moveTo(50, 0)
    c.lineTo(50, 360)
    c.stroke()
    // A few "handwritten" strokes + formulas
    c.fillStyle = 'rgba(30,30,40,0.75)'
    c.font = 'italic 26px Georgia, serif'
    c.fillText('∫ x² dx = x³/3 + C', 64, 86)
    c.fillText('F = ma', 64, 138)
    c.fillText('pH = −log[H⁺]', 64, 190)
    c.strokeStyle = 'rgba(30,30,40,0.55)'
    c.lineWidth = 2.5
    for (let y = 240; y < 330; y += 26) {
      c.beginPath()
      c.moveTo(64, y - 6)
      for (let x = 64; x < 64 + 180 + (y % 3) * 60; x += 12) c.lineTo(x, y - 6 + Math.sin(x * 0.35) * 3)
      c.stroke()
    }
  })
  const paper = mat(PALETTE.paper, 0.85, 0, { map: lines })
  const cover = mat(PALETTE.deepCrimson, 0.55)
  for (const s of [-1, 1]) {
    const pg = shadowed(new Mesh(new BoxGeometry(0.3, 0.012, 0.4), [mat(PALETTE.paper, 0.9), mat(PALETTE.paper, 0.9), paper, cover, mat(PALETTE.paper, 0.9), mat(PALETTE.paper, 0.9)]))
    pg.position.set(0.152 * s, 0, 0)
    pg.rotation.z = -0.035 * s
    g.add(pg)
  }
  g.position.set(0.05, 0.786, -0.12)
  g.rotation.y = 0.12
  return g
}

function buildBooks() {
  const g = new Group()
  const spine = (bg: string, fg: string) =>
    canvasTexture(256, 64, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 256, 64)
      c.fillStyle = fg
      c.fillRect(18, 0, 6, 64)
      c.fillRect(232, 0, 6, 64)
      c.globalAlpha = 0.6
      c.fillRect(60, 26, 120, 10)
    })
  const specs: [string, string, number, number, number][] = [
    [PALETTE.deepCrimson, '#f5f5f5', 0.46, 0.085, 0.32],
    ['#262628', '#C60024', 0.42, 0.075, 0.3],
    ['#d8d3ca', '#262628', 0.4, 0.07, 0.28],
  ]
  let y = 0.775
  specs.forEach(([bg, fg, w, h, d], i) => {
    const side = mat(bg, 0.7, 0, { map: spine(bg, fg) })
    const plain = mat(bg, 0.7)
    const pages = mat('#efeae0', 0.9)
    const b = shadowed(new Mesh(new BoxGeometry(w, h, d), [pages, plain, plain, plain, side, plain]))
    y += h / 2
    b.position.set(0.78 + (i - 1) * 0.02, y, -0.28 + (i % 2) * 0.03)
    b.rotation.y = 0.25 - i * 0.18
    y += h / 2
    g.add(b)
  })
  // One upright book leaning against the stack
  const up = shadowed(new Mesh(new BoxGeometry(0.06, 0.36, 0.27), mat('#1f1f22', 0.7)))
  up.position.set(1.02, 0.95, -0.3)
  up.rotation.z = -0.12
  g.add(up)
  return g
}

function buildLamp() {
  const g = new Group()
  const metal = mat('#18181a', 0.35, 0.7)
  const base = shadowed(new Mesh(new CylinderGeometry(0.13, 0.15, 0.035, 32), metal))
  base.position.set(-0.78, 0.795, -0.36)
  g.add(base)
  const j1 = new Vector3(-0.78, 0.81, -0.36)
  const j2 = new Vector3(-0.86, 1.36, -0.46)
  const j3 = new Vector3(-0.45, 1.56, -0.28)
  g.add(limb(j1, j2, 0.018, metal))
  g.add(limb(j2, j3, 0.018, metal))
  for (const j of [j2, j3]) g.add(at(new Mesh(new SphereGeometry(0.032, 14, 10), mat(PALETTE.crimson, 0.4, 0.2)), j))

  const target = new Vector3(0.05, 0.79, -0.12)
  const shade = shadowed(new Mesh(new ConeGeometry(0.16, 0.22, 32, 1, true), mat('#121214', 0.4, 0.5, { side: 2 })))
  const shadeDir = new Vector3().subVectors(target, j3).normalize()
  shade.position.copy(j3).addScaledVector(shadeDir, 0.08)
  // Cone apex is +y, opening at -y: aim the opening at the notebook.
  shade.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), shadeDir)
  g.add(shade)
  const bulbPos = j3.clone().addScaledVector(shadeDir, 0.15)
  const bulb = new Mesh(new SphereGeometry(0.05, 18, 14), mat('#fff3dc', 0.2, 0, { emissive: new Color('#ffe2b0'), emissiveIntensity: 2.2 }))
  bulb.position.copy(bulbPos)
  g.add(bulb)
  return { group: g, bulbPos, target }
}

function symbolSprite(text: string, color: string, size: number) {
  const tex = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `600 ${text.length > 3 ? 70 : 120}px Georgia, "Times New Roman", serif`
    c.fillText(text, 128, 134)
  })
  const s = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.85 }))
  s.scale.set(size, size, size)
  return s
}

// ───────────────────────── Scenes ─────────────────────────

export interface StudyScene {
  scene: Scene
  camera: PerspectiveCamera
  update: (t: number) => void
  setPointer: (x: number, y: number) => void
  setScroll: (p: number) => void
  dispose: () => void
}

export function createStudyScene(aspect: number): StudyScene {
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, aspect, 0.1, 50)
  const lookAt = new Vector3(-0.05, 0.98, -0.3)
  const camBase = new Vector3(3.3, 2.3, 4.2)
  camera.position.copy(camBase)
  camera.lookAt(lookAt)

  // Floor: catches shadows and melts into the page's black.
  // No floor plane: the desk stands in the page's black, so the canvas has no visible edge.

  scene.add(buildDesk())
  scene.add(buildNotebook())
  scene.add(buildBooks())
  const lamp = buildLamp()
  scene.add(lamp.group)
  const student = buildSeatedStudent()
  scene.add(student.root)

  // Mug
  const mug = shadowed(new Mesh(new CylinderGeometry(0.075, 0.068, 0.16, 28), mat('#ededed', 0.5)))
  mug.position.set(0.62, 0.855, 0.22)
  scene.add(mug)
  const handle = shadowed(new Mesh(new TorusGeometry(0.045, 0.012, 8, 20), mat('#ededed', 0.5)))
  handle.position.set(0.7, 0.86, 0.22)
  scene.add(handle)

  // Lights: dim base, warm lamp (the only shadow caster), crimson rim, cool fill.
  scene.add(new AmbientLight('#ffffff', 0.12))
  scene.add(new HemisphereLight('#b8bccc', '#070707', 0.55))
  const fill = new DirectionalLight('#f1f3ff', 1.6)
  fill.position.set(3.5, 2.6, 5)
  scene.add(fill)
  // Crimson rims shine slightly upward from behind: they trace silhouettes and can't light any top surface.
  const rim = new DirectionalLight('#ff1f45', 3.4)
  rim.position.set(-3.2, -0.5, -4)
  scene.add(rim)
  const rim2 = new DirectionalLight(PALETTE.crimson, 2)
  rim2.position.set(3.4, -0.3, -3.4)
  scene.add(rim2)
  const spot = new SpotLight('#ffd7a3', 14, 4, 0.75, 0.65, 1.6)
  spot.position.copy(lamp.bulbPos)
  spot.target.position.copy(lamp.target)
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  spot.shadow.bias = -0.0004
  spot.shadow.radius = 4
  scene.add(spot, spot.target)
  // Warm bounce off the page, lifting the lowered face.
  const bounce = new PointLight('#ffc996', 0.9, 1.6, 2)
  bounce.position.set(0.05, 0.95, 0.05)
  scene.add(bounce)

  // Floating symbols: few, slow, at the edges of the composition.
  const symbols: { s: Sprite; base: Vector3; speed: number; phase: number }[] = []
  const defs: [string, string, number, number, number, number][] = [
    ['π', '#f5f5f5', -1.55, 2.05, -1.2, 0.32],
    ['∑', PALETTE.crimson, 1.25, 2.0, -1.3, 0.34],
    ['√x', '#f5f5f5', -0.95, 2.3, -1.7, 0.34],
    ['∫', '#f5f5f5', 1.55, 1.45, -0.5, 0.3],
    ['Δ', PALETTE.crimson, -1.9, 1.35, -0.5, 0.26],
    ['x²', '#bdbdbd', 0.35, 2.4, -1.9, 0.3],
  ]
  for (const [t, c, x, y, z, size] of defs) {
    const s = symbolSprite(t, c, size)
    s.position.set(x, y, z)
    scene.add(s)
    symbols.push({ s, base: s.position.clone(), speed: 0.35 + Math.random() * 0.25, phase: Math.random() * 6 })
  }

  let px = 0
  let py = 0
  let scroll = 0
  const cam = camBase.clone()
  let nextBlink = 2.5
  const writeBase = student.writingHand!.position.clone()

  function update(t: number) {
    // Breathing + small head motion
    student.torso.scale.y = 1 + Math.sin(t * 1.6) * 0.012
    student.head.rotation.x = 0.42 + Math.sin(t * 0.8) * 0.025
    student.head.rotation.y = Math.sin(t * 0.37) * 0.05
    student.head.position.y = 1.5 + Math.sin(t * 1.6) * 0.004
    // Writing: tiny looping strokes
    const w = student.writingHand!
    w.position.set(writeBase.x + Math.sin(t * 5.2) * 0.012 + ((t * 0.02) % 0.04), writeBase.y + Math.abs(Math.sin(t * 10.4)) * 0.004, writeBase.z + Math.cos(t * 5.2) * 0.006)
    // Blink
    const since = t - nextBlink
    const s = since > 0 && since < 0.14 ? 0.12 : 1
    student.eyes.forEach((e) => (e.scale.y = 1.15 * s))
    if (since > 0.14) nextBlink = t + 3 + Math.random() * 2.5
    // Lamp breathes very slightly
    spot.intensity = 14 + Math.sin(t * 2.1) * 0.35
    // Symbols drift
    for (const o of symbols) {
      o.s.position.y = o.base.y + Math.sin(t * o.speed + o.phase) * 0.08
      o.s.position.x = o.base.x + Math.cos(t * o.speed * 0.6 + o.phase) * 0.04
      o.s.material.rotation = Math.sin(t * o.speed * 0.5 + o.phase) * 0.15
    }
    // Camera: pointer parallax + a gentle scroll dolly, eased
    const tx = camBase.x + px * 0.45
    const ty = camBase.y - py * 0.25 + scroll * 0.35
    const tz = camBase.z + scroll * 0.4
    cam.x += (tx - cam.x) * 0.06
    cam.y += (ty - cam.y) * 0.06
    cam.z += (tz - cam.z) * 0.06
    camera.position.copy(cam)
    camera.lookAt(lookAt)
  }

  return {
    scene,
    camera,
    update,
    setPointer: (x, y) => {
      px = x
      py = y
    },
    setScroll: (p) => {
      scroll = p
    },
    dispose: () => disposeTree(scene),
  }
}

/** Greeting portrait: a transparent, front-lit studio shot of the student. */
export function createPortraitScene(aspect: number) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(24, aspect, 0.1, 30)
  camera.position.set(0, 1.42, 4.4)
  camera.lookAt(0, 1.24, 0)
  const student = buildPortraitStudent()
  student.root.rotation.y = -0.12
  scene.add(student.root)
  scene.add(new AmbientLight('#ffffff', 0.25))
  scene.add(new HemisphereLight('#f2f2ff', '#1a0a0c', 0.8))
  const key = new DirectionalLight('#fff1e2', 2.2)
  key.position.set(2.5, 3, 4)
  scene.add(key)
  const rim = new DirectionalLight('#ff1f45', 3.5)
  rim.position.set(-3, 2.5, -2.5)
  scene.add(rim)
  const rim2 = new DirectionalLight(PALETTE.crimson, 2)
  rim2.position.set(3, 2, -3)
  scene.add(rim2)
  return { scene, camera, student }
}

export function createRenderer(canvas: HTMLCanvasElement, opts: { antialias: boolean; pixelRatio: number; shadows: boolean; alpha?: boolean; preserve?: boolean }) {
  const renderer = new WebGLRenderer({ canvas, antialias: opts.antialias, alpha: opts.alpha ?? true, powerPreference: 'high-performance', preserveDrawingBuffer: opts.preserve ?? false })
  renderer.setPixelRatio(opts.pixelRatio)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = opts.shadows
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.setClearColor(0x000000, 0)
  return renderer
}

export function disposeTree(root: Object3D) {
  root.traverse((o) => {
    const m = o as Mesh
    m.geometry?.dispose?.()
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
    for (const x of mats) {
      for (const v of Object.values(x)) if (v && typeof v === 'object' && 'isTexture' in v) (v as { dispose: () => void }).dispose()
      x.dispose()
    }
  })
}
