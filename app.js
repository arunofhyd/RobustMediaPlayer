// --- Initialization of Lucide Icons ---
lucide.createIcons();

// --- Core Application Logic ---
const videoPlayer = document.getElementById('videoPlayer');
const iframePlayer = document.getElementById('iframePlayer');
const youtubePlayerContainer = document.getElementById('youtubePlayerContainer');
const subtitleOverlay = document.getElementById('subtitleOverlay');
const subtitleOverlayText = document.getElementById('subtitleOverlayText');
const videoUrlInput = document.getElementById('videoUrl');
const loadUrlBtn = document.getElementById('loadUrlBtn');
const videoFileInput = document.getElementById('videoFile');
const subtitleFileInput = document.getElementById('subtitleFile');
const toastContainer = document.getElementById('toastContainer');
const mainCard = document.getElementById('mainCard');
const dragDropOverlay = document.getElementById('dragDropOverlay');
const themeToggle = document.getElementById('themeToggle');
const loopToggle = document.getElementById('loopToggle');
const overlayControls = document.getElementById('overlayControls');
const feedbackIndicator = document.getElementById('feedbackIndicator');
const indicatorIconWrapper = document.getElementById('indicatorIconWrapper');

const subtitleStyleSheet = document.getElementById('subtitle-style');

// Settings DOM elements
const settingsToggle = document.getElementById('settingsToggle');
const settingsPanel = document.getElementById('settingsPanel');
const pipToggle = document.getElementById('pipToggle');
const fullscreenToggle = document.getElementById('fullscreenToggle');
const screenshotBtn = document.getElementById('screenshotBtn');
const resetSettingsBtn = document.getElementById('resetSettingsBtn');

// Help Modal Elements
const helpBtn = document.getElementById('helpBtn');
const helpModal = document.getElementById('helpModal');
const closeHelpBtn = document.getElementById('closeHelpBtn');
const playlistToggleBtn = document.getElementById('playlistToggleBtn');

// Audio Visualizer Elements
const canvas = document.getElementById('audioVisualizer');
const canvasCtx = canvas.getContext('2d');

// Playlist Elements
const playlistSidebar = document.getElementById('playlistSidebar');
const playlistContainer = document.getElementById('playlistContainer');
const playlistCount = document.getElementById('playlistCount');

// Subtitle Elements
const subtitleDemo = document.getElementById('subtitleDemo');
const demoText = document.getElementById('demoText');
const subFontColorInput = document.getElementById('subFontColor');
const subFontSizeInput = document.getElementById('subFontSize');
const subFontFamilyInput = document.getElementById('subFontFamily');
const subOffsetInput = document.getElementById('subOffset');
const syncSubStartBtn = document.getElementById('syncSubStartBtn');
const autoSyncBtn = document.getElementById('autoSyncBtn');

const currentFontSizeSpan = document.getElementById('currentFontSize');
const currentSubOffsetSpan = document.getElementById('currentSubOffset');

// Video Filter Inputs
const videoBrightnessInput = document.getElementById('videoBrightness');
const videoContrastInput = document.getElementById('videoContrast');
const videoSaturationInput = document.getElementById('videoSaturation');
const valBrightness = document.getElementById('valBrightness');
const valContrast = document.getElementById('valContrast');
const valSaturation = document.getElementById('valSaturation');

// --- State Management ---
let feedbackTimeout;
let demoHideTimeout = null;
let currentVideoBlobUrl = null;
let currentMediaId = null;
let lastMediaFile = null;
let hls;
let originalCues = [];
let activeTrack = null;
let playbackMode = 'normal'; // normal, loop-one, loop-all, shuffle
let currentPlayerMode = 'video'; // 'video', 'youtube', 'iframe'
let isYouTubeApiReady = false;
let ytPlayer = null;
let ytSubtitleTimer = null;
let pendingYouTubeVideoId = null;
let pendingYouTubeStartSec = 0;
const SUB_SETTINGS_KEY = 'subtitleSettings';
const URL_HISTORY_KEY = 'urlHistory';

// YouTube IFrame API Ready Callback
window.onYouTubeIframeAPIReady = function() {
    isYouTubeApiReady = true;
    if (pendingYouTubeVideoId) {
        initOrLoadYouTubePlayer(pendingYouTubeVideoId, pendingYouTubeStartSec);
        pendingYouTubeVideoId = null;
    }
};
if (typeof YT !== 'undefined' && YT && YT.Player) {
    isYouTubeApiReady = true;
}

function getCurrentPlaybackTime() {
    if (currentPlayerMode === 'youtube' && ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
        return ytPlayer.getCurrentTime() || 0;
    }
    return videoPlayer.currentTime || 0;
}

function getMediaDuration() {
    if (currentPlayerMode === 'youtube' && ytPlayer && typeof ytPlayer.getDuration === 'function') {
        return ytPlayer.getDuration() || 0;
    }
    return videoPlayer.duration || 0;
}

// Audio Context State
let audioCtx;
let audioSource;
let analyser;
let isVisualizerRunning = false;
let visualizerStyle = 'bars';
let visualizerHue = 217;
let visualizerSaturation = 80;
let visualizerLightness = 60;
let isAudioFile = false;

// Playlist State
let playlist = [];
let currentPlaylistIndex = -1;

// PiP State
let pipVideo = null;

// --- Theme Toggle Logic ---
function setTheme(theme) {
    const root = document.documentElement;
    if (theme === 'light') {
        root.classList.remove('dark');
        localStorage.setItem('theme', 'light');
    } else {
        root.classList.add('dark');
        localStorage.setItem('theme', 'dark');
    }
}

themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'light' : 'dark');
});

const storedTheme = localStorage.getItem('theme');
if (storedTheme) {
    setTheme(storedTheme);
} else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    setTheme('light');
} else {
    setTheme('dark');
}

// --- Loop/Shuffle Logic ---
const playbackModes = ['normal', 'loop-one', 'loop-all', 'shuffle'];

loopToggle.addEventListener('click', () => {
    const currentIndex = playbackModes.indexOf(playbackMode);
    const nextIndex = (currentIndex + 1) % playbackModes.length;
    playbackMode = playbackModes[nextIndex];
    updatePlaybackModeUI();
});

function updatePlaybackModeUI() {
    let iconName = 'arrow-right-circle';
    let title = 'Mode: Normal';
    let active = false;

    videoPlayer.loop = false;

    switch(playbackMode) {
        case 'normal':
            iconName = 'arrow-right-circle';
            title = 'Mode: Normal';
            active = false;
            break;
        case 'loop-one':
            iconName = 'repeat-1';
            title = 'Mode: Loop One';
            active = true;
            videoPlayer.loop = true;
            if (currentPlayerMode === 'youtube' && ytPlayer && typeof ytPlayer.setLoop === 'function') {
                ytPlayer.setLoop(true);
            }
            break;
        case 'loop-all':
            iconName = 'repeat';
            title = 'Mode: Loop All';
            active = true;
            break;
        case 'shuffle':
            iconName = 'shuffle';
            title = 'Mode: Shuffle';
            active = true;
            break;
    }

    loopToggle.innerHTML = `<i data-lucide="${iconName}" class="h-5 w-5 sm:h-6 sm:w-6"></i>`;
    lucide.createIcons({ root: loopToggle });
    loopToggle.title = title;

    if (active) {
        loopToggle.classList.remove('bg-black/50', 'text-white');
        loopToggle.classList.add('bg-primary', 'text-primary-foreground');
    } else {
        loopToggle.classList.remove('bg-primary', 'text-primary-foreground');
        loopToggle.classList.add('bg-black/50', 'text-white');
    }
    
    showTemporaryAlert(title, 'info');
}

// --- Dynamic Subtitle Demo Logic (Appears on change, auto-hides) ---
function showSubtitleDemoTemporary(duration = 1200) {
    if (!subtitleDemo || !demoText) return;

    if (demoHideTimeout) {
        clearTimeout(demoHideTimeout);
        demoHideTimeout = null;
    }

    let textToShow = "The quick brown fox jumps over the lazy dog";
    if (activeTrack && activeTrack.activeCues && activeTrack.activeCues.length > 0) {
        textToShow = activeTrack.activeCues[0].text;
    } else if (originalCues && originalCues.length > 0) {
        const curTime = getCurrentPlaybackTime();
        let nearest = originalCues[0];
        let minDiff = Math.abs(originalCues[0].start - curTime);
        for (let i = 1; i < originalCues.length; i++) {
            const diff = Math.abs(originalCues[i].start - curTime);
            if (diff < minDiff) {
                minDiff = diff;
                nearest = originalCues[i];
            }
        }
        if (nearest && nearest.text) {
            textToShow = nearest.text;
        }
    }

    demoText.textContent = textToShow;
    subtitleDemo.classList.remove('hidden');
    requestAnimationFrame(() => {
        subtitleDemo.classList.remove('demo-hidden');
        subtitleDemo.classList.add('demo-visible');
    });

    demoHideTimeout = setTimeout(() => {
        subtitleDemo.classList.remove('demo-visible');
        subtitleDemo.classList.add('demo-hidden');
        setTimeout(() => {
            if (subtitleDemo.classList.contains('demo-hidden')) {
                subtitleDemo.classList.add('hidden');
            }
        }, 260);
    }, duration);
}

