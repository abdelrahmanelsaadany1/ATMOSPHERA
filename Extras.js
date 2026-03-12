/**
 * ATMOSPHERA — Edge Features
 * extras.js
 *
 * 5 features no other weather app has:
 *  ① Weather Vibe   — witty personality sentence
 *  ② Activity Score — 6 activities rated live
 *  ③ Outfit Builder — exactly what to wear
 *  ④ Best Time Out  — scored hourly window finder
 *  ⑤ Ambient Sound  — Web Audio API synthesized weather sound
 */

// ═══════════════════════════════════════════
// HOOK INTO MAIN renderAll() PIPELINE
// ═══════════════════════════════════════════
// Wait for script.js to define renderAll, then wrap it
window.addEventListener('load', () => {
  const _original = window.renderAll;
  if (typeof _original === 'function') {
    window.renderAll = function(current, forecast) {
      _original(current, forecast);
      renderExtras(current, forecast);
    };
  }
});

function renderExtras(current, forecast) {
  renderVibe(current);
  renderActivityScores(current);
  renderOutfit(current);
  renderBestTime(forecast);
  updateAmbientSound(current);
}

// ═══════════════════════════════════════════
// ① WEATHER VIBE
// Witty one-liner + mood tag based on conditions
// ═══════════════════════════════════════════
function renderVibe(data) {
  const id    = data.weather[0].id;
  const temp  = data.main.temp;
  const wind  = data.wind.speed * 3.6;
  const hum   = data.main.humidity;

  const vibe  = getVibe(id, temp, wind, hum);
  document.getElementById('vibeQuote').textContent = vibe.quote;
  document.getElementById('vibeTag').textContent   = vibe.tag;
}

function getVibe(id, temp, wind, hum) {
  // Thunderstorm
  if (id >= 200 && id < 300) {
    return {
      quote: "The sky is throwing a tantrum. Stay in, make something warm, and watch the chaos from a window.",
      tag: "⚡ Dramatic Day"
    };
  }
  // Heavy rain
  if (id >= 500 && id < 510) {
    const picks = [
      { quote: "The city is getting a free wash. Your umbrella has been waiting for this moment.", tag: "🌧 Rinse Cycle" },
      { quote: "Perfect excuse to cancel plans you were dreading anyway.", tag: "🌧 Guilt-Free Indoors" },
      { quote: "Rain is just the sky being emotional. Respect it.", tag: "🌧 Moody Sky" }
    ];
    return picks[Math.floor(Math.random() * picks.length)];
  }
  // Drizzle
  if (id >= 300 && id < 400) {
    return {
      quote: "It's not really raining but it's not really not raining either. Carry something just in case.",
      tag: "🌦 Indecisive Sky"
    };
  }
  // Snow
  if (id >= 600 && id < 700) {
    return {
      quote: `${Math.round(temp)}° and snowing. Everything looks cleaner than it is. Dress in layers.`,
      tag: "❄ Winter Mode"
    };
  }
  // Fog / mist
  if (id >= 700 && id < 800) {
    return {
      quote: "The world has turned mysterious. Drive slow, walk slower, and enjoy the cinematic atmosphere.",
      tag: "🌫 Cinematic Fog"
    };
  }
  // Clear + hot
  if (id === 800 && temp >= 30) {
    return {
      quote: `${Math.round(temp)}° and blazing. SPF is not optional today. Hydrate aggressively.`,
      tag: "🔥 Heat Alert"
    };
  }
  // Clear + perfect
  if (id === 800 && temp >= 18 && temp < 28) {
    const picks = [
      { quote: "Basically perfect. If you stay inside today you'll regret it by evening.", tag: "✨ Golden Day" },
      { quote: "The weather is doing its job. Now yours is to go outside and appreciate it.", tag: "☀ No Excuses" }
    ];
    return picks[Math.floor(Math.random() * picks.length)];
  }
  // Clear + cold
  if (id === 800 && temp < 10) {
    return {
      quote: `Crisp and clear at ${Math.round(temp)}°. The cold builds character. Layer up and go.`,
      tag: "🧊 Brisk & Bright"
    };
  }
  // Cloudy + humid
  if (id > 800 && hum > 75) {
    return {
      quote: "Grey and sticky. The kind of day where doing nothing feels like an achievement.",
      tag: "💦 Muggy Mode"
    };
  }
  // Windy
  if (wind > 40) {
    return {
      quote: `Winds at ${Math.round(wind)} km/h. Your hair will not cooperate. Accept this truth.`,
      tag: "💨 Breezy Chaos"
    };
  }
  // Mild cloudy
  return {
    quote: "Neither here nor there. A perfectly average day disguised as an opportunity.",
    tag: "☁ Low-Key Day"
  };
}

