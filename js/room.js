/**
 * Room Logic
 * Combines Sync and Player
 */

const params = App.getParams();
if (!params.id) {
    alert("No room ID provided!");
    window.location.href = 'index.html';
}

// UI Elements
const ui = {
    roomTitle: document.getElementById('room-title'),
    roomCode: document.getElementById('room-code-display'),
    hostControls: document.getElementById('host-controls'),
    btnPlay: document.getElementById('btn-play'),
    btnPause: document.getElementById('btn-pause'),
    chatArea: document.getElementById('chat-messages'),
    chatForm: document.getElementById('chat-form'),
    chatInput: document.getElementById('chat-input'),
    songTitle: document.getElementById('current-song-title'),
    memberCount: document.getElementById('member-count'),
    membersList: document.getElementById('members-list'),
    leaveBtn: document.getElementById('leave-btn'),
    playerOverlay: document.getElementById('player-overlay')
};

// Set Room Info
ui.roomCode.innerText = `CODE: ${params.id}`;
ui.roomTitle.innerText = params.name ? decodeURIComponent(params.name) : 'Party Room';

// State
let isHost = params.role === 'host';
let currentVideoId = null;
let members = new Set();
const myName = localStorage.getItem('jamz_username') || 'Guest';
members.add(myName); // Add self initially

// Initialize Sync
const sync = new SyncManager(params.id, params.role, handleSyncMessage);

// Initialize Player
const player = new MusicPlayer('player', handlePlayerStateChange, () => {
    console.log("Player Ready");
    // If listener, we might need to ask for current state? 
    // In this simple version, we rely on the host doing something or a 'welcome' sync.
    if (!isHost) {
        ui.playerOverlay.style.display = 'flex';
        ui.playerOverlay.addEventListener('click', () => {
            // Unlock audio context for mobile policies
            ui.playerOverlay.style.display = 'none';
            player.play(); // Attempt play to unlock
            setTimeout(() => player.pause(), 100);
        });
    }
});

if (isHost) {
    ui.hostControls.style.display = 'flex';
    // Announce existence to setup state for joiners (in a real app, this would be persisted on server)
    // Here we just broadcast occasionally or rely on events.
}

// --- Event Handlers ---

// 1. Player State Change (Only Host triggers these Sync events)
function handlePlayerStateChange(state, time) {
    if (!isHost) return; // Listeners don't broadcast state

    if (state === 1) { // Playing
        sync.send('PLAY', { time: time, videoId: currentVideoId });
    } else if (state === 2) { // Paused
        sync.send('PAUSE', { time: time });
    }
}

// 2. Incoming Sync Messages
function handleSyncMessage(msg) {
    const { type, payload, senderParams } = msg;

    // Update Members (naive)
    if (senderParams.name && !members.has(senderParams.name)) {
        members.add(senderParams.name);
        updateMembersUI();
        addChatMessage('System', `${senderParams.name} joined the room.`);
    }

    switch (type) {
        case 'PLAY':
            if (!isHost) {
                // Determine if we need to load a new video
                if (payload.videoId && payload.videoId !== currentVideoId) {
                    currentVideoId = payload.videoId;
                    player.loadVideo(currentVideoId);
                    updateSongTitle(payload.videoId); // In real app, fetch title
                }
                // Sync Play
                const diff = Math.abs(player.getCurrentTime() - payload.time);
                if (diff > 1) {
                    player.seek(payload.time);
                }
                player.play();
            }
            break;

        case 'PAUSE':
            if (!isHost) {
                player.pause();
            }
            break;

        case 'CHAT':
            addChatMessage(senderParams.name, payload.text);
            break;

        case 'SONG_REQUEST':
            addChatMessage('System', `${senderParams.name} requested a song: ${payload.query}`);
            if (isHost) {
                // In a real app, Host would see a queue. Here, we'll just auto-play for demo fun
                // Or maybe just show it in chat.
                // Let's implement a simple "Host Command" via chat to play it.
                // For this demo, let's just say "Host, please play X"
            }
            break;

        case 'CHANGE_SONG':
            if (payload.videoId) {
                currentVideoId = payload.videoId;
                if (isHost) player.loadVideo(currentVideoId); // Host loads it locally
                updateSongTitle(currentVideoId);
                addChatMessage('System', `Now playing: ${payload.title || 'New Track'}`);
            }
            break;
    }
}