// --- Subtitle Styling & Offset Logic ---
function loadSubtitleSettings() {
    const savedSettings = localStorage.getItem(SUB_SETTINGS_KEY);
    const defaultSettings = {
        fontColor: '#ffffff',
        fontSize: '24px',
        fontFamily: "'Inter', sans-serif",
        subOffset: 0.0,
    };
    const settings = savedSettings ? JSON.parse(savedSettings) : defaultSettings;

    if (savedSettings && settings.bgColor) {
        delete settings.bgColor;
        delete settings.bgOpacity;
        localStorage.setItem(SUB_SETTINGS_KEY, JSON.stringify(settings));
    }

    subFontColorInput.value = settings.fontColor || '#ffffff';
    const sizeInPixels = parseInt(String(settings.fontSize).replace('px', '')) || 24;
    subFontSizeInput.value = Math.max(2, Math.min(100, sizeInPixels));
    subOffsetInput.value = parseFloat(settings.subOffset) || 0.0;
    subFontFamilyInput.value = settings.fontFamily || "'Inter', sans-serif";

    applySubtitleStyles();
    applySubtitleOffset();
}

function applySubtitleStyles() {
    const rawFontSize = subFontSizeInput.value;
    const rawOffset = parseFloat(subOffsetInput.value).toFixed(1);

    const settings = {
        fontColor: subFontColorInput.value,
        fontSize: rawFontSize + 'px',
        fontFamily: subFontFamilyInput.value,
        subOffset: rawOffset,
    };

    if (currentFontSizeSpan) currentFontSizeSpan.textContent = settings.fontSize;
    if (currentSubOffsetSpan) currentSubOffsetSpan.textContent = rawOffset;

    localStorage.setItem(SUB_SETTINGS_KEY, JSON.stringify(settings));

    const cssRule = `
        video::cue {
            color: ${settings.fontColor} !important;
            background-color: transparent !important;
            font-size: ${settings.fontSize} !important;
            font-family: ${settings.fontFamily} !important;
            text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
            padding: 0 !important;
            border-radius: 0 !important;
        }
    `;
    subtitleStyleSheet.textContent = cssRule;

    const proportionalSize = (parseInt(rawFontSize) / 100) * 5;
    const demoFontSize = Math.max(0.5, Math.min(6.0, proportionalSize));

    demoText.style.color = settings.fontColor;
    demoText.style.backgroundColor = 'transparent';
    demoText.style.fontSize = demoFontSize + 'vw';
    demoText.style.fontFamily = settings.fontFamily;
    demoText.style.textShadow = '2px 2px 4px rgba(0, 0, 0, 0.8)';
    demoText.style.display = 'inline-block';
    demoText.style.padding = '0';
    demoText.style.borderRadius = '0';

    // Style the real-time subtitle overlay (used for YouTube and custom rendering)
    if (subtitleOverlayText) {
        const overlayFontSize = Math.max(1.2, Math.min(5.0, proportionalSize));
        subtitleOverlayText.style.color = settings.fontColor;
        subtitleOverlayText.style.fontFamily = settings.fontFamily;
        subtitleOverlayText.style.fontSize = `clamp(16px, ${overlayFontSize}vw, ${settings.fontSize})`;
        subtitleOverlayText.style.textShadow = '2px 2px 4px rgba(0, 0, 0, 0.95), 0 0 8px rgba(0, 0, 0, 0.85)';
        subtitleOverlayText.style.lineHeight = '1.35';
        subtitleOverlayText.style.backgroundColor = 'rgba(0, 0, 0, 0.55)';
        subtitleOverlayText.style.padding = '4px 14px';
        subtitleOverlayText.style.borderRadius = '0.375rem';
    }

    applySubtitleOffset();
}

function applySubtitleOffset() {
    const offset = parseFloat(subOffsetInput.value) || 0.0;
    currentSubOffsetSpan.textContent = offset.toFixed(1);

    const tracks = videoPlayer.textTracks || [];
    let currentTrack = null;

    for (let i = 0; i < tracks.length; i++) {
        if (tracks[i].mode === 'showing' || tracks[i].default) {
            currentTrack = tracks[i];
            break;
        }
    }

    if (currentTrack) {
        if (currentTrack !== activeTrack || originalCues.length === 0) {
            if (currentTrack.cues && currentTrack.cues.length > 0) {
                originalCues = Array.from(currentTrack.cues).map(cue => ({
                    start: cue.startTime,
                    end: cue.endTime,
                    text: cue.text
                }));
                activeTrack = currentTrack;
            } else {
                currentTrack.addEventListener('load', applySubtitleOffset, { once: true });
            }
        }

        while (currentTrack.cues && currentTrack.cues.length > 0) {
            currentTrack.removeCue(currentTrack.cues[0]);
        }

        originalCues.forEach(cueData => {
            const newStartTime = Math.max(0, cueData.start + offset);
            const newEndTime = Math.max(newStartTime, cueData.end + offset);
            const newCue = new VTTCue(newStartTime, newEndTime, cueData.text);
            currentTrack.addCue(newCue);
        });
        currentTrack.mode = 'showing';
    }

    // Update Quick Sync Button
    if (originalCues.length > 0) {
        const firstCue = originalCues[0];
        syncSubStartBtn.textContent = `Sync to: "${firstCue.text.replace(/\n/g, ' ').substring(0, 18)}..."`;
        syncSubStartBtn.onclick = () => {
            const currentVidTime = getCurrentPlaybackTime();
            const newOffset = currentVidTime - firstCue.start;
            subOffsetInput.value = newOffset.toFixed(1);
            applySubtitleStyles();
            showSubtitleDemoTemporary(1200);
            showTemporaryAlert(`Synced to ${formatTime(currentVidTime)}`, 'success');
        };
    }

    // Refresh overlay subtitle if YouTube is playing or paused
    if (currentPlayerMode === 'youtube' && ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
        updateSubtitleDisplay(ytPlayer.getCurrentTime());
    }
}

// Attach live styling changes with temporary preview
[subFontColorInput, subFontFamilyInput, subFontSizeInput, subOffsetInput].forEach(input => {
    const eventType = input.type === 'range' ? 'input' : 'change';
    input.addEventListener(eventType, () => {
        applySubtitleStyles();
        showSubtitleDemoTemporary(1200);
    });
});