// ═══════════════════════════════════════════
// ② ACTIVITY SCORES
// 6 activities scored 0–100 from weather data
// ═══════════════════════════════════════════
const ACTIVITIES = [
  { id: 'running',     label: 'Running',     icon: '🏃' },
  { id: 'cycling',     label: 'Cycling',     icon: '🚴' },
  { id: 'bbq',         label: 'BBQ',         icon: '🔥' },
  { id: 'photography', label: 'Photography', icon: '📷' },
  { id: 'beach',       label: 'Beach',       icon: '🏖' },
  { id: 'hiking',      label: 'Hiking',      icon: '🥾' },
];

function scoreActivities(data) {
  const id   = data.weather[0].id;
  const temp = data.main.temp;
  const wind = data.wind.speed * 3.6;
  const hum  = data.main.humidity;
  const rain = id >= 200 && id < 700;
  const snow = id >= 600 && id < 700;
  const clear= id === 800;
  const storm= id < 300;

  function clamp(v) { return Math.max(0, Math.min(100, Math.round(v))); }

  // Running: ideal 10-20°, low humidity, no rain
  let running = 80;
  if (rain || storm) running -= 50;
  if (snow)          running -= 30;
  if (temp < 2)      running -= 20;
  if (temp > 32)     running -= 30;
  if (wind > 40)     running -= 20;
  if (hum > 85)      running -= 15;
  running += temp > 8 && temp < 22 ? 20 : 0;

  // Cycling: bad wind, bad rain
  let cycling = 80;
  if (rain || storm) cycling -= 55;
  if (wind > 30)     cycling -= Math.min(40, (wind-30) * 2);
  if (temp < 4)      cycling -= 25;
  if (temp > 34)     cycling -= 20;
  if (snow)          cycling -= 40;

  // BBQ: warm + clear + calm
  let bbq = 20;
  if (clear)         bbq += 50;
  if (temp > 20)     bbq += 20;
  if (temp > 26)     bbq += 10;
  if (wind < 20)     bbq += 15;
  if (rain || storm) bbq  = 5;
  if (hum > 80)      bbq -= 15;

  // Photography: golden light = clear or partly cloudy, dramatic = storm edge
  let photo = 50;
  if (id === 800)            photo += 30;
  if (id >= 801 && id <= 802) photo += 40; // partly cloudy = dramatic
  if (id >= 803 && id <= 804) photo += 10;
  if (storm)                 photo += 20; // storms are photogenic
  if (id >= 300 && id < 500) photo -= 20; // drizzle reduces visibility
  if (id >= 500 && id < 600) photo -= 10;
  if (temp < 0)              photo -= 10;

  // Beach: hot + clear + low wind
  let beach = 10;
  if (clear)         beach += 40;
  if (temp > 24)     beach += 30;
  if (temp > 28)     beach += 10;
  if (wind < 15)     beach += 15;
  if (rain || storm) beach  = 0;
  if (hum > 85)      beach -= 10;

  // Hiking: mild + clear + low wind
  let hiking = 60;
  if (storm)         hiking -= 60;
  if (rain)          hiking -= 30;
  if (snow && temp < -5) hiking -= 40;
  if (temp > 32)     hiking -= 25;
  if (temp < 0)      hiking -= 15;
  if (clear)         hiking += 25;
  if (wind < 20)     hiking += 10;
  if (hum < 60)      hiking += 10;

  return {
    running:     clamp(running),
    cycling:     clamp(cycling),
    bbq:         clamp(bbq),
    photography: clamp(photo),
    beach:       clamp(beach),
    hiking:      clamp(hiking)
  };
}

function getScoreColor(score) {
  if (score >= 75) return '#4ade80';
  if (score >= 50) return '#facc15';
  if (score >= 25) return '#fb923c';
  return '#f87171';
}

