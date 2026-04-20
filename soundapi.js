const audioFileInput = document.getElementById('audio-file');
const trackName = document.getElementById('track-name');
const canvas = document.getElementById('visualizer');
const progressBar = document.getElementById('progress-bar');
const progressFill = document.getElementById('progress-fill');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');
const btnPlay = document.getElementById('btn-play');
const btnSkipBack = document.getElementById('btn-skip-back');
const btnSkipFwd = document.getElementById('btn-skip-fwd');
const volumeSlider = document.getElementById('volume-slider');
const volumeDisplay = document.getElementById('volume-display');
const btnLoop = document.getElementById('btn-loop');
const speedButtons = document.querySelectorAll('.speed-btn');

const audio   = new Audio();  // the audio element that plays sound
let isLooping = false;        // tracks whether loop mode is on
   
let audioContext = null;
let analyser     = null;
let sourceNode   = null;
   
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs    = Math.floor(seconds % 60);
    return minutes + ':' + (secs < 10 ? '0' : '') + secs;
}
   
function setupWebAudioAPI() {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    sourceNode = audioContext.createMediaElementSource(audio);
   
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;  
   
    sourceNode.connect(analyser);
    analyser.connect(audioContext.destination);
}
   
function drawVisualizer() {
    const ctx       = canvas.getContext('2d');
    const W         = canvas.width;
    const H         = canvas.height;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
   
    function draw() {
        requestAnimationFrame(draw);             
        analyser.getByteFrequencyData(dataArray); 
        ctx.clearRect(0, 0, W, H);              
   
        const barWidth = (W / dataArray.length) * 2;
        let x = 0;
   
        for (let i = 0; i < dataArray.length; i++) {
            const barHeight = (dataArray[i] / 255) * H;
            ctx.fillStyle = '#2a7ae2';
            ctx.fillRect(x, H - barHeight, barWidth - 1, barHeight);
            x += barWidth;
        }
    }
   
    draw();
}
   
audioFileInput.addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (!file) return;
   
    audio.src = URL.createObjectURL(file);
    audio.load();
    trackName.textContent = file.name.replace(/\.[^.]+$/, '');
   
    if (!audioContext) {
        setupWebAudioAPI();
        drawVisualizer();
    }
     audio.play().catch(function() {});
   });
   
   audio.addEventListener('loadedmetadata', function() {
     totalTimeEl.textContent = formatTime(audio.duration);
   });
   
   // Update time display and progress bar as the track plays
   audio.addEventListener('timeupdate', function() {
     if (!audio.duration) return;
     currentTimeEl.textContent = formatTime(audio.currentTime);
     const percent = (audio.currentTime / audio.duration) * 100;
     progressFill.style.width = percent + '%';
   });
   
   // Keep Play button label in sync with playback state
   audio.addEventListener('play',  function() { btnPlay.textContent = 'Pause'; });
   audio.addEventListener('pause', function() { btnPlay.textContent = 'Play'; });
   
   btnPlay.addEventListener('click', function() {
     if (audioContext && audioContext.state === 'suspended') audioContext.resume();
     if (audio.paused) { audio.play(); } else { audio.pause(); }
   });
   
   btnSkipBack.addEventListener('click', function() {
     audio.currentTime = Math.max(0, audio.currentTime - 10);
   });
   
   btnSkipFwd.addEventListener('click', function() {
     audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10);
   });
   
   // Seek by clicking on the progress bar
   progressBar.addEventListener('click', function(event) {
     if (!audio.duration) return;
     const rect  = progressBar.getBoundingClientRect();
     const ratio = (event.clientX - rect.left) / rect.width;
     audio.currentTime = ratio * audio.duration;
   });
   
   volumeSlider.addEventListener('input', function() {
     const value  = parseInt(volumeSlider.value);
     audio.volume = value / 100;
     volumeDisplay.textContent = value + '%';
   });
   
   audio.volume = 0.8;
   
   btnLoop.addEventListener('click', function() {
     isLooping  = !isLooping;
     audio.loop = isLooping;
     btnLoop.textContent = isLooping ? 'Loop: On' : 'Loop: Off';
     btnLoop.classList.toggle('active', isLooping);
   });
   
   speedButtons.forEach(function(button) {
     button.addEventListener('click', function() {
       audio.playbackRate = parseFloat(button.dataset.speed);
       speedButtons.forEach(function(btn) { btn.classList.remove('active'); });
       button.classList.add('active');
     });
   });
   
   document.addEventListener('keydown', function(event) {
     if (event.target.tagName === 'INPUT') return; 
   
     switch (event.key) {
       case ' ':
         event.preventDefault();
         btnPlay.click();
         break;
       case 'l':
       case 'L':
         btnLoop.click();
         break;
       case 'ArrowLeft':
         event.preventDefault();
         btnSkipBack.click();
         break;
       case 'ArrowRight':
         event.preventDefault();
         btnSkipFwd.click();
         break;
       case 'ArrowUp':
         event.preventDefault();
         volumeSlider.value = Math.min(100, parseInt(volumeSlider.value) + 5);
         volumeSlider.dispatchEvent(new Event('input'));
         break;
       case 'ArrowDown':
         event.preventDefault();
         volumeSlider.value = Math.max(0, parseInt(volumeSlider.value) - 5);
         volumeSlider.dispatchEvent(new Event('input'));
         break;
     }
   });