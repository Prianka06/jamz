/**
 * YouTube Player Wrapper
 */

class MusicPlayer {
    constructor(containerId, onStateChange, onReady) {
        this.containerId = containerId;
        this.player = null;
        this.onStateChange = onStateChange; // (event) => {}
        this.onReady = onReady;
        this.isReady = false;

        this.loadAPI();
    }

    loadAPI() {
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

            window.onYouTubeIframeAPIReady = () => {
                this.initPlayer();
            };
        } else {
            this.initPlayer();
        }
    }

    initPlayer() {
        this.player = new YT.Player(this.containerId, {
            height: '100%',
            width: '100%',
            playerVars: {
                'playsinline': 1,
                'controls': 0, // Hide default controls for custom sync
                'disablekb': 1,
                'rel': 0
            },
            events: {
                'onReady': () => {
                    this.isReady = true;
                    if (this.onReady) this.onReady();
                },
                'onStateChange': (event) => {
                    // event.data: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (cued)
                    if (this.onStateChange) this.onStateChange(event.data, this.getCurrentTime());
                }
            }
        });
    }

    loadVideo(videoId) {
        if (this.isReady) {
            this.player.loadVideoById(videoId);
        }
    }

    play() {
        if (this.isReady) this.player.playVideo();
    }

    pause() {
        if (this.isReady) this.player.pauseVideo();
    }

    seek(seconds) {
        if (this.isReady) this.player.seekTo(seconds, true);
    }

    getCurrentTime() {
        return this.isReady ? this.player.getCurrentTime() : 0;
    }
}
