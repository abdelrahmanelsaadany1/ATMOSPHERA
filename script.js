/**
 * ATMOSPHERA — Weather App
 * script.js
 *
 * ⚠️  SETUP: Replace YOUR_API_KEY below with your free key from
 *     https://openweathermap.org/api  (takes ~10 mins to activate)
 */

// ═══════════════════════════════════════════
// CONFIG
// ═══════════════════════════════════════════
const API_KEY  = '2f6a10cefcaebf9e05b45675f782b433'; // <— paste your key here
const BASE_URL = 'https://api.openweathermap.org/data/2.5';
const OWM_ICON = 'https://openweathermap.org/img/wn';

// ═══════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════
let currentUnit  = 'C';    // 'C' or 'F'
let rawTempC     = null;   // raw Celsius value for conversion
let rawFeelsC    = null;
let rawHighC     = null;
let rawLowC      = null;
let forecastData = [];     // 5-day processed data
let hourlyData   = [];     // 24h processed data
let particleAnim = null;

// ═══════════════════════════════════════════
// DOM REFS
// ═══════════════════════════════════════════
const cityInput      = document.getElementById('cityInput');
const searchBtn      = document.getElementById('searchBtn');
const geoBtn         = document.getElementById('geoBtn');
const loader         = document.getElementById('loader');
const errorState     = document.getElementById('errorState');
const errorMsg       = document.getElementById('errorMsg');
const dashboard      = document.getElementById('dashboard');
const themeToggle    = document.getElementById('themeToggle');
const toggleIcon     = document.getElementById('toggleIcon');
const weatherFx      = document.getElementById('weather-fx');
const bgGradient     = document.querySelector('.bg-gradient');
const celsiusBtn     = document.getElementById('celsiusBtn');
const fahrenheitBtn  = document.getElementById('fahrenheitBtn');

// ═══════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  bindEvents();
  // Default city on load
  fetchWeather('London');
});

// ═══════════════════════════════════════════
// EVENT BINDINGS
// ═══════════════════════════════════════════
function bindEvents() {
  searchBtn.addEventListener('click', handleSearch);
  cityInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleSearch(); });
  geoBtn.addEventListener('click', handleGeo);
  themeToggle.addEventListener('click', toggleTheme);
  celsiusBtn.addEventListener('click', () => switchUnit('C'));
  fahrenheitBtn.addEventListener('click', () => switchUnit('F'));
}

function handleSearch() {
  const city = cityInput.value.trim();
  if (city) fetchWeather(city);
}

function handleGeo() {
  if (!navigator.geolocation) {
    showError('Geolocation not supported by your browser.');
    return;
  }
  showLoader();
  navigator.geolocation.getCurrentPosition(
    pos => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
    ()  => showError('Unable to retrieve location.')
  );
}

// ═══════════════════════════════════════════
// API CALLS
// ═══════════════════════════════════════════
async function fetchWeather(city) {
  showLoader();
  try {
    // Current weather
    const currentRes = await fetch(
      `${BASE_URL}/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
    );
    if (!currentRes.ok) throw new Error(currentRes.status === 404 ? 'City not found.' : 'API error. Check your key.');
    const current = await currentRes.json();

    // 5-day / 3h forecast
    const forecastRes = await fetch(
      `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`
    );
    const forecast = await forecastRes.json();

    renderAll(current, forecast);
  } catch (err) {
    showError(err.message || 'Something went wrong.');
  }
}

async function fetchWeatherByCoords(lat, lon) {
  try {
    const [currentRes, forecastRes] = await Promise.all([
      fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`),
      fetch(`${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`)
    ]);
    if (!currentRes.ok) throw new Error('Failed to fetch weather.');
    const current  = await currentRes.json();
    const forecast = await forecastRes.json();
    renderAll(current, forecast);
  } catch (err) {
    showError(err.message);
  }
}

// ═══════════════════════════════════════════
// RENDER PIPELINE
// ═══════════════════════════════════════════
function renderAll(current, forecast) {
  renderCurrentWeather(current);
  renderForecast(forecast);
  renderHourly(forecast);
  setWeatherTheme(current.weather[0].main, current.weather[0].id);
  hideLoader();
  dashboard.classList.add('active');
  errorState.classList.remove('active');
  cityInput.value = '';
}

