// Draw a fresh trace on each pass. The part already drawn stays in place.
(() => {
  const strip = document.querySelector('#why .pulse')
  if (!strip) return
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  strip.append(canvas)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const red = getComputedStyle(strip).getPropertyValue('--red').trim()
  // Sweep time (ms), peak position, width, R height, S depth, T height, extra beat.
  const beats = [
    [2050, .44, 1,   .93, .57,  .28, 0],
    [1840, .51, .84, .76, .73,  .22, 0],
    [2360, .32, .78, .92, .48,  .24, .38],
    [1960, .55, .91, .86, .36,  .36, 0],
    [2160, .40, 1.1, .71, .82, -.19, 0],
    [1750, .48, .79, .98, .51,  .17, 0],
    [2250, .36, .72, .68, .47,  .18, .30],
    [2010, .53, 1,   .94, .72,  .32, 0],
    [1880, .42, .95, .74, .40,  .29, 0],
    [2300, .29, .70, .83, .67,  .24, .43],
    [1930, .47, .83, .89, .78, -.16, 0],
    [2110, .56, .87, .78, .58,  .37, 0],
    [1810, .39, .87, .96, .37,  .25, 0],
    [2410, .34, .74, .94, .57,  .17, .34],
    [1990, .49, 1.1, .81, .69,  .31, 0]
  ]
  let w, h, trace, duration, frame, lastTime, elapsed = 0, visible = false
  let index = Math.floor(Math.random() * beats.length)
  const remaining = new Set(beats.keys())
  function nextBeat() {
    if (!remaining.size) beats.forEach((_, i) => remaining.add(i))
    const options = [...remaining].filter(i => i !== index)
    index = options[Math.floor(Math.random() * options.length)]
    remaining.delete(index)
    buildTrace()
  }
  // Sample the rounded P and T waves and the sharper central spike only once.
  function buildTrace() {
    const [ms, center, scale, peak, depth, recovery, second] = beats[index]
    duration = ms
    const span = Math.min(w * .86, h * 5.2) * scale
    const bump = t => Math.exp(-t*t)
    const spike = t => Math.max(0, 1 - Math.abs(t))
    const wave = t => .15*bump((t+.21)/.055) - .18*spike((t+.055)/.04)
      + peak*spike(t/.04) - depth*spike((t-.07)/.04) + recovery*bump((t-.26)/.092)
    trace = new Float32Array(Math.ceil(w * 2) + 1)
    for (let i=0; i<trace.length; i++) {
      const t = (i/2 - center*w) / span
      const y = wave(t) + (second ? .76*wave((t - second*w/span)*1.12) : 0)
      trace[i] = h * (.5 - .43*y)
    }
  }
  function resize() {
    w = strip.clientWidth
    h = strip.clientHeight
    const ratio = Math.min(devicePixelRatio, 3)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.lineJoin = ctx.lineCap = 'round'
    buildTrace()
  }
  function draw(time) {
    if (lastTime != null) elapsed += Math.min(time - lastTime, 80)
    lastTime = time
    if (elapsed >= duration) {
      elapsed -= duration
      nextBeat()
    }
    const progress = elapsed / duration
    const x = w * progress
    const n = Math.floor(x*2)
    const y = trace[n] + ((trace[n+1] ?? trace[n]) - trace[n]) * (x*2-n)
    const weight = Math.max(1.35, Math.min(2.6, h*.035))
    ctx.clearRect(0,0,w,h)
    ctx.fillStyle = 'rgb(' + red + ' / .35)'
    ctx.fillRect(0,(h-weight*.6)/2,w,weight*.6)
    const tail = ctx.createLinearGradient(x-w*.74,0,x,0)
    tail.addColorStop(0,'transparent')
    tail.addColorStop(.58,'rgb(' + red + ')')
    tail.addColorStop(.94,'#ff3238')
    tail.addColorStop(1,'#ffae9f')
    ctx.save()
    ctx.globalAlpha = Math.min(1,(1-progress)*8)
    ctx.beginPath()
    for (let i=Math.max(0,Math.floor(n-w*1.48)); i<=n; i++) ctx.lineTo(i/2,trace[i])
    ctx.lineTo(x,y)
    ctx.strokeStyle = tail
    ctx.lineWidth = weight
    ctx.shadowColor = 'rgb(' + red + ')'
    ctx.shadowBlur = weight*3
    ctx.stroke()
    ctx.fillStyle = '#fff1df'
    ctx.beginPath()
    ctx.arc(x,y,weight*1.34,0,Math.PI*2)
    ctx.fill()
    ctx.restore()
    frame = requestAnimationFrame(draw)
  }
  function sync() {
    cancelAnimationFrame(frame)
    lastTime = null
    strip.classList.toggle('live', !reduce.matches)
    if (visible && !document.hidden && !reduce.matches) frame = requestAnimationFrame(draw)
  }
  resize()
  remaining.delete(index)
  new ResizeObserver(resize).observe(strip)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(strip)
  reduce.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
})()