// --- 1-Click Audio Auto-Sync Logic ---
async function autoSyncSubtitlesToAudio() {
    if (!originalCues || originalCues.length === 0) {
        showTemporaryAlert('Load a subtitle file first.', 'error');
        return;
    }

    if (currentPlayerMode === 'youtube') {
        const curTime = (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') ? ytPlayer.getCurrentTime() : 0;
        const offset = parseFloat(subOffsetInput.value) || 0;
        let nearest = originalCues[0];
        let minDiff = Math.abs((originalCues[0].start + offset) - curTime);
        for (let i = 1; i < originalCues.length; i++) {
            const diff = Math.abs((originalCues[i].start + offset) - curTime);
            if (diff < minDiff) {
                minDiff = diff;
                nearest = originalCues[i];
            }
        }
        const newOffset = parseFloat((curTime - nearest.start).toFixed(1));
        subOffsetInput.value = newOffset;
        applySubtitleStyles();
        showSubtitleDemoTemporary(1500);
        showTemporaryAlert(`Auto-synced to current scene (${newOffset >= 0 ? '+' : ''}${newOffset}s)`, 'success');
        return;
    }

    if (videoPlayer.style.display === 'none' || (!videoPlayer.src && !lastMediaFile)) {
        showTemporaryAlert('Load a video/audio file first.', 'error');
        return;
    }

    autoSyncBtn.disabled = true;
    showTemporaryAlert('Analyzing audio speech bursts...', 'info');

    try {
        let audioBuffer = null;
        const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
        const tempCtx = new AudioCtxClass();

        if (lastMediaFile) {
            try {
                const sliceSize = Math.min(lastMediaFile.size, 15 * 1024 * 1024);
                const fileSlice = lastMediaFile.slice(0, sliceSize);
                const arrayBuffer = await fileSlice.arrayBuffer();
                audioBuffer = await tempCtx.decodeAudioData(arrayBuffer);
            } catch (e) {
                console.warn('Audio slice decode error:', e);
            }
        }

        if (!audioBuffer && videoPlayer.src && videoPlayer.src.startsWith('blob:')) {
            try {
                const resp = await fetch(videoPlayer.src);
                const arrayBuffer = await resp.arrayBuffer();
                audioBuffer = await tempCtx.decodeAudioData(arrayBuffer);
            } catch (e) {
                console.warn('Blob audio decode error:', e);
            }
        }

        if (audioBuffer) {
            const channelData = audioBuffer.getChannelData(0);
            const sampleRate = audioBuffer.sampleRate;
            const duration = Math.min(audioBuffer.duration, 150);
            const binSizeSec = 0.05; // 50ms bins
            const totalBins = Math.floor(duration / binSizeSec);
            const samplesPerBin = Math.floor(sampleRate * binSizeSec);

            // Compute RMS volume envelope
            const audioEnergy = new Float32Array(totalBins);
            let totalEnergy = 0;
            for (let i = 0; i < totalBins; i++) {
                let sumSq = 0;
                const startSample = i * samplesPerBin;
                const endSample = Math.min(startSample + samplesPerBin, channelData.length);
                for (let s = startSample; s < endSample; s += 2) {
                    sumSq += channelData[s] * channelData[s];
                }
                const rms = Math.sqrt(sumSq / ((endSample - startSample) / 2 || 1));
                audioEnergy[i] = rms;
                totalEnergy += rms;
            }

            const meanEnergy = totalEnergy / totalBins;
            let energyStd = 0;
            for (let i = 0; i < totalBins; i++) {
                energyStd += (audioEnergy[i] - meanEnergy) ** 2;
            }
            energyStd = Math.sqrt(energyStd / totalBins);
            const vadThreshold = meanEnergy + 0.25 * energyStd;

            const speechActivity = new Float32Array(totalBins);
            for (let i = 0; i < totalBins; i++) {
                speechActivity[i] = audioEnergy[i] > vadThreshold ? 1.0 : 0.0;
            }

            // Subtitle Presence Mask
            const subPresence = new Float32Array(totalBins);
            originalCues.forEach(cue => {
                const startBin = Math.max(0, Math.floor(cue.start / binSizeSec));
                const endBin = Math.min(totalBins - 1, Math.ceil(cue.end / binSizeSec));
                for (let b = startBin; b <= endBin; b++) {
                    subPresence[b] = 1.0;
                }
            });

            // Cross-correlation over [-30s, +30s]
            const maxShiftSec = 30.0;
            const maxShiftBins = Math.floor(maxShiftSec / binSizeSec);
            let bestShiftBins = 0;
            let maxScore = -Infinity;

            for (let shift = -maxShiftBins; shift <= maxShiftBins; shift++) {
                let score = 0;
                let overlap = 0;
                for (let i = 0; i < totalBins; i++) {
                    const subIdx = i - shift;
                    if (subIdx >= 0 && subIdx < totalBins) {
                        score += speechActivity[i] * subPresence[subIdx];
                        overlap++;
                    }
                }
                const normalizedScore = overlap > 0 ? score / Math.sqrt(overlap) : 0;
                if (normalizedScore > maxScore) {
                    maxScore = normalizedScore;
                    bestShiftBins = shift;
                }
            }

            const optimalOffset = bestShiftBins * binSizeSec;
            const clampedOffset = Math.max(-60, Math.min(60, optimalOffset));
            const roundedOffset = parseFloat(clampedOffset.toFixed(1));

            subOffsetInput.value = roundedOffset;
            applySubtitleStyles();
            showSubtitleDemoTemporary(1500);
            showTemporaryAlert(`Auto-synced: ${roundedOffset >= 0 ? '+' : ''}${roundedOffset.toFixed(1)}s`, 'success');
        } else {
            // Fallback: sync nearest cue to current time
            const curTime = videoPlayer.currentTime || 0;
            const offset = parseFloat(subOffsetInput.value) || 0;
            let nearest = originalCues[0];
            let minDiff = Math.abs((originalCues[0].start + offset) - curTime);
            for (let i = 1; i < originalCues.length; i++) {
                const diff = Math.abs((originalCues[i].start + offset) - curTime);
                if (diff < minDiff) {
                    minDiff = diff;
                    nearest = originalCues[i];
                }
            }
            const newOffset = curTime - nearest.start;
            subOffsetInput.value = newOffset.toFixed(1);
            applySubtitleStyles();
            showSubtitleDemoTemporary(1200);
            showTemporaryAlert(`Auto-synced to "${nearest.text.substring(0, 15)}..."`, 'success');
        }
        tempCtx.close().catch(() => {});
    } catch (err) {
        console.warn('Auto-sync error:', err);
        showTemporaryAlert('Auto-sync failed.', 'error');
    } finally {
        autoSyncBtn.disabled = false;
    }
}

if (autoSyncBtn) {
    autoSyncBtn.addEventListener('click', autoSyncSubtitlesToAudio);
}

function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

function toggleSettings() {
    const isHidden = settingsPanel.classList.toggle('hidden');

    if (isHidden) {
        settingsToggle.innerHTML = '<i data-lucide="settings-2" class="h-6 w-6 transition-transform duration-300"></i>';
    } else {
        settingsToggle.innerHTML = '<i data-lucide="settings-2" class="h-6 w-6 transition-transform duration-300 rotate-180"></i>';
    }
    lucide.createIcons();
    settingsToggle.setAttribute('aria-expanded', !isHidden);
}

settingsToggle.addEventListener('click', toggleSettings);

// Picture-in-Picture
if (document.pictureInPictureEnabled && pipToggle) {
    pipToggle.classList.remove('hidden');
    pipToggle.addEventListener('click', async () => {
        try {
            if (currentPlayerMode === 'youtube') {
                showTemporaryAlert('Picture-in-Picture for YouTube is available via YouTube player right-click menu.', 'info');
                return;
            }
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
                return;
            }

            if (isAudioFile) {
                if (!pipVideo) {
                    pipVideo = document.createElement('video');
                    pipVideo.style.position = 'fixed';
                    pipVideo.style.top = '0';
                    pipVideo.style.left = '0';
                    pipVideo.style.width = '1px';
                    pipVideo.style.height = '1px';
                    pipVideo.style.opacity = '0';
                    pipVideo.style.pointerEvents = 'none';
                    pipVideo.style.zIndex = '-50';
                    pipVideo.muted = true;
                    pipVideo.playsInline = true;
                    document.body.appendChild(pipVideo);

                    pipVideo.addEventListener('play', () => {
                        if (videoPlayer.paused) videoPlayer.play();
                    });
                    pipVideo.addEventListener('pause', () => {
                        if (!videoPlayer.paused && document.pictureInPictureElement === pipVideo) {
                            videoPlayer.pause();
                        }
                    });

                    videoPlayer.addEventListener('play', () => {
                        if (document.pictureInPictureElement === pipVideo && pipVideo.paused) pipVideo.play();
                    });
                    videoPlayer.addEventListener('pause', () => {
                        if (document.pictureInPictureElement === pipVideo && !pipVideo.paused) pipVideo.pause();
                    });

                    pipVideo.addEventListener('leavepictureinpicture', () => {
                        pipVideo.pause();
                        if (pipVideo.srcObject) {
                            pipVideo.srcObject.getTracks().forEach(track => track.stop());
                            pipVideo.srcObject = null;
                        }
                    });
                }

                const stream = canvas.captureStream(30);
                pipVideo.srcObject = stream;
                await pipVideo.play();
                await pipVideo.requestPictureInPicture();

                if (videoPlayer.paused) pipVideo.pause();
            } else {
                await videoPlayer.requestPictureInPicture();
            }
        } catch (err) {
            console.error('PiP Error:', err);
            showTemporaryAlert('PiP failed: ' + err.message, 'error');
        }
    });
}

// --- Seamless Fullscreen & Screen Share Optimization ---
const playerContainer = document.getElementById('playerContainer') || videoPlayer.parentElement;
let idleCursorTimer = null;

function isFullscreenActive() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || (playerContainer && playerContainer.classList.contains('seamless-fullscreen')));
}

function enterSeamlessFullscreen() {
    const target = playerContainer || videoPlayer.parentElement;
    const req = target.requestFullscreen || target.webkitRequestFullscreen || target.mozRequestFullScreen || target.msRequestFullscreen;
    if (req) {
        req.call(target, { navigationUI: 'hide' }).catch(() => {
            target.classList.add('seamless-fullscreen');
            updateFullscreenUI(true);
        });
    } else {
        target.classList.add('seamless-fullscreen');
        updateFullscreenUI(true);
    }
}

function exitSeamlessFullscreen() {
    const target = playerContainer || videoPlayer.parentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
        if (exit) exit.call(document).catch(() => {});
    }
    if (target) {
        target.classList.remove('seamless-fullscreen');
        target.classList.remove('hide-cursor');
    }
    updateFullscreenUI(false);
}

function toggleSeamlessFullscreen() {
    if (isFullscreenActive()) {
        exitSeamlessFullscreen();
    } else {
        enterSeamlessFullscreen();
    }
}

function updateFullscreenUI(active) {
    if (active) {
        fullscreenToggle.innerHTML = '<i data-lucide="minimize" class="h-5 w-5 sm:h-6 sm:w-6"></i>';
        fullscreenToggle.title = "Exit Fullscreen (Esc / F)";
    } else {
        fullscreenToggle.innerHTML = '<i data-lucide="maximize" class="h-5 w-5 sm:h-6 sm:w-6"></i>';
        fullscreenToggle.title = "Fullscreen (F / Double-Click)";
    }
    lucide.createIcons({ root: fullscreenToggle });
}