function getScoreLabel(score) {
  if (score >= 80) return 'Excellent';
  if (score >= 65) return 'Good';
  if (score >= 45) return 'Fair';
  if (score >= 25) return 'Poor';
  return 'Avoid';
}

function renderActivityScores(data) {
  const scores = scoreActivities(data);
  const grid   = document.getElementById('activityGrid');
  grid.innerHTML = '';

  ACTIVITIES.forEach(act => {
    const score = scores[act.id];
    const color = getScoreColor(score);
    const lbl   = getScoreLabel(score);

    const item  = document.createElement('div');
    item.className = 'activity-item';
    item.innerHTML = `
      <div class="act-top">
        <span class="act-icon">${act.icon}</span>
        <span class="act-name">${act.label}</span>
        <span class="act-score" style="color:${color}">${score}</span>
      </div>
      <div class="act-bar-track">
        <div class="act-bar-fill" data-score="${score}" style="background:${color}; width:0%"></div>
      </div>
      <div class="act-label" style="color:${color}">${lbl}</div>
    `;
    grid.appendChild(item);

    // Animate bar fill
    setTimeout(() => {
      item.querySelector('.act-bar-fill').style.width = `${score}%`;
    }, 100);
  });
}

// ═══════════════════════════════════════════
// ③ OUTFIT BUILDER
// Exactly what to wear based on feels_like temp
// ═══════════════════════════════════════════
function renderOutfit(data) {
  const feels = data.main.feels_like;
  const rain  = data.weather[0].id >= 200 && data.weather[0].id < 700;
  const wind  = data.wind.speed * 3.6;
  const snow  = data.weather[0].id >= 600 && data.weather[0].id < 700;

  const outfit = buildOutfit(feels, rain, wind, snow);

  document.getElementById('outfitTempLabel').textContent = `Feels like ${Math.round(feels)}°`;
  document.getElementById('outfitTip').textContent = outfit.tip;

  const container = document.getElementById('outfitItems');
  container.innerHTML = '';
  outfit.items.forEach((item, i) => {
    const el = document.createElement('div');
    el.className = 'outfit-item';
    el.style.animationDelay = `${i * 0.06}s`;
    el.innerHTML = `<span class="outfit-emoji">${item.emoji}</span><span class="outfit-name">${item.name}</span>`;
    container.appendChild(el);
  });
}

function buildOutfit(feels, rain, wind, snow) {
  let items = [];
  let tip   = '';

  // Base layer by temperature
  if (feels < -10) {
    items = [
      { emoji: '🧣', name: 'Heavy scarf' },
      { emoji: '🧤', name: 'Gloves' },
      { emoji: '🧢', name: 'Warm hat' },
      { emoji: '🧥', name: 'Heavy coat' },
      { emoji: '👕', name: 'Thermal layer' },
      { emoji: '👖', name: 'Thermal pants' },
      { emoji: '🥾', name: 'Winter boots' },
    ];
    tip = 'Extreme cold. Cover all exposed skin. Frostbite risk.';
  } else if (feels < 0) {
    items = [
      { emoji: '🧥', name: 'Heavy coat' },
      { emoji: '🧣', name: 'Scarf' },
      { emoji: '🧤', name: 'Gloves' },
      { emoji: '👖', name: 'Thick jeans / trousers' },
      { emoji: '🥾', name: 'Insulated boots' },
    ];
    tip = 'Freezing. Layer up — warmth beats fashion today.';
  } else if (feels < 10) {
    items = [
      { emoji: '🧥', name: 'Winter jacket' },
      { emoji: '🧶', name: 'Sweater/jumper' },
      { emoji: '👖', name: 'Jeans or trousers' },
      { emoji: '👟', name: 'Closed shoes' },
    ];
    tip = 'Cold. A good jacket is non-negotiable.';
  } else if (feels < 18) {
    items = [
      { emoji: '🧣', name: 'Light jacket' },
      { emoji: '👕', name: 'Long-sleeve top' },
      { emoji: '👖', name: 'Trousers / chinos' },
      { emoji: '👟', name: 'Trainers' },
    ];
    tip = 'Cool and comfortable. A light layer is enough.';
  } else if (feels < 25) {
    items = [
      { emoji: '👕', name: 'T-shirt' },
      { emoji: '👖', name: 'Light trousers or jeans' },
      { emoji: '👟', name: 'Casual shoes or trainers' },
    ];
    tip = 'Perfect temperature. Dress however you like.';
  } else if (feels < 32) {
    items = [
      { emoji: '👕', name: 'Light t-shirt' },
      { emoji: '🩳', name: 'Shorts' },
      { emoji: '😎', name: 'Sunglasses' },
      { emoji: '🩴', name: 'Sandals or light shoes' },
    ];
    tip = 'Warm and sunny. Light and breathable fabrics only.';
  } else {
    items = [
      { emoji: '👕', name: 'Lightest shirt you own' },
      { emoji: '🩳', name: 'Shorts' },
      { emoji: '😎', name: 'Sunglasses (essential)' },
      { emoji: '🧴', name: 'SPF 50+ sunscreen' },
      { emoji: '🧢', name: 'Hat / cap' },
      { emoji: '💧', name: 'Water bottle' },
    ];
    tip = 'Extreme heat. Sun protection is critical. Stay hydrated.';
  }

  // Modifiers
  if (rain && !items.find(i => i.name.includes('umbrella'))) {
    items.unshift({ emoji: '☂️', name: 'Umbrella (essential)' });
    if (!items.find(i => i.name.includes('rain'))) {
      items.splice(1, 0, { emoji: '🧥', name: 'Waterproof jacket' });
    }
    tip += ' Rain expected — waterproof everything.';
  }
  if (snow) {
    items.unshift({ emoji: '🥾', name: 'Waterproof boots' });
    tip += ' Snow on the ground — grip matters.';
  }
  if (wind > 40 && !rain) {
    items.unshift({ emoji: '🧥', name: 'Windbreaker' });
    tip += ` Winds at ${Math.round(wind)} km/h — a windbreaker helps.`;
  }

  return { items, tip };
}