// 3. UI Interactions
ui.btnPlay.addEventListener('click', () => player.play());
ui.btnPause.addEventListener('click', () => player.pause());

ui.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = ui.chatInput.value.trim();
    if (!text) return;

    // Check for commands
    if (text.startsWith('/play ')) {
        const query = text.replace('/play ', '');
        // Mock search - in real app, call YouTube Data API
        // Here we'll just mock a specific result or require a video ID for simplicity
        // OR better: Just map a few keywords to known IDs for the demo vibe.

        // Check if input is a YouTube URL or ID
        const videoId = extractVideoId(query);

        if (videoId) {
            if (isHost) {
                currentVideoId = videoId;
                player.loadVideo(currentVideoId);
                sync.send('CHANGE_SONG', { videoId: currentVideoId, title: 'YouTube Video' });
                sync.send('PLAY', { time: 0, videoId: currentVideoId });
            } else {
                sync.send('CHAT', { text: `Requested Link: ${query}` });
            }
        } else {
            // Mock Search Fallback
            let mockId = null;
            if (query.toLowerCase().includes('lofi')) mockId = 'jfKfPfyJRdk';
            else if (query.toLowerCase().includes('trap')) mockId = '0tOXxuIy548';
            else if (query.toLowerCase().includes('rick')) mockId = 'dQw4w9WgXcQ'; // Explicit rickroll

            if (mockId) {
                if (isHost) {
                    currentVideoId = mockId;
                    player.loadVideo(currentVideoId);
                    sync.send('CHANGE_SONG', { videoId: mockId, title: query });
                    sync.send('PLAY', { time: 0, videoId: mockId });
                } else {
                    sync.send('CHAT', { text: `Requested: ${query}` });
                }
            } else {
                // Not found
                addChatMessage('System', `Could not find song "${query}". Please use a YouTube URL directly (e.g. /play https://youtube.com/watch?v=...)`);
            }
        }
    } else {
        sync.send('CHAT', { text });
        addChatMessage(myName, text); // Add own message locally
    }

    ui.chatInput.value = '';
});

ui.leaveBtn.addEventListener('click', () => {
    window.location.href = 'index.html';
});

// Helpers
function addChatMessage(name, text) {
    const div = document.createElement('div');
    div.classList.add('chat-message');
    if (name === 'System') div.classList.add('system');

    div.innerHTML = `<strong>${name}:</strong> ${text}`;
    ui.chatArea.appendChild(div);
    ui.chatArea.scrollTop = ui.chatArea.scrollHeight;
}

function updateMembersUI() {
    ui.memberCount.innerText = members.size;
    ui.membersList.innerHTML = '';
    members.forEach(m => {
        const d = document.createElement('div');
        d.style.padding = '8px';
        d.style.borderBottom = '1px solid rgba(255,255,255,0.1)';
        d.innerText = m;
        ui.membersList.appendChild(d);
    });
}

function updateSongTitle(id) {
    ui.songTitle.innerText = `YouTube Video ID: ${id}`;
}

// Initial Member Render
updateMembersUI();

// Helper to extract ID
function extractVideoId(input) {
    // Regex for standard YouTube URLs
    const patterns = [
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([^&]+)/,
        /(?:https?:\/\/)?(?:www\.)?youtu\.be\/([^?]+)/
    ];

    for (const pattern of patterns) {
        const match = input.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }

    // Also check if input is exactly an 11-char ID (basic check)
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
        return input;
    }

    return null;
}