function resetIdleCursorTimer() {
    const target = playerContainer || videoPlayer.parentElement;
    if (!target) return;
    if (!isFullscreenActive()) {
        target.classList.remove('hide-cursor');
        return;
    }
    target.classList.remove('hide-cursor');
    clearTimeout(idleCursorTimer);
    idleCursorTimer = setTimeout(() => {
        const isPlaying = currentPlayerMode === 'youtube'
            ? (ytPlayer && typeof ytPlayer.getPlayerState === 'function' && ytPlayer.getPlayerState() === (window.YT ? YT.PlayerState.PLAYING : 1))
            : !videoPlayer.paused;
        if (isFullscreenActive() && isPlaying) {
            target.classList.add('hide-cursor');
        }
    }, 2500);
}

fullscreenToggle.addEventListener('click', toggleSeamlessFullscreen);

// Double click player to toggle seamless fullscreen
if (playerContainer) {
    playerContainer.addEventListener('dblclick', (e) => {
        if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
        e.preventDefault();
        toggleSeamlessFullscreen();
    });
}

if (playerContainer) {
    playerContainer.addEventListener('mousemove', resetIdleCursorTimer);
    playerContainer.addEventListener('pointerdown', resetIdleCursorTimer);
}

['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
    document.addEventListener(evt, () => {
        const target = playerContainer || videoPlayer.parentElement;
        const active = isFullscreenActive();
        if (!active && target) {
            target.classList.remove('seamless-fullscreen');
            target.classList.remove('hide-cursor');
        }
        updateFullscreenUI(active);
    });
});

// Screenshot Logic
screenshotBtn.addEventListener('click', () => {
    if (currentPlayerMode === 'youtube') {
        showTemporaryAlert('Screenshots are restricted on embedded YouTube streams by browser security.', 'info');
        return;
    }
    if (videoPlayer.style.display === 'none' || !videoPlayer.src) {
        showTemporaryAlert('Load a video first.', 'error');
        return;
    }

    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = videoPlayer.videoWidth;
    captureCanvas.height = videoPlayer.videoHeight;
    const ctx = captureCanvas.getContext('2d');
    
    const b = videoBrightnessInput.value;
    const c = videoContrastInput.value;
    const s = videoSaturationInput.value;
    ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;

    ctx.drawImage(videoPlayer, 0, 0, captureCanvas.width, captureCanvas.height);

    try {
        const link = document.createElement('a');
        link.download = `screenshot_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '_')}.png`;
        link.href = captureCanvas.toDataURL('image/png');
        link.click();
        showTemporaryAlert('Screenshot saved.', 'success');
    } catch (e) {
        console.error('Screenshot error:', e);
        showTemporaryAlert('Failed to save screenshot (CORS restriction).', 'error');
    }
});

// Toast / Alert Manager
function showTemporaryAlert(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium flex items-center gap-2 pointer-events-auto fade-in transition-all border ${
        type === 'success' ? 'bg-emerald-600 text-white border-emerald-500' :
        type === 'error' ? 'bg-destructive text-destructive-foreground border-destructive/80' :
        'bg-card text-card-foreground border-border'
    }`;

    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-triangle';

    toast.innerHTML = `<i data-lucide="${iconName}" class="h-4 w-4 shrink-0"></i><span>${message}</span>`;
    toastContainer.appendChild(toast);
    lucide.createIcons({ root: toast });

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
    }, 2800);
}

// Subtitle Parsers (SRT / VTT / SSA / ASS)
function srtToVtt(srtText) {
    const vttBody = srtText.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
    return 'WEBVTT\n\n' + vttBody;
}

function assToVtt(assText) {
    let vtt = "WEBVTT\n\n";
    const lines = assText.split(/\r?\n/);
    let inEvents = false;
    let formatFields = [];
    let cueIndex = 1;

    for (let line of lines) {
        line = line.trim();
        if (line.startsWith('[')) {
            inEvents = line.toLowerCase() === '[events]';
            continue;
        }
        if (!inEvents) continue;

        if (line.toLowerCase().startsWith('format:')) {
            formatFields = line.substring(7).split(',').map(s => s.trim().toLowerCase());
            continue;
        }

        if (line.toLowerCase().startsWith('dialogue:')) {
            const dialogueContent = line.substring(9).trim();
            const parts = dialogueContent.split(',');
            if (parts.length >= formatFields.length) {
                const startIdx = formatFields.indexOf('start');
                const endIdx = formatFields.indexOf('end');
                const textIdx = formatFields.indexOf('text');

                if (startIdx !== -1 && endIdx !== -1 && textIdx !== -1) {
                    let start = parts[startIdx].trim();
                    let end = parts[endIdx].trim();
                    let text = parts.slice(textIdx).join(',').trim();

                    const fixAssTime = (t) => {
                        const m = t.match(/^(\d+):(\d{2}):(\d{2})\.(\d{2})$/);
                        if (m) {
                            const hh = m[1].padStart(2, '0');
                            return `${hh}:${m[2]}:${m[3]}.${m[4]}0`;
                        }
                        return t;
                    };

                    start = fixAssTime(start);
                    end = fixAssTime(end);

                    text = text.replace(/\{[^}]+\}/g, '');
                    text = text.replace(/\\N/gi, '\n');
                    text = text.replace(/\\n/gi, ' ');

                    vtt += `${cueIndex}\n${start} --> ${end}\n${text}\n\n`;
                    cueIndex++;
                }
            }
        }
    }
    return vtt;
}

function parseTimeToSeconds(timeStr) {
    if (!timeStr) return 0;
    const match = timeStr.trim().match(/^(?:(\d{1,2}):)?(\d{2}):(\d{2})[,\.](\d{2,3})$/);
    if (!match) return 0;
    const hours = parseInt(match[1] || '0', 10);
    const minutes = parseInt(match[2], 10);
    const seconds = parseInt(match[3], 10);
    const millis = parseInt(match[4].padEnd(3, '0').slice(0, 3), 10);
    return hours * 3600 + minutes * 60 + seconds + millis / 1000;
}

function parseVttToCues(vttText) {
    const cues = [];
    const clean = vttText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const blocks = clean.split(/\n\s*\n/);
    const timeLineRegex = /((?:\d{1,2}:)?\d{2}:\d{2}[,\.]\d{2,3})\s*-->\s*((?:\d{1,2}:)?\d{2}:\d{2}[,\.]\d{2,3})/;

    for (const block of blocks) {
        const lines = block.trim().split('\n');
        let timeLineIdx = -1;
        let timeMatch = null;
        for (let i = 0; i < lines.length; i++) {
            const m = lines[i].match(timeLineRegex);
            if (m) {
                timeMatch = m;
                timeLineIdx = i;
                break;
            }
        }
        if (timeMatch && timeLineIdx !== -1) {
            const start = parseTimeToSeconds(timeMatch[1]);
            const end = parseTimeToSeconds(timeMatch[2]);
            const text = lines.slice(timeLineIdx + 1).join('\n').trim();
            if (text && end > start) {
                cues.push({ start, end, text });
            }
        }
    }
    return cues;
}

function processSubtitleText(textContent, fileName = 'subtitles.vtt') {
    const lowerName = fileName.toLowerCase();
    let fileType = 'WebVTT';
    if (lowerName.endsWith('.srt')) fileType = 'SubRip';
    else if (lowerName.endsWith('.ass') || lowerName.endsWith('.ssa')) fileType = 'ASS';
    else if (lowerName.endsWith('.vtt')) fileType = 'WebVTT';

    try {
        let vttContent = textContent;
        if (fileType === 'SubRip') {
            vttContent = srtToVtt(textContent);
        } else if (fileType === 'ASS') {
            vttContent = assToVtt(textContent);
        } else if (!vttContent.startsWith('WEBVTT')) {
            vttContent = 'WEBVTT\n\n' + vttContent;
        }

        originalCues = parseVttToCues(vttContent);

        const subtitleBlob = new Blob([vttContent], { type: 'text/vtt' });
        const subtitleUrl = URL.createObjectURL(subtitleBlob);

        clearTracks(false);
        const track = document.createElement('track');
        track.kind = 'subtitles';
        track.label = `Local (${fileType})`;
        track.srclang = 'en';
        track.src = subtitleUrl;
        track.default = true;
        videoPlayer.appendChild(track);

        track.addEventListener('load', () => {
            activeTrack = track.track;
            applySubtitleOffset();
        }, { once: true });

        applySubtitleStyles();
        applySubtitleOffset();
        showSubtitleDemoTemporary(1500);

        if (currentPlayerMode === 'youtube') {
            if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
                updateSubtitleDisplay(ytPlayer.getCurrentTime());
            }
            showTemporaryAlert(`Subtitle loaded (${fileType}) - synced with YouTube!`, 'success');
        } else {
            showTemporaryAlert(`Subtitle loaded (${fileType}).`, 'success');
        }
    } catch (error) {
        console.error('Error processing subtitle:', error);
        showTemporaryAlert('Error processing subtitle file.', 'error');
    }
}

function processSubtitleFile(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        processSubtitleText(e.target.result, file.name);
        subtitleFileInput.value = null;
    };
    reader.readAsText(file);
}

async function fetchSubtitleFromUrl(url) {
    try {
        showTemporaryAlert('Loading subtitle from URL...', 'info');
        const resp = await fetch(url);
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const text = await resp.text();
        const fileName = url.split('?')[0].split('/').pop() || 'subtitles.vtt';
        processSubtitleText(text, fileName);
    } catch (err) {
        console.warn('Subtitle fetch error:', err);
        showTemporaryAlert('Could not fetch subtitle URL (CORS or network error).', 'error');
    }
}

function clearTracks(clearAll = false) {
    if (clearAll) {
        originalCues = [];
        activeTrack = null;
        if (subtitleOverlayText) subtitleOverlayText.innerHTML = '';
    }
    while (videoPlayer.firstChild) {
        if (videoPlayer.firstChild.tagName === 'TRACK') {
            videoPlayer.removeChild(videoPlayer.firstChild);
        } else {
            break;
        }
    }
}

function extractYouTubeId(url) {
    if (!url) return null;
    url = url.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(url)) return url;
    const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const match = url.match(regExp);
    return (match && match[1]) ? match[1] : null;
}

function extractYouTubeStartTime(url) {
    if (!url) return 0;
    const match = url.match(/[?&](?:t|start)=([0-9hms]+)/i);
    if (!match) return 0;
    const val = match[1];
    if (/^\d+$/.test(val)) return parseInt(val, 10);
    let total = 0;
    const hours = val.match(/(\d+)h/i);
    const mins = val.match(/(\d+)m/i);
    const secs = val.match(/(\d+)s/i);
    if (hours) total += parseInt(hours[1], 10) * 3600;
    if (mins) total += parseInt(mins[1], 10) * 60;
    if (secs) total += parseInt(secs[1], 10);
    return total;
}

function initOrLoadYouTubePlayer(videoId, startSeconds = 0) {
    if (currentMediaId) {
        const savedTime = localStorage.getItem('resume_' + currentMediaId);
        if (startSeconds === 0 && savedTime && parseFloat(savedTime) > 5) {
            startSeconds = Math.floor(parseFloat(savedTime));
            showTemporaryAlert('Resuming YouTube at ' + formatTime(startSeconds), 'info');
        }
    }

    if (!isYouTubeApiReady || typeof YT === 'undefined' || !YT.Player) {
        pendingYouTubeVideoId = videoId;
        pendingYouTubeStartSec = startSeconds;
        setTimeout(() => {
            if (!ytPlayer && pendingYouTubeVideoId === videoId) {
                fallbackYouTubeIframe(videoId, startSeconds);
            }
        }, 3000);
        return;
    }

    if (ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
        ytPlayer.loadVideoById({
            videoId: videoId,
            startSeconds: startSeconds || 0
        });
        applyVideoFilters();
        return;
    }

    try {
        ytPlayer = new YT.Player('youtubePlayer', {
            videoId: videoId,
            playerVars: {
                autoplay: 1,
                controls: 1,
                modestbranding: 1,
                rel: 0,
                playsinline: 1,
                start: startSeconds || 0,
                cc_load_policy: 0,
                iv_load_policy: 3,
                origin: window.location.origin
            },
            events: {
                onReady: (event) => {
                    showTemporaryAlert('YouTube stream loaded with subtitle sync.', 'success');
                    event.target.playVideo();
                    if (playbackMode === 'loop-one' && typeof event.target.setLoop === 'function') {
                        event.target.setLoop(true);
                    }
                    applyVideoFilters();
                },
                onStateChange: (event) => {
                    if (event.data === YT.PlayerState.PLAYING) {
                        startYouTubeSubtitleSync();
                        showFeedback('fa-play');
                    } else if (event.data === YT.PlayerState.PAUSED) {
                        stopYouTubeSubtitleSync();
                        if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
                            updateSubtitleDisplay(ytPlayer.getCurrentTime());
                        }
                        showFeedback('fa-pause');
                    } else if (event.data === YT.PlayerState.ENDED) {
                        stopYouTubeSubtitleSync();
                        if (subtitleOverlayText) subtitleOverlayText.innerHTML = '';
                        handleMediaEnded();
                    }
                },
                onError: (event) => {
                    console.warn('YouTube Player API Error:', event.data);
                    fallbackYouTubeIframe(videoId, startSeconds);
                }
            }
        });
    } catch (err) {
        console.error('Failed to init YT.Player:', err);
        fallbackYouTubeIframe(videoId, startSeconds);
    }
}

function fallbackYouTubeIframe(videoId, startSeconds = 0) {
    if (!youtubePlayerContainer) return;
    youtubePlayerContainer.innerHTML = `<iframe id="youtubeFallbackIframe" class="w-full h-full" src="https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&start=${startSeconds}&enablejsapi=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
    showTemporaryAlert('Loaded YouTube player in compatibility mode.', 'info');
    applyVideoFilters();
}