// ═══════════════════════════════════════════
// ④ BEST TIME TO GO OUTSIDE
// Score each forecast hour → highlight the winner
// ═══════════════════════════════════════════
function renderBestTime(forecastData) {
  const items   = forecastData.list.slice(0, 8); // next 24h
  const scores  = items.map(item => ({
    time:  new Date(item.dt * 1000),
    score: scoreHour(item),
    icon:  getWeatherEmoji(item.weather[0].id),
    temp:  item.main.temp,
    desc:  item.weather[0].description
  }));

  // Sort to find best
  const best = scores.reduce((a, b) => a.score > b.score ? a : b);

  document.getElementById('bwTime').textContent   = formatHourTime(best.time);
  document.getElementById('bwIcon').textContent   = best.icon;
  document.getElementById('bwReason').textContent = buildBestTimeReason(best);

  // Render mini bars
  const container = document.getElementById('besttimeBars');
  container.innerHTML = '';
  const maxScore = Math.max(...scores.map(s => s.score));

  scores.forEach(s => {
    const bar = document.createElement('div');
    bar.className = 'bt-bar-wrap' + (s === best ? ' bt-best' : '');
    const pct = maxScore > 0 ? (s.score / maxScore) * 100 : 0;
    bar.innerHTML = `
      <div class="bt-bar-track">
        <div class="bt-bar-fill" style="height:0%; background:${s === best ? 'var(--accent)' : 'var(--border-hover)'}"></div>
      </div>
      <div class="bt-time">${formatHourShort(s.time)}</div>
    `;
    container.appendChild(bar);
    setTimeout(() => {
      bar.querySelector('.bt-bar-fill').style.height = `${pct}%`;
    }, 150 + scores.indexOf(s) * 50);
  });
}

function scoreHour(item) {
  let score = 100;
  const id   = item.weather[0].id;
  const temp = item.main.temp;
  const wind = item.wind.speed * 3.6;
  const hum  = item.main.humidity;

  // Rain / storm penalty
  if (id >= 200 && id < 300) score -= 60;
  if (id >= 300 && id < 500) score -= 30;
  if (id >= 500 && id < 600) score -= 50;
  if (id >= 600 && id < 700) score -= 20;

  // Temperature scoring
  if (temp < 0)         score -= 30;
  else if (temp < 8)    score -= 15;
  else if (temp > 35)   score -= 30;
  else if (temp > 28)   score -= 10;
  else if (temp >= 15 && temp <= 25) score += 20;

  // Wind penalty
  if (wind > 50) score -= 25;
  else if (wind > 30) score -= 10;

  // Humidity penalty
  if (hum > 85) score -= 10;

  // Clear bonus
  if (id === 800) score += 15;

  return Math.max(0, score);
}

