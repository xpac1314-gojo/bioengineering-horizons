export async function animateDNA(requested = false) {
  const el = document.querySelector<HTMLElement>('.specimen'),
    host = el?.querySelector<HTMLElement>('.threeHost')
  if (
    !host ||
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    navigator.hardwareConcurrency < 4 ||
    (!requested && matchMedia('(max-width: 700px)').matches)
  )
    return
  try {
    const T = await import('three'),
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
        failIfMajorPerformanceCaveat: true,
      }),
      scene = new T.Scene(),
      camera = new T.OrthographicCamera(-4, 4, 2.8, -2.8, 0.1, 100)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    camera.position.z = 12
    const helix = new T.Group(),
      tilt = new T.Group()
    tilt.rotation.z = -0.49
    tilt.add(helix)
    scene.add(tilt)
    scene.add(new T.HemisphereLight(0xffffff, 0x547b73, 2))
    const light = new T.DirectionalLight(0xfff9df, 3)
    light.position.set(-4, 6, 7)
    scene.add(light)
    const sphere = new T.SphereGeometry(1, 9, 7),
      colors = [0x2ba499, 0x72a9a2, 0xc0a76a, 0x9db9b2],
      matrix = new T.Object3D()
    const groups = colors.map(
        (c) =>
          new T.InstancedMesh(
            sphere,
            new T.MeshStandardMaterial({ color: c, roughness: 0.31 }),
            1700,
          ),
      ),
      counts = [0, 0, 0, 0]
    function dot(k: number, x: number, y: number, z: number, r: number) {
      matrix.position.set(x, y, z)
      matrix.scale.setScalar(r)
      matrix.updateMatrix()
      groups[k].setMatrixAt(counts[k]++, matrix.matrix)
    }
    for (let i = 0; i < 206; i++) {
      const y = (i - 103) * 0.04,
        a = y * 1.8,
        x = Math.cos(a) * 0.81,
        z = Math.sin(a) * 0.81
      for (let k = 0; k < 2; k++) {
        const sign = k ? 1 : -1
        for (let j = 0; j < 4; j++)
          dot(
            k,
            x * sign + 0.043 * Math.cos(i + j * 1.7),
            y + 0.03 * Math.sin(j + i),
            z * sign + 0.04 * Math.sin(j * 2 + i),
            0.057 + (j % 3) * 0.012,
          )
      }
      if (i % 5 === 0)
        for (let j = 1; j < 17; j++) {
          let f = j / 8.5 - 1
          dot(j < 9 ? 2 : 3, x * f, y, z * f, 0.042)
        }
    }
    groups.forEach((m, i) => {
      m.count = counts[i]
      helix.add(m)
    })
    const particles = new T.BufferGeometry(),
      coords = new Float32Array(60 * 3)
    for (let j = 0; j < coords.length; j++) coords[j] = Math.sin(j * 78.19) * 4
    particles.setAttribute('position', new T.BufferAttribute(coords, 3))
    const dust = new T.Points(
      particles,
      new T.PointsMaterial({ color: 0x87b6a8, size: 0.025 }),
    )
    scene.add(dust)
    host.append(renderer.domElement)
    let frame = 0,
      prev = 0,
      slow = 0,
      visible = true,
      disposed = false
    function resize() {
      let w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      camera.left = (-2.8 * w) / h
      camera.right = -camera.left
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    function stop() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', resume)
      renderer.domElement.remove()
      el.classList.remove('live')
      sphere.dispose()
      groups.forEach((m) => {
        m.material.dispose()
        m.dispose()
      })
      particles.dispose()
      dust.material.dispose()
      renderer.dispose()
    }
    function tick(t: number) {
      if (disposed || document.hidden || !visible) return
      let delta = prev ? t - prev : 0
      prev = t
      slow = delta > 100 ? slow + 1 : 0
      if (slow > 12) {
        stop()
        return
      }
      helix.rotation.y +=
        (Math.min(delta, 100) * Math.PI * 2) /
        (1000 * Number(el.dataset.period))
      renderer.render(scene, camera)
      el.classList.add('live')
      frame = requestAnimationFrame(tick)
    }
    function resume() {
      cancelAnimationFrame(frame)
      prev = 0
      if (!disposed && visible && !document.hidden)
        frame = requestAnimationFrame(tick)
    }
    const ro = new ResizeObserver(resize),
      io = new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting
        resume()
      })
    ro.observe(host)
    io.observe(host)
    resize()
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pagehide', stop, { once: true })
    renderer.domElement.addEventListener('webglcontextlost', stop, {
      once: true,
    })
  } catch {
    el?.classList.remove('live')
  }
}