function startYouTubeSubtitleSync() {
    if (ytSubtitleTimer) return;
    let lastResumeSaveSec = 0;
    const tick = () => {
        if (currentPlayerMode !== 'youtube' || !ytPlayer || typeof ytPlayer.getCurrentTime !== 'function') {
            stopYouTubeSubtitleSync();
            return;
        }
        const curTime = ytPlayer.getCurrentTime() || 0;
        updateSubtitleDisplay(curTime);

        // Smart resume saving every 2s
        const curSec = Math.floor(curTime);
        if (currentMediaId && curSec !== lastResumeSaveSec && curSec % 2 === 0) {
            localStorage.setItem('resume_' + currentMediaId, curTime);
            lastResumeSaveSec = curSec;
        }

        ytSubtitleTimer = requestAnimationFrame(tick);
    };
    ytSubtitleTimer = requestAnimationFrame(tick);
}

function stopYouTubeSubtitleSync() {
    if (ytSubtitleTimer) {
        cancelAnimationFrame(ytSubtitleTimer);
        ytSubtitleTimer = null;
    }
}

function updateSubtitleDisplay(currentTime) {
    if (!subtitleOverlayText) return;
    if (!originalCues || originalCues.length === 0) {
        subtitleOverlayText.innerHTML = '';
        return;
    }
    const offset = parseFloat(subOffsetInput ? subOffsetInput.value : 0) || 0.0;
    const active = [];
    for (let i = 0; i < originalCues.length; i++) {
        const cue = originalCues[i];
        if (currentTime >= cue.start + offset && currentTime <= cue.end + offset) {
            active.push(cue.text);
        }
    }

    if (active.length > 0) {
        const escaped = active.map(t => {
            return t
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\n/g, '<br>');
        }).join('<br>');

        if (subtitleOverlayText.innerHTML !== escaped) {
            subtitleOverlayText.innerHTML = escaped;
        }
    } else {
        if (subtitleOverlayText.innerHTML !== '') {
            subtitleOverlayText.innerHTML = '';
        }
    }
}

function setPlayerMode(mode) {
    currentPlayerMode = mode;
    if (mode === 'video') {
        if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
        stopYouTubeSubtitleSync();
        if (subtitleOverlayText) subtitleOverlayText.innerHTML = '';
        if (youtubePlayerContainer) youtubePlayerContainer.classList.add('hidden');
        iframePlayer.style.display = 'none';
        iframePlayer.src = '';
        videoPlayer.style.display = 'block';
        dragDropOverlay.classList.remove('pointer-events-none');
        if (overlayControls) overlayControls.classList.remove('hidden');
    } else if (mode === 'youtube') {
        videoPlayer.pause();
        videoPlayer.style.display = 'none';
        iframePlayer.style.display = 'none';
        iframePlayer.src = '';
        if (youtubePlayerContainer) youtubePlayerContainer.classList.remove('hidden');
        dragDropOverlay.classList.remove('pointer-events-none');
        if (overlayControls) overlayControls.classList.remove('hidden');
        if (currentVideoBlobUrl) URL.revokeObjectURL(currentVideoBlobUrl);
        currentVideoBlobUrl = null;
    } else {
        if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
        stopYouTubeSubtitleSync();
        if (subtitleOverlayText) subtitleOverlayText.innerHTML = '';
        if (youtubePlayerContainer) youtubePlayerContainer.classList.add('hidden');
        videoPlayer.style.display = 'none';
        videoPlayer.src = '';
        videoPlayer.poster = 'https://placehold.co/800x450/09090b/e4e4e7?text=External+Embed+Loaded';
        clearTracks(true);
        iframePlayer.style.display = 'block';
        dragDropOverlay.classList.add('pointer-events-none');
        if (overlayControls) overlayControls.classList.add('hidden');
        if (currentVideoBlobUrl) URL.revokeObjectURL(currentVideoBlobUrl);
        currentVideoBlobUrl = null;
    }
    if (subtitleDemo && !subtitleDemo.classList.contains('hidden')) {
        subtitleDemo.classList.add('hidden');
    }
}