// ── Current Weather ──
function renderCurrentWeather(data) {
  // Store raw Celsius values
  rawTempC   = data.main.temp;
  rawFeelsC  = data.main.feels_like;
  rawHighC   = data.main.temp_max;
  rawLowC    = data.main.temp_min;

  // Basic info
  document.getElementById('cityName').textContent    = data.name;
  document.getElementById('countryName').textContent = data.sys.country;
  document.getElementById('currentDate').textContent = formatDate(new Date());
  document.getElementById('weatherDesc').textContent = data.weather[0].description;

  // Temperature display
  updateTempDisplay();

  // Stats
  document.getElementById('humidity').textContent  = `${data.main.humidity}%`;
  document.getElementById('windSpeed').textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
  document.getElementById('visibility').textContent= data.visibility ? `${(data.visibility/1000).toFixed(1)} km` : '—';
  document.getElementById('cloudCover').textContent= `${data.clouds.all}%`;
  document.getElementById('pressureVal').textContent = data.main.pressure;
  document.getElementById('dewPoint').textContent  = `${Math.round(data.main.temp - ((100 - data.main.humidity)/5))}°C`;

  // UV Index — approximated from icon code (real UV needs One Call API)
  const uvApprox = estimateUV(data.weather[0].id, data.clouds.all);
  document.getElementById('uvIndex').textContent = uvApprox;

  // Sunrise / Sunset
  const sr = new Date(data.sys.sunrise * 1000);
  const ss = new Date(data.sys.sunset  * 1000);
  document.getElementById('sunrise').textContent = formatTime(sr);
  document.getElementById('sunset').textContent  = formatTime(ss);

  // Animate sun arc
  animateSunArc(sr, ss);

  // Animate pressure gauge
  animatePressureGauge(data.main.pressure);

  // Weather icon
  document.getElementById('weatherIconMain').textContent = getWeatherEmoji(data.weather[0].id);
}

// ── Forecast ──
function renderForecast(data) {
  const grid = document.getElementById('forecastGrid');
  grid.innerHTML = '';

  // Group 3h items by day
  const days = {};
  data.list.forEach(item => {
    const d = new Date(item.dt * 1000);
    const key = d.toDateString();
    if (!days[key]) days[key] = [];
    days[key].push(item);
  });

  // Take up to 5 days (skip today)
  const keys = Object.keys(days).slice(1, 6);
  forecastData = keys.map(k => {
    const items    = days[k];
    const temps    = items.map(i => i.main.temp);
    const maxTemp  = Math.max(...temps);
    const minTemp  = Math.min(...temps);
    const midItem  = items[Math.floor(items.length/2)];
    return {
      date:    new Date(items[0].dt * 1000),
      high:    maxTemp,
      low:     minTemp,
      icon:    midItem.weather[0].id,
      desc:    midItem.weather[0].description
    };
  });

  forecastData.forEach((day, i) => {
    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.style.animationDelay = `${i * 0.06}s`;
    card.innerHTML = `
      <div class="fc-day">${formatDayShort(day.date)}</div>
      <span class="fc-icon">${getWeatherEmoji(day.icon)}</span>
      <div class="fc-high">${displayTemp(day.high)}</div>
      <div class="fc-low">${displayTemp(day.low)}</div>
      <div class="fc-desc">${day.desc}</div>
    `;
    grid.appendChild(card);
  });
}

// ── Hourly ──
function renderHourly(data) {
  const scroll = document.getElementById('hourlyScroll');
  scroll.innerHTML = '';

  const now = Date.now();
  // Next 24 items (3h intervals = 72h but we pick first 24h = 8 items)
  const items = data.list.slice(0, 12);

  items.forEach((item, i) => {
    const d = new Date(item.dt * 1000);
    const el = document.createElement('div');
    el.className = 'hourly-item' + (i === 0 ? ' current-hour' : '');
    el.innerHTML = `
      <div class="h-time">${i === 0 ? 'Now' : formatTimeShort(d)}</div>
      <span class="h-icon">${getWeatherEmoji(item.weather[0].id)}</span>
      <div class="h-temp">${displayTemp(item.main.temp)}</div>
    `;
    scroll.appendChild(el);
  });
}

// ═══════════════════════════════════════════
// TEMPERATURE UNIT TOGGLE
// ═══════════════════════════════════════════
function switchUnit(unit) {
  currentUnit = unit;
  celsiusBtn.classList.toggle('active', unit === 'C');
  fahrenheitBtn.classList.toggle('active', unit === 'F');
  updateTempDisplay();
  // Re-render forecast cards
  document.querySelectorAll('.forecast-card').forEach((card, i) => {
    if (!forecastData[i]) return;
    card.querySelector('.fc-high').textContent = displayTemp(forecastData[i].high);
    card.querySelector('.fc-low').textContent  = displayTemp(forecastData[i].low);
  });
  // Re-render hourly
  document.querySelectorAll('.hourly-item .h-temp').forEach((el, i) => {
    const hourlyItems = document.querySelectorAll('.hourly-item');
    // We stored raw data globally — just rebuild
  });
}

