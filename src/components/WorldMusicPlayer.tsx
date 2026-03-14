import { useEffect, useRef, useState, useCallback } from 'react';
import { useWorldStore } from '../store/useWorldStore';

export default function WorldMusicPlayer() {
  const currentWorldId = useWorldStore(s => s.currentWorldId);
  const worlds = useWorldStore(s => s.worlds);

  const world = worlds.find(w => w.id === currentWorldId);
  const musicUrl = world?.background_music_url || '';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const [volume, setVolume] = useState(0.4);
  const [collapsed, setCollapsed] = useState(true);
  const [visible, setVisible] = useState(false);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevUrl = useRef('');

  // 保持 ref 和 state 同步
  const setPlayingSync = (v: boolean) => {
    playingRef.current = v;
    setPlaying(v);
  };

  // 音量改變
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // 淡入淡出
  const fadeIn = useCallback((audio: HTMLAudioElement) => {
    audio.volume = 0;
    audio.play().then(() => {
      setPlayingSync(true);
      let v = 0;
      const step = () => {
        v = Math.min(v + 0.05, volume);
        audio.volume = v;
        if (v < volume) fadeTimer.current = setTimeout(step, 80);
      };
      step();
    }).catch(() => setPlayingSync(false));
  }, [volume]);

  const fadeOut = useCallback((audio: HTMLAudioElement, onDone?: () => void) => {
    let v = audio.volume;
    const step = () => {
      v = Math.max(v - 0.05, 0);
      audio.volume = v;
      if (v > 0) { fadeTimer.current = setTimeout(step, 80); }
      else { audio.pause(); audio.currentTime = 0; onDone?.(); }
    };
    step();
  }, []);

  // 音頻結束時強制重播（loop 的雙重保險）
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const handleEnded = () => {
      if (playingRef.current) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    };
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  // 監聽 URL 變化 → 切換音樂
  useEffect(() => {
    if (fadeTimer.current) clearTimeout(fadeTimer.current);

    if (!musicUrl) {
      if (audioRef.current && playingRef.current) {
        fadeOut(audioRef.current, () => setPlayingSync(false));
      } else if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      // 不立即隱藏，讓圖標保持到淡出完成後再消失
      setTimeout(() => setVisible(false), 600);
      prevUrl.current = '';
      return;
    }

    setVisible(true);

    if (musicUrl === prevUrl.current) return; // 同一首不重啟
    prevUrl.current = musicUrl;

    const audio = audioRef.current!;
    const startNew = () => {
      audio.src = musicUrl;
      audio.loop = true;
      fadeIn(audio);
    };

    if (playingRef.current) {
      fadeOut(audio, startNew);
    } else {
      startNew();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [musicUrl]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playingRef.current) {
      audio.pause();
      setPlayingSync(false);
    } else {
      audio.play().then(() => setPlayingSync(true)).catch(() => {});
    }
  };

  if (!visible) return <audio ref={audioRef} loop style={{ display: 'none' }} />;

  return (
    <>
      <audio ref={audioRef} loop style={{ display: 'none' }} />
      <div className={`music-player ${collapsed ? 'music-player--collapsed' : ''}`}>
        <button className="music-player__toggle" onClick={() => setCollapsed(c => !c)} title={collapsed ? '展開播放器' : '收起'}>
          {collapsed ? '🎵' : '—'}
        </button>

        {!collapsed && (
          <div className="music-player__body">
            <div className="music-player__info">
              <div className={`music-player__disc ${playing ? 'music-player__disc--spin' : ''}`}>🎵</div>
              <div className="music-player__text">
                <span className="music-player__world">{world?.world_name || '世界'}</span>
                <span className="music-player__label">背景音樂</span>
              </div>
            </div>
            <div className="music-player__controls">
              <button className="music-player__btn" onClick={togglePlay}>
                {playing ? '⏸' : '▶'}
              </button>
              <div className="music-player__volume">
                <span className="music-player__vol-icon">{volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}</span>
                <input
                  type="range"
                  className="music-player__slider"
                  min={0} max={1} step={0.05}
                  value={volume}
                  onChange={e => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    if (audioRef.current) audioRef.current.volume = v;
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