function convertYouTubeLink(url) {
    const videoId = extractYouTubeId(url);
    if (videoId) {
        return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    }
    return url;
}

function loadMediaSource(src, fileName = null) {
    src = src ? src.trim() : '';
    if (src && !src.startsWith('http') && !src.startsWith('blob:')) src = 'https://' + src;

    if (hls) {
        hls.destroy();
        hls = null;
    }

    const safelyRevokeBlob = (blobUrl) => {
        if (blobUrl && blobUrl.startsWith('blob:')) {
            const isInPlaylist = playlist.some(item => item.url === blobUrl);
            if (!isInPlaylist) {
                URL.revokeObjectURL(blobUrl);
            }
        }
    };

    if (!src) {
        safelyRevokeBlob(currentVideoBlobUrl);
        setPlayerMode('video');
        videoPlayer.src = '';
        videoPlayer.poster = 'https://placehold.co/800x450/09090b/e4e4e7?text=No+Media+Loaded';
        showTemporaryAlert('Media source cleared.', 'info');
        videoPlayer.load();
        currentMediaId = null;
        lastMediaFile = null;
        return;
    }

    // Check if input is a direct subtitle URL (.vtt / .srt / .ass)
    if (src.match(/\.(vtt|srt|ass|ssa|sub)($|\?)/i)) {
        fetchSubtitleFromUrl(src);
        return;
    }

    if (fileName) {
        currentMediaId = 'local_' + fileName;
    } else {
        currentMediaId = 'url_' + src;
    }

    const isBlobUrl = src.startsWith('blob:');
    const isTsFile = (fileName && fileName.toLowerCase().endsWith('.ts')) || src.toLowerCase().includes('.ts');
    const mediaExtensions = /\.(mp4|webm|ogg|mov|avi|m4v|flv|f4v|mkv|wmv|mp3|wav|flac|m4a)$/i;
    const urlWithoutQuery = src.split('?')[0];
    const isDirectMediaFile = mediaExtensions.test(urlWithoutQuery) || (isBlobUrl && !isTsFile);

    const youtubeId = extractYouTubeId(src);
    const isYouTube = Boolean(youtubeId);
    const isExternalLink = src.startsWith('http');

    const audioExtensions = /\.(mp3|wav|flac|m4a|aac|ogg)$/i;
    isAudioFile = (fileName && audioExtensions.test(fileName)) || audioExtensions.test(urlWithoutQuery);
    
    if (isAudioFile) {
        canvas.classList.remove('hidden');
        canvas.classList.add('opacity-100');
        canvas.classList.remove('opacity-90');
        videoPlayer.poster = ''; 
        randomizeVisualizer();
    } else {
        canvas.classList.add('hidden');
        isVisualizerRunning = false;
    }

    if (isYouTube) {
        safelyRevokeBlob(currentVideoBlobUrl);
        currentMediaId = 'youtube_' + youtubeId;
        setPlayerMode('youtube');
        const startTime = extractYouTubeStartTime(src);
        initOrLoadYouTubePlayer(youtubeId, startTime);
        saveToHistory(src);
        if (originalCues && originalCues.length > 0) {
            showTemporaryAlert(`YouTube movie loaded with ${originalCues.length} subtitles ready.`, 'success');
            applySubtitleOffset();
        } else {
            showTemporaryAlert('YouTube movie loaded. Load your subtitle file (.srt/.vtt) anytime!', 'info');
        }
    } else if (isTsFile && typeof Hls !== 'undefined' && Hls.isSupported()) {
        safelyRevokeBlob(currentVideoBlobUrl);
        setPlayerMode('video');
        hls = new Hls();
        hls.loadSource(src);
        hls.attachMedia(videoPlayer);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
            videoPlayer.play().catch(e => console.log('Autoplay prevented:', e));
        });
        showTemporaryAlert('HLS Stream loaded.', 'success');
        saveToHistory(src);
    } else if (isDirectMediaFile) {
        safelyRevokeBlob(currentVideoBlobUrl);
        currentVideoBlobUrl = isBlobUrl ? src : null;
        setPlayerMode('video');
        videoPlayer.src = src;
        videoPlayer.load();
        videoPlayer.play().catch(e => console.log('Autoplay prevented:', e));
        showTemporaryAlert('Media loaded successfully.', 'success');
        if (!isBlobUrl) saveToHistory(src);
    } else if (isExternalLink) {
        safelyRevokeBlob(currentVideoBlobUrl);
        setPlayerMode('iframe');
        iframePlayer.src = src;
        showTemporaryAlert('External embed loaded.', 'info');
        saveToHistory(src);
    } else {
        showTemporaryAlert('Unrecognized media URL format.', 'error');
    }
}

// URL History Handling
function saveToHistory(url) {
    if (!url || url.startsWith('blob:')) return;
    try {
        let history = JSON.parse(localStorage.getItem(URL_HISTORY_KEY) || '[]');
        history = history.filter(item => item !== url);
        history.unshift(url);
        if (history.length > 10) history = history.slice(0, 10);
        localStorage.setItem(URL_HISTORY_KEY, JSON.stringify(history));
        updateHistoryDatalist();
    } catch (e) {
        console.warn('Failed to save history:', e);
    }
}

function updateHistoryDatalist() {
    const datalist = document.getElementById('urlHistory');
    if (!datalist) return;
    try {
        const history = JSON.parse(localStorage.getItem(URL_HISTORY_KEY) || '[]');
        datalist.innerHTML = '';
        history.forEach(url => {
            const option = document.createElement('option');
            option.value = url;
            datalist.appendChild(option);
        });
    } catch (e) {
        console.warn('Failed to load history:', e);
    }
}

updateHistoryDatalist();

// Event Listeners for Loaders
loadUrlBtn.addEventListener('click', () => {
    loadMediaSource(videoUrlInput.value.trim());
    videoFileInput.value = '';
});

videoUrlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        loadUrlBtn.click();
    }
});

videoFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) {
        lastMediaFile = file;
        loadMediaSource(URL.createObjectURL(file), file.name);
        videoUrlInput.value = '';
    }
});

subtitleFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) processSubtitleFile(file);
});

videoPlayer.addEventListener('error', () => {
    if (videoPlayer.getAttribute('crossorigin') === 'anonymous') {
        videoPlayer.removeAttribute('crossorigin');
        videoPlayer.load();
        return; 
    }
    videoPlayer.poster = 'https://placehold.co/800x450/cc3333/ffffff?text=Media+Loading+Failed';
    showTemporaryAlert('Media failed to load.', 'error');
});

videoPlayer.addEventListener('loadedmetadata', () => {
    isVisualizerRunning = false;
    
    if (currentMediaId) {
        const savedTime = localStorage.getItem('resume_' + currentMediaId);
        if (savedTime && parseFloat(savedTime) > 5) {
            videoPlayer.currentTime = parseFloat(savedTime);
            showTemporaryAlert('Resumed at ' + formatTime(savedTime), 'info');
        }
    }
});

let lastSavedTime = 0;
videoPlayer.addEventListener('timeupdate', () => {
    if (currentMediaId && !videoPlayer.paused) {
        const currentTimeInt = Math.floor(videoPlayer.currentTime);
        if (currentTimeInt !== lastSavedTime && currentTimeInt % 2 === 0) {
            localStorage.setItem('resume_' + currentMediaId, videoPlayer.currentTime);
            lastSavedTime = currentTimeInt;
        }
    }
});

// Drag & Drop Helpers
function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleFileDrop(files) {
    const fileList = Array.from(files);
    if (fileList.length === 0) return;

    const mediaFiles = fileList.filter(file => {
        const name = file.name.toLowerCase();
        return file.type.startsWith('video/') || file.type.startsWith('audio/') || 
               name.match(/\.(mp4|webm|mkv|avi|mov|ts|wmv|mp3|wav|flac|m4a)$/i);
    });

    const subtitleFiles = fileList.filter(file => {
        const name = file.name.toLowerCase();
        return name.endsWith('.vtt') || name.endsWith('.srt') || name.endsWith('.ass') || name.endsWith('.ssa');
    });

    if (mediaFiles.length > 0) {
        lastMediaFile = mediaFiles[0];
        if (mediaFiles.length > 1 || playlist.length > 0) {
            mediaFiles.forEach(file => {
                playlist.push({
                    file: file,
                    url: URL.createObjectURL(file),
                    name: file.name
                });
            });
            renderPlaylist();
            
            if (currentPlaylistIndex === -1) {
                playPlaylistItem(playlist.length - mediaFiles.length);
            } else {
                showTemporaryAlert(`Added ${mediaFiles.length} files to queue.`, 'success');
            }
            
            playlistSidebar.classList.remove('hidden');
            playlistSidebar.classList.add('flex');
        } else {
            loadMediaSource(URL.createObjectURL(mediaFiles[0]), mediaFiles[0].name);
            videoUrlInput.value = '';
        }
    }

    if (subtitleFiles.length > 0) {
        processSubtitleFile(subtitleFiles[0]); 
    }
    
    if (mediaFiles.length === 0 && subtitleFiles.length === 0) {
        showTemporaryAlert('Unsupported file(s).', 'error');
    }
}