function updateTempDisplay() {
  if (rawTempC === null) return;
  document.getElementById('tempValue').textContent  = displayTemp(rawTempC);
  document.getElementById('feelsLike').textContent  = displayTemp(rawFeelsC);
  document.getElementById('tempHigh').textContent   = displayTemp(rawHighC);
  document.getElementById('tempLow').textContent    = displayTemp(rawLowC);
}

function displayTemp(c) {
  if (currentUnit === 'C') return `${Math.round(c)}°`;
  return `${Math.round(c * 9/5 + 32)}°`;
}

// ═══════════════════════════════════════════
// WEATHER THEME & FX
// ═══════════════════════════════════════════
// Map OWM condition IDs to themes
function setWeatherTheme(main, id) {
  // Clear previous effects
  weatherFx.innerHTML = '';
  document.body.classList.remove('wx-sunny','wx-rainy','wx-stormy','wx-snowy','wx-cloudy','wx-fog');

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  if (id >= 200 && id < 300) {
    // Thunderstorm
    document.body.classList.add('wx-stormy');
    bgGradient.style.background = isDark
      ? 'radial-gradient(ellipse at 50% 0%, rgba(60,30,90,0.6), transparent), radial-gradient(ellipse at 80% 80%, rgba(20,20,60,0.5), transparent)'
      : 'radial-gradient(ellipse at 50% 0%, rgba(80,50,120,0.3), transparent)';
    spawnRain(80);
    spawnLightning();
  } else if (id >= 300 && id < 600) {
    // Rain / Drizzle
    document.body.classList.add('wx-rainy');
    bgGradient.style.background = isDark
      ? 'radial-gradient(ellipse at 30% 0%, rgba(30,50,100,0.5), transparent), radial-gradient(ellipse at 80% 80%, rgba(10,30,60,0.4), transparent)'
      : 'radial-gradient(ellipse at 30% 0%, rgba(100,130,180,0.3), transparent)';
    spawnRain(id < 400 ? 30 : 60);
  } else if (id >= 600 && id < 700) {
    // Snow
    document.body.classList.add('wx-snowy');
    bgGradient.style.background = isDark
      ? 'radial-gradient(ellipse at 50% -20%, rgba(150,180,220,0.2), transparent)'
      : 'radial-gradient(ellipse at 50% -20%, rgba(200,220,255,0.4), transparent)';
    spawnSnow(40);
  } else if (id >= 700 && id < 800) {
    // Atmosphere (fog/mist)
    document.body.classList.add('wx-fog');
    bgGradient.style.background = isDark
      ? 'radial-gradient(ellipse at 50% 50%, rgba(100,100,100,0.3), transparent)'
      : 'radial-gradient(ellipse at 50% 50%, rgba(180,180,180,0.3), transparent)';
  } else if (id === 800) {
    // Clear / Sunny
    document.body.classList.add('wx-sunny');
    bgGradient.style.background = isDark
      ? 'radial-gradient(ellipse at 70% -10%, rgba(255,180,50,0.2), transparent), radial-gradient(ellipse at 20% 90%, rgba(0,100,200,0.15), transparent)'
      : 'radial-gradient(ellipse at 70% -10%, rgba(255,200,80,0.4), transparent), radial-gradient(ellipse at 20% 90%, rgba(100,180,255,0.2), transparent)';
  } else {
    // Cloudy
    document.body.classList.add('wx-cloudy');
    bgGradient.style.background = isDark
      ? 'radial-gradient(ellipse at 40% 0%, rgba(50,70,100,0.4), transparent)'
      : 'radial-gradient(ellipse at 40% 0%, rgba(150,170,200,0.3), transparent)';
    spawnClouds();
  }
}

function spawnRain(count) {
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('div');
    drop.className = 'rain-drop';
    drop.style.left    = `${Math.random() * 100}vw`;
    drop.style.height  = `${Math.random() * 20 + 10}px`;
    drop.style.opacity = `${Math.random() * 0.5 + 0.2}`;
    drop.style.animationDuration = `${Math.random() * 0.5 + 0.4}s`;
    drop.style.animationDelay   = `${Math.random() * 2}s`;
    weatherFx.appendChild(drop);
  }
}

function spawnSnow(count) {
  const flakes = ['❄', '❅', '❆', '✦', '·'];
  for (let i = 0; i < count; i++) {
    const fl = document.createElement('div');
    fl.className = 'snow-flake';
    fl.textContent = flakes[Math.floor(Math.random() * flakes.length)];
    fl.style.left  = `${Math.random() * 100}vw`;
    fl.style.fontSize = `${Math.random() * 14 + 8}px`;
    fl.style.animationDuration = `${Math.random() * 4 + 4}s`;
    fl.style.animationDelay   = `${Math.random() * 6}s`;
    weatherFx.appendChild(fl);
  }
}