function buildBestTimeReason(best) {
  const id   = best.score;
  const desc = best.desc;
  const temp = Math.round(best.temp);
  if (best.score >= 80) return `${temp}° with ${desc} — ideal window to head out.`;
  if (best.score >= 60) return `${temp}° and ${desc} — reasonable conditions.`;
  return `Best available: ${temp}° with ${desc}.`;
}

function formatHourTime(d) {
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit', hour12:true });
  }
  return d.toLocaleDateString('en-US', { weekday:'short' }) + ' ' +
         d.toLocaleTimeString('en-US', { hour:'numeric', hour12:true });
}

function formatHourShort(d) {
  return d.toLocaleTimeString('en-US', { hour:'numeric', hour12:true }).replace(' ','').toLowerCase();
}

function getWeatherEmoji(id) {
  if (id >= 200 && id < 300) return '⛈';
  if (id >= 300 && id < 400) return '🌦';
  if (id >= 500 && id < 510) return '🌧';
  if (id === 511)             return '🌨';
  if (id >= 511 && id < 600) return '🌧';
  if (id >= 600 && id < 620) return '❄';
  if (id >= 620 && id < 700) return '🌨';
  if (id === 701 || id === 741) return '🌫';
  if (id >= 700 && id < 800) return '🌁';
  if (id === 800)             return '☀';
  if (id === 801)             return '🌤';
  if (id === 802)             return '⛅';
  if (id === 803 || id === 804) return '☁';
  return '🌡';
}

// ═══════════════════════════════════════════
// ⑤ AMBIENT SOUND PLAYER
// Synthesized weather sounds using Web Audio API
// No external files — pure browser audio generation
// ═══════════════════════════════════════════

let audioCtx    = null;
let soundNodes  = [];     // active sound nodes to stop
let isPlaying   = false;
let masterGain  = null;
let currentSoundType = null;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.6;
  masterGain.connect(audioCtx.destination);

  // Volume slider
  document.getElementById('volumeSlider').addEventListener('input', e => {
    if (masterGain) masterGain.gain.value = e.target.value / 100;
  });
}

function stopAllSounds() {
  soundNodes.forEach(n => {
    try { n.stop(); } catch(e) {}
    try { n.disconnect(); } catch(e) {}
  });
  soundNodes = [];
}

// ── Rain sound: filtered white noise ──
function playRain(intensity = 0.6) {
  const bufSize  = audioCtx.sampleRate * 2;
  const buffer   = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data     = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.loop   = true;

  // Low-pass to make it sound like rain not static
  const lpf = audioCtx.createBiquadFilter();
  lpf.type  = 'lowpass';
  lpf.frequency.value = 1200;

  // Band-pass for hiss layer
  const bpf = audioCtx.createBiquadFilter();
  bpf.type  = 'bandpass';
  bpf.frequency.value = 2000;
  bpf.Q.value         = 0.5;

  const gainNode = audioCtx.createGain();
  gainNode.gain.value = intensity;

  source.connect(lpf);
  lpf.connect(bpf);
  bpf.connect(gainNode);
  gainNode.connect(masterGain);
  source.start();

  soundNodes.push(source);
  return source;
}

// ── Wind sound: band-pass filtered noise ──
function playWind(intensity = 0.4) {
  const bufSize = audioCtx.sampleRate * 4;
  const buffer  = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data    = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.loop   = true;

  const bpf = audioCtx.createBiquadFilter();
  bpf.type  = 'bandpass';
  bpf.frequency.value = 400;
  bpf.Q.value         = 0.3;

  // Slow LFO to make wind "gust"
  const lfo = audioCtx.createOscillator();
  lfo.frequency.value = 0.15;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 0.15;
  lfo.connect(lfoGain);
  lfoGain.connect(bpf.frequency);
  lfo.start();

  const gainNode = audioCtx.createGain();
  gainNode.gain.value = intensity;

  source.connect(bpf);
  bpf.connect(gainNode);
  gainNode.connect(masterGain);
  source.start();

  soundNodes.push(source, lfo);
  return source;
}