// Drag & Drop Main Card
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    mainCard.addEventListener(eventName, handleDragOver, false);
});

mainCard.addEventListener('dragenter', (e) => {
    if (e.dataTransfer && e.dataTransfer.types && (e.dataTransfer.types.includes('Files') || e.dataTransfer.types.includes('text/plain') || e.dataTransfer.types.includes('text/uri-list'))) {
        dragDropOverlay.style.display = 'flex';
    }
}, false);

mainCard.addEventListener('dragleave', (e) => {
    if (!mainCard.contains(e.relatedTarget)) {
        dragDropOverlay.style.display = 'none';
    }
}, false);

mainCard.addEventListener('drop', (e) => {
    dragDropOverlay.style.display = 'none';
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFileDrop(e.dataTransfer.files);
    } else {
        const droppedText = e.dataTransfer.getData('text/plain') || e.dataTransfer.getData('text/uri-list');
        if (droppedText && droppedText.trim()) {
            videoUrlInput.value = droppedText.trim();
            loadMediaSource(droppedText.trim());
        }
    }
}, false);

// Drag & Drop Sidebar
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    playlistSidebar.addEventListener(eventName, handleDragOver, false);
});

playlistSidebar.addEventListener('drop', (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    const mediaFiles = files.filter(file => {
        const name = file.name.toLowerCase();
        return file.type.startsWith('video/') || file.type.startsWith('audio/') || 
               name.match(/\.(mp4|webm|mkv|avi|mov|ts|wmv|mp3|wav|flac|m4a)$/i);
    });

    if (mediaFiles.length > 0) {
        mediaFiles.forEach(file => {
            playlist.push({
                file: file,
                url: URL.createObjectURL(file),
                name: file.name
            });
        });
        renderPlaylist();
        showTemporaryAlert(`Added ${mediaFiles.length} files to queue.`, 'success');
        
        if (currentPlaylistIndex === -1) {
            playPlaylistItem(0);
        }
    }
}, false);

playlistToggleBtn.addEventListener('click', () => {
    const isHidden = playlistSidebar.classList.contains('hidden');
    if (isHidden) {
        playlistSidebar.classList.remove('hidden');
        playlistSidebar.classList.add('flex');
    } else {
        playlistSidebar.classList.add('hidden');
        playlistSidebar.classList.remove('flex');
    }
});

function renderPlaylist() {
    playlistContainer.innerHTML = '';
    playlistCount.textContent = playlist.length;

    if (playlist.length === 0) {
        playlistContainer.innerHTML = `
            <div class="text-center p-8 text-muted-foreground text-sm">
                <i data-lucide="ghost" class="h-8 w-8 mx-auto mb-2 opacity-50"></i>
                <p>Drop multiple files to create a queue</p>
            </div>`;
        return;
    }

    playlist.forEach((item, index) => {
        const el = document.createElement('div');
        el.className = `flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors text-sm group ${index === currentPlaylistIndex ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-secondary'}`;
        
        const iconDiv = document.createElement('div');
        iconDiv.className = 'shrink-0';
        iconDiv.innerHTML = index === currentPlaylistIndex 
            ? '<i data-lucide="play" class="h-4 w-4 fill-current"></i>' 
            : `<span class="text-muted-foreground text-xs w-4 inline-block text-center">${index + 1}</span>`;
        
        const nameDiv = document.createElement('div');
        nameDiv.className = 'min-w-0 flex-1';
        const nameP = document.createElement('p');
        nameP.className = 'truncate';
        nameP.textContent = item.name;
        nameDiv.appendChild(nameP);
        
        const delBtn = document.createElement('button');
        delBtn.className = 'opacity-0 group-hover:opacity-100 hover:text-destructive p-1';
        delBtn.innerHTML = '<i data-lucide="x" class="h-3 w-3"></i>';
        delBtn.onclick = (e) => window.removeFromPlaylist(e, index);
        
        el.appendChild(iconDiv);
        el.appendChild(nameDiv);
        el.appendChild(delBtn);

        el.onclick = (e) => {
            if(!e.target.closest('button')) playPlaylistItem(index);
        };
        playlistContainer.appendChild(el);
    });
    lucide.createIcons({ root: playlistContainer });
}

function playPlaylistItem(index) {
    if (index < 0 || index >= playlist.length) return;
    currentPlaylistIndex = index;
    const item = playlist[index];
    lastMediaFile = item.file || null;
    loadMediaSource(item.url, item.name);
    videoPlayer.play().catch(e => console.log('Autoplay blocked', e));
    renderPlaylist();
}

window.removeFromPlaylist = (e, index) => {
    e.stopPropagation();
    URL.revokeObjectURL(playlist[index].url);
    playlist.splice(index, 1);
    
    if (index === currentPlaylistIndex) {
        currentPlaylistIndex = -1;
    } else if (index < currentPlaylistIndex) {
        currentPlaylistIndex--;
    }
    renderPlaylist();
};

function handleMediaEnded() {
    if (playbackMode === 'loop-one') {
        if (currentPlayerMode === 'youtube' && ytPlayer && typeof ytPlayer.seekTo === 'function') {
            ytPlayer.seekTo(0);
            ytPlayer.playVideo();
        } else {
            videoPlayer.play();
        }
        return;
    }
    if (playlist.length === 0) return;

    if (playbackMode === 'loop-all') {
        const nextIndex = (currentPlaylistIndex + 1) % playlist.length;
        playPlaylistItem(nextIndex);
    } else if (playbackMode === 'shuffle') {
        const randomIndex = Math.floor(Math.random() * playlist.length);
        playPlaylistItem(randomIndex);
    } else {
        if (currentPlaylistIndex < playlist.length - 1) {
            playPlaylistItem(currentPlaylistIndex + 1);
        }
    }
}

videoPlayer.addEventListener('ended', handleMediaEnded);

// Keyboard Shortcuts & Feedback
function showFeedback(iconName) {
    try {
        if (feedbackTimeout) clearTimeout(feedbackTimeout);

        const iconMap = {
            'fa-play': 'play',
            'fa-pause': 'pause',
            'fa-backward': 'rewind',
            'fa-forward': 'fast-forward',
            'fa-volume-up': 'volume-2',
            'fa-volume-down': 'volume-1',
            'fa-volume-mute': 'volume-x'
        };

        const lucideName = iconMap[iconName] || 'activity';
        const camelName = lucideName.split('-').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join('');
        let lucideKey = camelName;
        if (lucideName === 'volume-2') lucideKey = 'Volume2';
        if (lucideName === 'volume-1') lucideKey = 'Volume1';
        if (lucideName === 'volume-x') lucideKey = 'VolumeX';
        if (lucideName === 'fast-forward') lucideKey = 'FastForward';

        if (!lucide.icons[lucideKey]) lucideKey = 'Play';

        if (lucide.icons[lucideKey] && typeof lucide.icons[lucideKey].toSvg === 'function') {
            indicatorIconWrapper.innerHTML = lucide.icons[lucideKey].toSvg({ class: "h-10 w-10 text-foreground" });
            feedbackIndicator.style.opacity = '1';

            feedbackTimeout = setTimeout(() => {
                feedbackIndicator.style.opacity = '0';
            }, 800);
        }
    } catch (err) {
        console.warn('Feedback Error:', err);
    }
}

