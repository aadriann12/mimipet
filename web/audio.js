// Procedural 8-bit audio engine with master volume, distinct SFX, Music Box and Radio retro.
const STATIONS = [
  { name: 'Mañana pixel', tempo: 320, notes: [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587] },
  { name: 'Brisa de cala', tempo: 390, notes: [392, 494, 587, 494, 440, 523, 659, 523, 392, 494, 587, 784, 659, 587, 494, 440] },
  { name: 'Nana estelar', tempo: 480, notes: [330, 392, 494, 392, 294, 349, 440, 349, 262, 330, 392, 494, 440, 392, 330, 294] },
]

export function createAudio(getPet) {
  let ctx = null
  let master = null
  let noiseBuf = null
  let tuneTimer = null
  let radioTimer = null
  let radioOn = false
  let station = 0

  function ensure() {
    const p = getPet()
    if (!p?.sound || typeof window === 'undefined' || !window.AudioContext) return null
    try {
      if (!ctx) {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.connect(ctx.destination)
      }
      if (ctx.state === 'suspended') ctx.resume()
      const vol = Math.max(0, Math.min(1, (p.volume ?? 70) / 100))
      master.gain.setValueAtTime(vol, ctx.currentTime)
      return ctx
    } catch {
      return null
    }
  }

  function tone(freq, { type = 'triangle', duration = 0.2, gain = 0.08, delay = 0, slide = 0 } = {}) {
    const c = ensure()
    if (!c || !freq) return
    try {
      const o = c.createOscillator()
      const g = c.createGain()
      const t = c.currentTime + delay
      o.type = type
      o.frequency.setValueAtTime(freq, t)
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + duration)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(gain, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      o.connect(g).connect(master)
      o.start(t)
      o.stop(t + duration + 0.02)
    } catch {
      /* Audio playback is optional. */
    }
  }

  function noise(duration = 0.14, gain = 0.04, freq = 1400, delay = 0) {
    const c = ensure()
    if (!c) return
    try {
      if (!noiseBuf) {
        noiseBuf = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate)
        const data = noiseBuf.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      const src = c.createBufferSource()
      src.buffer = noiseBuf
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = freq
      const g = c.createGain()
      const t = c.currentTime + delay
      g.gain.setValueAtTime(gain, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      src.connect(filter).connect(g).connect(master)
      src.start(t)
      src.stop(t + duration + 0.02)
    } catch {}
  }

  function sound(freq = 620, second = 0) {
    tone(freq, { type: 'square', duration: 0.12, gain: 0.045, delay: 0 })
    if (second) tone(second, { type: 'square', duration: 0.12, gain: 0.045, delay: 0.09 })
  }

  function sfx(name) {
    switch (name) {
      case 'eat':
        tone(340, { type: 'triangle', duration: 0.09, gain: 0.08, slide: 460 })
        tone(420, { type: 'triangle', duration: 0.09, gain: 0.08, delay: 0.1, slide: 580 })
        tone(560, { type: 'triangle', duration: 0.13, gain: 0.07, delay: 0.21, slide: 760 })
        break
      case 'wash':
        noise(0.18, 0.035, 1900, 0)
        tone(520, { type: 'sine', duration: 0.09, gain: 0.06, delay: 0.04, slide: 980 })
        tone(720, { type: 'sine', duration: 0.09, gain: 0.055, delay: 0.13, slide: 1280 })
        noise(0.16, 0.028, 2600, 0.16)
        break
      case 'pet':
        tone(620, { type: 'sine', duration: 0.11, gain: 0.07, slide: 840 })
        tone(820, { type: 'triangle', duration: 0.14, gain: 0.06, delay: 0.09, slide: 1040 })
        break
      case 'heal':
        ;[523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'sine', duration: 0.16, gain: 0.065, delay: i * 0.07 }))
        break
      case 'sleep':
        ;[523, 392, 330].forEach((f, i) => tone(f, { type: 'sine', duration: 0.28, gain: 0.055, delay: i * 0.14 }))
        break
      case 'wake':
        ;[392, 523, 659].forEach((f, i) => tone(f, { type: 'triangle', duration: 0.18, gain: 0.065, delay: i * 0.09 }))
        break
      case 'buy':
      case 'coin':
        tone(988, { type: 'square', duration: 0.08, gain: 0.045 })
        tone(1319, { type: 'square', duration: 0.18, gain: 0.045, delay: 0.07 })
        break
      case 'win':
        ;[523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'square', duration: 0.12, gain: 0.042, delay: i * 0.08 }))
        break
      case 'miss':
      case 'error':
        tone(280, { type: 'square', duration: 0.14, gain: 0.04, slide: 170 })
        break
      case 'fish':
        noise(0.11, 0.04, 1100)
        tone(440, { type: 'sine', duration: 0.12, gain: 0.065, delay: 0.05, slide: 880 })
        tone(880, { type: 'triangle', duration: 0.18, gain: 0.065, delay: 0.14 })
        break
      case 'star':
        tone(880, { type: 'sine', duration: 0.16, gain: 0.06, slide: 1320 })
        tone(1320, { type: 'triangle', duration: 0.22, gain: 0.05, delay: 0.08 })
        break
      case 'evolve':
        ;[523, 659, 784, 988, 1047].forEach((f, i) =>
          tone(f, { type: i === 4 ? 'triangle' : 'square', duration: i === 4 ? 0.36 : 0.12, gain: 0.05, delay: i * 0.09 }),
        )
        break
      case 'badge':
        ;[659, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', duration: 0.16, gain: 0.07, delay: i * 0.08 }))
        break
      case 'trick':
        ;[440, 587, 784, 988].forEach((f, i) => tone(f, { type: 'triangle', duration: 0.11, gain: 0.065, delay: i * 0.06 }))
        break
      case 'hatch':
        noise(0.08, 0.045, 2200)
        tone(440, { type: 'triangle', duration: 0.12, gain: 0.07, delay: 0.05, slide: 660 })
        tone(784, { type: 'triangle', duration: 0.2, gain: 0.07, delay: 0.16, slide: 1047 })
        break
      default:
        sound(620)
    }
  }

  function stopTune() {
    clearInterval(tuneTimer)
    tuneTimer = null
  }

  function playTune(tune, freqs, onStep) {
    stopTune()
    if (!tune) return () => {}
    let pos = 0
    const step = () => {
      onStep?.(pos)
      if (pos >= tune.length) {
        stopTune()
        onStep?.(-1)
        return
      }
      const idx = Number(tune[pos++])
      tone(freqs[idx], { type: 'triangle', duration: 0.28, gain: 0.09 })
    }
    step()
    tuneTimer = setInterval(step, 290)
    return stopTune
  }

  function stopRadioLoop() {
    clearInterval(radioTimer)
    radioTimer = null
  }

  function startRadioLoop() {
    stopRadioLoop()
    const p = getPet()
    if (!radioOn || document.hidden || !p?.sound || p.island?.decor !== 'radio' || p.sleep || p.paused) return
    const st = STATIONS[station]
    let step = 0
    radioTimer = setInterval(() => {
      const cur = getPet()
      if (!radioOn || document.hidden || !cur?.sound || cur.island?.decor !== 'radio' || cur.sleep || cur.paused) {
        stopRadioLoop()
        return
      }
      const f = st.notes[step % st.notes.length]
      tone(f, { type: 'triangle', duration: 0.22, gain: 0.022 })
      if (step % 4 === 0) tone(f / 2, { type: 'sine', duration: 0.42, gain: 0.02 })
      step++
    }, st.tempo)
  }

  function toggleRadio() {
    if (!radioOn) {
      radioOn = true
      startRadioLoop()
    } else if (station < STATIONS.length - 1) {
      station++
      startRadioLoop()
    } else {
      radioOn = false
      station = 0
      stopRadioLoop()
    }
    return radioOn ? STATIONS[station].name : ''
  }

  function syncRadio() {
    const p = getPet()
    if (!radioOn || document.hidden || !p?.sound || p.island?.decor !== 'radio' || p.sleep || p.paused) {
      stopRadioLoop()
      if (p?.island?.decor !== 'radio') radioOn = false
    } else if (!radioTimer) {
      startRadioLoop()
    }
  }

  function applyVolume() {
    if (ctx && master) {
      const p = getPet()
      const vol = Math.max(0, Math.min(1, (p?.volume ?? 70) / 100))
      master.gain.setValueAtTime(vol, ctx.currentTime)
    }
  }

  return {
    sound,
    tone,
    sfx,
    playTune,
    stopTune,
    toggleRadio,
    isRadioPlaying: () => radioOn && !!radioTimer,
    radioStationName: () => (radioOn ? STATIONS[station].name : ''),
    syncRadio,
    applyVolume,
  }
}