// ── Thunder sound: low rumble using oscillator ──
function playThunder() {
  function makeThunder() {
    if (!isPlaying) return;

    const osc = audioCtx.createOscillator();
    osc.type  = 'sawtooth';
    osc.frequency.value = 40 + Math.random() * 20;

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0, audioCtx.currentTime);
    env.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.1);
    env.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.5);

    const lpf = audioCtx.createBiquadFilter();
    lpf.type  = 'lowpass';
    lpf.frequency.value = 120;

    osc.connect(lpf);
    lpf.connect(env);
    env.connect(masterGain);
    osc.start();
    osc.stop(audioCtx.currentTime + 3);

    soundNodes.push(osc);

    // Schedule next rumble
    setTimeout(makeThunder, 6000 + Math.random() * 10000);
  }
  makeThunder();
}

// ── Snow / Silence: very subtle white noise ──
function playSnow() {
  const bufSize = audioCtx.sampleRate * 2;
  const buffer  = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
  const data    = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.loop   = true;

  const lpf = audioCtx.createBiquadFilter();
  lpf.type  = 'highpass';
  lpf.frequency.value = 6000;

  const gainNode = audioCtx.createGain();
  gainNode.gain.value = 0.04; // very subtle

  source.connect(lpf);
  lpf.connect(gainNode);
  gainNode.connect(masterGain);
  source.start();

  soundNodes.push(source);
}

// ── Map weather condition to sound ──
function getSoundConfig(id) {
  if (id >= 200 && id < 300) return { type: 'storm',   label: 'Storm ambience',    desc: 'Thunder, rain & wind synthesized live' };
  if (id >= 300 && id < 400) return { type: 'drizzle', label: 'Soft drizzle',       desc: 'Light rain on a quiet afternoon' };
  if (id >= 500 && id < 600) return { type: 'rain',    label: 'Heavy rain',          desc: 'Rain noise generated by Web Audio API' };
  if (id >= 600 && id < 700) return { type: 'snow',    label: 'Snowy silence',       desc: 'The quiet hiss of falling snow' };
  if (id >= 700 && id < 800) return { type: 'wind',    label: 'Misty wind',          desc: 'Gentle wind through the fog' };
  if (id === 800)             return { type: 'clear',   label: 'Clear & calm',        desc: 'Soft ambient tones for a perfect day' };
  return                             { type: 'clouds',  label: 'Overcast ambience',   desc: 'Light wind behind cloud cover' };
}

function playSoundForType(type) {
  stopAllSounds();
  switch(type) {
    case 'storm':
      playRain(0.5);
      playWind(0.3);
      playThunder();
      break;
    case 'rain':
      playRain(0.7);
      playWind(0.15);
      break;
    case 'drizzle':
      playRain(0.35);
      break;
    case 'snow':
      playSnow();
      playWind(0.1);
      break;
    case 'wind':
      playWind(0.5);
      break;
    case 'clear':
      // Very soft tone — peaceful
      playWind(0.04);
      break;
    default: // clouds
      playWind(0.2);
      playRain(0.05);
  }
}

function updateAmbientSound(data) {
  const id     = data.weather[0].id;
  const config = getSoundConfig(id);
  currentSoundType = config.type;

  document.getElementById('soundLabel').textContent = config.label;
  document.getElementById('soundDesc').textContent  = config.desc;

  // If already playing, swap sounds
  if (isPlaying) {
    playSoundForType(currentSoundType);
  }
}

// ── Sound Player Button ──
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('soundPlayBtn').addEventListener('click', toggleSound);
});

function toggleSound() {
  initAudio();

  if (audioCtx.state === 'suspended') audioCtx.resume();

  if (isPlaying) {
    stopAllSounds();
    isPlaying = false;
    document.getElementById('playIcon').textContent = '▶';
    document.getElementById('soundLabel').textContent = 'Play weather sounds';
    document.querySelectorAll('.sound-bars span').forEach(s => s.classList.remove('active'));
  } else {
    if (currentSoundType) playSoundForType(currentSoundType);
    isPlaying = true;
    document.getElementById('playIcon').textContent = '⏸';
    document.getElementById('soundLabel').textContent = 'Playing...';
    document.querySelectorAll('.sound-bars span').forEach(s => s.classList.add('active'));
  }
}