function handleKeydown(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.isContentEditable) return;
    
    const isVideoMode = currentPlayerMode === 'video' && videoPlayer.style.display !== 'none';
    const isYouTubeMode = currentPlayerMode === 'youtube' && ytPlayer;
    if (!isVideoMode && !isYouTubeMode) return;

    let handled = true;

    switch (e.key) {
        case ' ':
            if (e.repeat) return;
            if (isYouTubeMode) {
                const state = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
                if (state === (window.YT ? YT.PlayerState.PLAYING : 1)) {
                    ytPlayer.pauseVideo();
                    showFeedback('fa-pause');
                } else {
                    ytPlayer.playVideo();
                    showFeedback('fa-play');
                }
            } else {
                videoPlayer.paused ? videoPlayer.play() : videoPlayer.pause();
            }
            break;
        case 'ArrowLeft':
            if (isYouTubeMode) {
                const cur = (typeof ytPlayer.getCurrentTime === 'function' ? ytPlayer.getCurrentTime() : 0) || 0;
                ytPlayer.seekTo(Math.max(0, cur - 5), true);
                updateSubtitleDisplay(Math.max(0, cur - 5));
            } else {
                videoPlayer.currentTime = Math.max(0, videoPlayer.currentTime - 5);
            }
            showFeedback('fa-backward');
            break;
        case 'ArrowRight':
            if (isYouTubeMode) {
                const cur = (typeof ytPlayer.getCurrentTime === 'function' ? ytPlayer.getCurrentTime() : 0) || 0;
                const dur = (typeof ytPlayer.getDuration === 'function' ? ytPlayer.getDuration() : cur + 3600) || (cur + 3600);
                ytPlayer.seekTo(Math.min(dur, cur + 5), true);
                updateSubtitleDisplay(Math.min(dur, cur + 5));
            } else {
                videoPlayer.currentTime = Math.min(videoPlayer.duration, videoPlayer.currentTime + 5);
            }
            showFeedback('fa-forward');
            break;
        case 'ArrowUp':
            if (isYouTubeMode) {
                const vol = typeof ytPlayer.getVolume === 'function' ? ytPlayer.getVolume() : 100;
                const newVol = Math.min(100, vol + 10);
                ytPlayer.setVolume(newVol);
            } else {
                videoPlayer.volume = Math.min(1, videoPlayer.volume + 0.1);
            }
            showFeedback('fa-volume-up');
            break;
        case 'ArrowDown':
            if (isYouTubeMode) {
                const vol = typeof ytPlayer.getVolume === 'function' ? ytPlayer.getVolume() : 100;
                const newVol = Math.max(0, vol - 10);
                ytPlayer.setVolume(newVol);
            } else {
                videoPlayer.volume = Math.max(0, videoPlayer.volume - 0.1);
            }
            showFeedback('fa-volume-down');
            break;
        case 'm': case 'M':
            if (e.repeat) return;
            if (isYouTubeMode) {
                if (typeof ytPlayer.isMuted === 'function' && ytPlayer.isMuted()) {
                    ytPlayer.unMute();
                    showFeedback('fa-volume-up');
                } else if (typeof ytPlayer.mute === 'function') {
                    ytPlayer.mute();
                    showFeedback('fa-volume-mute');
                }
            } else {
                videoPlayer.muted = !videoPlayer.muted;
                showFeedback(videoPlayer.muted ? 'fa-volume-mute' : 'fa-volume-up');
            }
            break;
        case 'f': case 'F':
            if (e.repeat) return;
            toggleSeamlessFullscreen();
            break;
        case 'Escape':
            if (isFullscreenActive()) {
                exitSeamlessFullscreen();
            }
            break;
        case '[': {
            const current = parseFloat(subOffsetInput.value) || 0;
            const newOffset = Math.max(-60, Math.min(60, current - 0.1));
            subOffsetInput.value = newOffset.toFixed(1);
            applySubtitleStyles();
            showSubtitleDemoTemporary(1000);
            showTemporaryAlert(`Subtitle Offset: ${newOffset.toFixed(1)}s`, 'info');
            break;
        }
        case ']': {
            const current = parseFloat(subOffsetInput.value) || 0;
            const newOffset = Math.max(-60, Math.min(60, current + 0.1));
            subOffsetInput.value = newOffset.toFixed(1);
            applySubtitleStyles();
            showSubtitleDemoTemporary(1000);
            showTemporaryAlert(`Subtitle Offset: ${newOffset.toFixed(1)}s`, 'info');
            break;
        }
        default: 
            handled = false;
    }
    if (handled) e.preventDefault();
}

document.addEventListener('keydown', handleKeydown);
videoPlayer.addEventListener('play', () => {
    initAudioVisualizer();
    showFeedback('fa-play');
});
videoPlayer.addEventListener('pause', () => showFeedback('fa-pause'));

// Audio Visualizer Logic
let dataArray;
let bufferLength;

function randomizeVisualizer() {
    const styles = ['bars', 'mirror', 'wave'];
    visualizerStyle = styles[Math.floor(Math.random() * styles.length)];
    visualizerHue = Math.floor(Math.random() * 360);
    visualizerSaturation = Math.floor(Math.random() * 40) + 60;
    visualizerLightness = Math.floor(Math.random() * 30) + 40;
}

function drawVisualizer() {
    if (videoPlayer.paused || videoPlayer.ended) {
        isVisualizerRunning = false;
        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }
    requestAnimationFrame(drawVisualizer);
    isVisualizerRunning = true;

    if (analyser && dataArray) {
        if (visualizerStyle === 'wave') {
            analyser.getByteTimeDomainData(dataArray);
        } else {
            analyser.getByteFrequencyData(dataArray);
        }

        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
        const width = canvas.width;
        const height = canvas.height;

        if (visualizerStyle === 'bars') {
            const barWidth = (width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;
            for(let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * height;
                canvasCtx.fillStyle = `hsla(${visualizerHue}, ${visualizerSaturation}%, ${visualizerLightness}%, ${(barHeight/height) + 0.2})`;
                canvasCtx.fillRect(x, height - barHeight, barWidth, barHeight);
                x += barWidth + 1;
            }
        } else if (visualizerStyle === 'mirror') {
            const barWidth = (width / bufferLength) * 2;
            let barHeight;
            let x = width / 2;
            for(let i = 0; i < bufferLength; i++) {
                barHeight = (dataArray[i] / 255) * (height / 1.5);
                canvasCtx.fillStyle = `hsla(${visualizerHue}, ${visualizerSaturation}%, ${visualizerLightness}%, ${(barHeight/height) + 0.3})`;
                canvasCtx.fillRect(width/2 + (i * barWidth), (height - barHeight)/2, barWidth, barHeight);
                canvasCtx.fillRect(width/2 - (i * barWidth) - barWidth, (height - barHeight)/2, barWidth, barHeight);
            }
        } else if (visualizerStyle === 'wave') {
            canvasCtx.lineWidth = 2;
            canvasCtx.strokeStyle = `hsla(${visualizerHue}, ${visualizerSaturation}%, ${visualizerLightness}%, 0.8)`;
            canvasCtx.beginPath();
            const sliceWidth = width * 1.0 / bufferLength;
            let x = 0;
            for(let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0;
                const y = v * height / 2;
                if(i === 0) canvasCtx.moveTo(x, y);
                else canvasCtx.lineTo(x, y);
                x += sliceWidth;
            }
            canvasCtx.lineTo(canvas.width, canvas.height/2);
            canvasCtx.stroke();
        }
    }
}

function initAudioVisualizer() {
    if (!isAudioFile) return;

    if (!audioCtx) {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
            analyser = audioCtx.createAnalyser();
            audioSource = audioCtx.createMediaElementSource(videoPlayer);
            audioSource.connect(analyser);
            analyser.connect(audioCtx.destination);
            
            analyser.fftSize = 256;
            bufferLength = analyser.frequencyBinCount;
            dataArray = new Uint8Array(bufferLength);
            
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;
        } catch (e) {
            console.warn("Audio Context init failed:", e);
            return;
        }
    }

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    if (!isVisualizerRunning && !videoPlayer.paused) {
        drawVisualizer();
    }
}

window.addEventListener('resize', () => {
    if(canvas) {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
    }
});

// Video Filter Logic
function applyVideoFilters() {
    const b = videoBrightnessInput.value;
    const c = videoContrastInput.value;
    const s = videoSaturationInput.value;
    const filterStyle = `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;

    videoPlayer.style.filter = filterStyle;
    if (iframePlayer) iframePlayer.style.filter = filterStyle;
    if (youtubePlayerContainer) youtubePlayerContainer.style.filter = filterStyle;
    
    valBrightness.textContent = b + '%';
    valContrast.textContent = c + '%';
    valSaturation.textContent = s + '%';
}

[videoBrightnessInput, videoContrastInput, videoSaturationInput].forEach(input => {
    input.addEventListener('input', applyVideoFilters);
});

// Reset Settings Logic
resetSettingsBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to reset all settings?')) {
        localStorage.removeItem(SUB_SETTINGS_KEY);
        loadSubtitleSettings();
        
        videoBrightnessInput.value = 100;
        videoContrastInput.value = 100;
        videoSaturationInput.value = 100;
        applyVideoFilters();

        showTemporaryAlert('Settings reset to defaults.', 'success');
    }
});

// Help Modal Logic
function toggleHelpModal() {
    const isHidden = helpModal.classList.contains('hidden');
    if (isHidden) {
        helpModal.classList.remove('hidden');
        helpModal.classList.add('flex');
    } else {
        helpModal.classList.add('hidden');
        helpModal.classList.remove('flex');
    }
}

helpBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleHelpModal();
});

closeHelpBtn.addEventListener('click', toggleHelpModal);

helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) {
        toggleHelpModal();
    }
});

loadSubtitleSettings();
setPlayerMode('video');

setTimeout(() => {
    showTemporaryAlert('Ready to load content. Drag and drop a file!', 'info');
}, 500);

// Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(registration => {
            console.log('ServiceWorker registration successful with scope: ', registration.scope);
        }, err => {
            console.log('ServiceWorker registration failed: ', err);
        });
    });
}