function spawnLightning() {
  const l = document.createElement('div');
  l.className = 'lightning active';
  weatherFx.appendChild(l);
}

function spawnClouds() {
  const emojis = ['☁','🌥','⛅'];
  for (let i = 0; i < 3; i++) {
    const c = document.createElement('div');
    c.className = 'cloud-drift';
    c.textContent = emojis[i % emojis.length];
    c.style.top  = `${Math.random() * 30 + 5}vh`;
    c.style.animationDuration = `${Math.random() * 40 + 60}s`;
    c.style.animationDelay   = `${-Math.random() * 60}s`;
    weatherFx.appendChild(c);
  }
}

// ═══════════════════════════════════════════
// ANIMATED SUN ARC
// ═══════════════════════════════════════════
function animateSunArc(sunrise, sunset) {
  const now       = Date.now();
  const total     = sunset - sunrise;
  const elapsed   = now - sunrise;
  const progress  = Math.max(0, Math.min(1, elapsed / total));

  // Arc path total length ≈ 345
  const arcLen  = 345;
  const offset  = arcLen * (1 - progress);
  const arcFill = document.getElementById('sunArcFill');
  const sunDot  = document.getElementById('sunDot');

  arcFill.style.strokeDasharray  = arcLen;
  arcFill.style.strokeDashoffset = offset;

  // Animate dot along arc (SVG arc from 20,130 to 240,130, radius 110)
  const angle  = Math.PI * (1 - progress);  // 0 = right, PI = left
  const cx     = 130 + 110 * Math.cos(angle);
  const cy     = 130 - 110 * Math.sin(angle);
  setTimeout(() => {
    sunDot.setAttribute('cx', cx.toFixed(1));
    sunDot.setAttribute('cy', cy.toFixed(1));
  }, 100);
}

// ═══════════════════════════════════════════
// PRESSURE GAUGE ANIMATION
// ═══════════════════════════════════════════
function animatePressureGauge(pressure) {
  // Normal range: 960 – 1060 hPa
  const min = 960, max = 1060;
  const ratio = Math.max(0, Math.min(1, (pressure - min) / (max - min)));
  const arcLen = 251.2;
  const offset = arcLen * (1 - ratio);
  const bar = document.getElementById('pressureArc');
  setTimeout(() => { bar.style.strokeDashoffset = offset; }, 200);
}

// ═══════════════════════════════════════════
// PARTICLE BACKGROUND
// ═══════════════════════════════════════════
function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  const ctx    = canvas.getContext('2d');
  let   W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Create subtle star-like particles
  for (let i = 0; i < 60; i++) {
    particles.push({
      x: Math.random() * (window.innerWidth  || 1200),
      y: Math.random() * (window.innerHeight || 800),
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      a: Math.random()
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    particles.forEach(p => {
      p.a += 0.005;
      const alpha = (Math.sin(p.a) * 0.5 + 0.5) * (isDark ? 0.5 : 0.2);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fill();
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;
    });
    particleAnim = requestAnimationFrame(draw);
  }
  draw();
}

// ═══════════════════════════════════════════
// THEME TOGGLE
// ═══════════════════════════════════════════
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  toggleIcon.textContent = isDark ? '☀' : '☽';
}

// ═══════════════════════════════════════════
// UI STATE HELPERS
// ═══════════════════════════════════════════
function showLoader() {
  loader.classList.add('active');
  dashboard.classList.remove('active');
  errorState.classList.remove('active');
}

function hideLoader() {
  loader.classList.remove('active');
}

function showError(msg) {
  hideLoader();
  dashboard.classList.remove('active');
  errorMsg.textContent = msg;
  errorState.classList.add('active');
}

// ═══════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════
function formatDate(d) {
  return d.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });
}

function formatTime(d) {
  return d.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', hour12: true });
}

function formatTimeShort(d) {
  return d.toLocaleTimeString('en-US', { hour:'numeric', hour12: true });
}

function formatDayShort(d) {
  return d.toLocaleDateString('en-US', { weekday:'short' }).toUpperCase();
}

// Rough UV index estimate from clouds + condition code
function estimateUV(id, clouds) {
  if (id >= 200 && id < 700) return '1';
  const cover = clouds / 100;
  const base = id === 800 ? 8 : id >= 801 && id <= 802 ? 5 : 3;
  return Math.max(1, Math.round(base * (1 - cover * 0.7))).toString();
}

// Map OWM condition IDs to emoji icons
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