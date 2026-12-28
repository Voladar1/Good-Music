import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createTrackCoverUrl,
  createTrackStreamUrl,
  createAdminTrackRequest,
  deleteAdminTracksRequest,
  meRequest,
  setTrackLikeRequest,
  touchTrackRecentRequest,
  tracksRequest
} from "../services/apiClient.js";
import { clearAccessToken, getAccessToken } from "../services/authStorage.js";

const USER_NAV_ITEMS = [
  { key: "home", icon: "🏠", label: "Home" },
  { key: "search", icon: "🔎", label: "Search" },
  { key: "liked", icon: "💜", label: "Liked Tracks" },
  { key: "recent", icon: "🕒", label: "Recently Played" }
];

const ADMIN_CHANGE_TAB = { key: "change", icon: "🛠️", label: "Change" };
const PLAYER_VOLUME_KEY = "goodmusic_player_volume";
const DEFAULT_THUMBNAIL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='10' fill='%232d1d52'/%3E%3Ccircle cx='32' cy='30' r='12' fill='%238b5cf6'/%3E%3Ccircle cx='32' cy='30' r='4' fill='%23f8fafc'/%3E%3Crect x='28' y='42' width='8' height='12' rx='2' fill='%23a78bfa'/%3E%3C/svg%3E";

function readAudioDuration(file) {
  return new Promise((resolve, reject) => {
    const audio = document.createElement("audio");
    const objectUrl = URL.createObjectURL(file);

    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const duration = Math.ceil(audio.duration);
      URL.revokeObjectURL(objectUrl);

      if (!Number.isFinite(duration) || duration <= 0) {
        reject(new Error("Unable to detect audio duration."));
        return;
      }

      resolve(duration);
    };

    audio.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to read audio metadata."));
    };

    audio.src = objectUrl;
  });
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) {
    return "0:00";
  }

  const totalSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(totalSeconds / 60);
  const remaining = totalSeconds % 60;
  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export function UserMusicPage({ onSessionExpired }) {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("home");
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [profile, setProfile] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlayerHidden, setIsPlayerHidden] = useState(false);
  const [playerVolume, setPlayerVolume] = useState(() => {
    const rawVolume = localStorage.getItem(PLAYER_VOLUME_KEY);

    if (rawVolume === null) {
      return 0.8;
    }

    const parsedVolume = Number(rawVolume);

    if (!Number.isFinite(parsedVolume)) {
      return 0.8;
    }

    if (parsedVolume < 0) {
      return 0;
    }

    if (parsedVolume > 1) {
      return 1;
    }

    return parsedVolume;
  });
  const [likedSectionSnapshotIds, setLikedSectionSnapshotIds] = useState([]);
  const [selectedTrackIds, setSelectedTrackIds] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [addForm, setAddForm] = useState({
    title: "",
    artist: "",
    album: "",
    audioFile: null,
    audioFileName: "",
    coverImageFile: null,
    coverImageName: "",
    durationSeconds: null
  });
  const audioRef = useRef(null);

  const isAdmin = Boolean(profile && profile.role === 0);
  const navItems = isAdmin ? [...USER_NAV_ITEMS, ADMIN_CHANGE_TAB] : USER_NAV_ITEMS;

  async function fetchSessionData(token) {
    return Promise.all([meRequest(token), tracksRequest(token)]);
  }

  async function validateSession() {
    const token = getAccessToken();

    if (!token) {
      onSessionExpired();
      return false;
    }

    try {
      await meRequest(token);
      return true;
    } catch (error) {
      if (error.status === 401) {
        onSessionExpired();
        return false;
      }

      return true;
    }
  }

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const token = getAccessToken();

      if (!token) {
        onSessionExpired();
        return;
      }

      try {
        const [profilePayload, tracksPayload] = await fetchSessionData(token);

        if (active) {
          setProfile(profilePayload.user);
          setTracks(tracksPayload.tracks);
          setErrorMessage("");
        }
      } catch (error) {
        if (error.status === 401) {
          onSessionExpired();
          return;
        }

        if (active) {
          setErrorMessage(error.message || "Failed to load profile.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [onSessionExpired]);

  useEffect(() => {
    validateSession();
  }, [activeSection]);

  useEffect(() => {
    async function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        await validateSession();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (activeSection === "library") {
      setActiveSection("home");
      return;
    }

    if (!isAdmin && activeSection === "change") {
      setActiveSection("home");
    }
  }, [activeSection, isAdmin]);

  useEffect(() => {
    if (activeSection !== "recent") {
      return;
    }

    let active = true;

    async function refreshRecentTracks() {
      const token = getAccessToken();

      if (!token) {
        onSessionExpired();
        return;
      }

      try {
        const tracksPayload = await tracksRequest(token);

        if (active) {
          const currentPlayingTrackId = currentTrack ? currentTrack.id : null;
          const refreshedTracks = currentPlayingTrackId
            ? tracksPayload.tracks.map((item) =>
                item.id === currentPlayingTrackId ? { ...item, isRecent: true } : item
              )
            : tracksPayload.tracks;

          setTracks(refreshedTracks);
          setErrorMessage("");
        }
      } catch (error) {
        if (error.status === 401) {
          onSessionExpired();
          return;
        }

        if (active) {
          setErrorMessage(error.message || "Failed to refresh tracks.");
        }
      }
    }

    refreshRecentTracks();

    return () => {
      active = false;
    };
  }, [activeSection, currentTrack, onSessionExpired]);

  useEffect(() => {
    if (activeSection === "liked") {
      setLikedSectionSnapshotIds(tracks.filter((track) => track.isLiked).map((track) => track.id));
      return;
    }

    setLikedSectionSnapshotIds([]);
  }, [activeSection]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timerId = setTimeout(() => setToastMessage(""), 2500);
    return () => clearTimeout(timerId);
  }, [toastMessage]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = playerVolume;
    }
  }, [playerVolume, currentTrack]);

  useEffect(() => {
    if (localStorage.getItem(PLAYER_VOLUME_KEY) === null) {
      localStorage.setItem(PLAYER_VOLUME_KEY, "0.8");
    }
  }, []);

  function handleLogout() {
    clearAccessToken();
    navigate("/", { replace: true });
  }

  function handleAudioVolumeChange() {
    if (!audioRef.current) {
      return;
    }

    const nextVolume = audioRef.current.volume;
    setPlayerVolume(nextVolume);
    localStorage.setItem(PLAYER_VOLUME_KEY, String(nextVolume));
  }

  async function markTrackAsRecentlyPlayed(trackId) {
    const token = getAccessToken();

    if (!token) {
      onSessionExpired();
      return;
    }

    try {
      await touchTrackRecentRequest(token, trackId);
      setTracks((current) => current.map((item) => (item.id === trackId ? { ...item, isRecent: true } : item)));
    } catch (error) {
      if (error.status === 401) {
        onSessionExpired();
      }
    }
  }

  async function handleSelectTrack(track) {
    const previousTrackId = currentTrack && currentTrack.id !== track.id ? currentTrack.id : null;

    setCurrentTrack(track);
    setIsPlayerHidden(false);
    setTracks((current) =>
      current.map((item) => (item.id === track.id ? { ...item, isRecent: true } : item))
    );

    const token = getAccessToken();

    if (!token) {
      onSessionExpired();
      return;
    }

    if (previousTrackId) {
      await markTrackAsRecentlyPlayed(previousTrackId);
    }
  }

  function handleHidePlayer() {
    setIsPlayerHidden(true);
  }

  function handleShowPlayer() {
    if (currentTrack) {
      setIsPlayerHidden(false);
    }
  }

  function handleClosePlayer() {
    if (currentTrack) {
      markTrackAsRecentlyPlayed(currentTrack.id);
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute("src");
      audioRef.current.load();
    }

    setCurrentTrack(null);
    setIsPlayerHidden(false);
  }

  function showToast(message) {
    setToastMessage(message);
  }

  function getSectionTitle() {
    const activeItem = navItems.find((item) => item.key === activeSection);
    return activeItem ? activeItem.label : "User Music Page";
  }

  function toggleTrackSelection(trackId) {
    setSelectedTrackIds((current) => {
      if (current.includes(trackId)) {
        return current.filter((id) => id !== trackId);
      }

      return [...current, trackId];
    });
  }

  function closeAddModal() {
    setShowAddModal(false);
    setAddForm({
      title: "",
      artist: "",
      album: "",
      audioFile: null,
      audioFileName: "",
      coverImageFile: null,
      coverImageName: "",
      durationSeconds: null
    });
  }

  async function handleDeleteSelected() {
    if (selectedTrackIds.length === 0) {
      showToast("No files selected");
      return;
    }

    const token = getAccessToken();

    if (!token) {
      onSessionExpired();
      return;
    }

    try {
      await deleteAdminTracksRequest(token, selectedTrackIds);
      const [profilePayload, tracksPayload] = await fetchSessionData(token);
      setProfile(profilePayload.user);
      setTracks(tracksPayload.tracks);
      setErrorMessage("");
      setSelectedTrackIds([]);
      showToast("Selected files deleted");
    } catch (error) {
      if (error.status === 401) {
        onSessionExpired();
        return;
      }

      if (error.status === 403) {
        showToast("Admin role is required");
        return;
      }

      showToast(error.message || "Delete failed");
    }
  }

  async function handleAddTrack(event) {
    event.preventDefault();

    const title = addForm.title.trim();
    const artist = addForm.artist.trim();
    const album = addForm.album.trim();
    const parsedDuration = Number(addForm.durationSeconds);

    if (!title || !artist || !Number.isInteger(parsedDuration) || parsedDuration <= 0 || !addForm.audioFile) {
      showToast("Please select an audio file so duration can be detected");
      return;
    }

    const token = getAccessToken();

    if (!token) {
      onSessionExpired();
      return;
    }

    try {
      const formData = new FormData();
      formData.set("title", title);
      formData.set("artistName", artist);
      formData.set("albumName", album);
      formData.set("duration", String(parsedDuration));
      formData.set("audioFile", addForm.audioFile);

      if (addForm.coverImageFile) {
        formData.set("coverImage", addForm.coverImageFile);
      }

      await createAdminTrackRequest(token, formData);

      const [profilePayload, tracksPayload] = await fetchSessionData(token);
      setProfile(profilePayload.user);
      setTracks(tracksPayload.tracks);
      setErrorMessage("");
      closeAddModal();
      showToast(`Track "${title}" added successfully`);
    } catch (error) {
      if (error.status === 401) {
        onSessionExpired();
        return;
      }

      if (error.status === 403) {
        showToast("Admin role is required");
        return;
      }

      showToast(error.message || "Track add failed");
    }
  }

  async function handleToggleLike(track) {
    const token = getAccessToken();

    if (!token) {
      onSessionExpired();
      return;
    }

    const nextLiked = !track.isLiked;

    setTracks((current) =>
      current.map((item) => (item.id === track.id ? { ...item, isLiked: nextLiked } : item))
    );

    try {
      const payload = await setTrackLikeRequest(token, track.id, nextLiked);

      setTracks((current) =>
        current.map((item) => (item.id === track.id ? { ...item, isLiked: Boolean(payload.liked) } : item))
      );
    } catch (error) {
      setTracks((current) =>
        current.map((item) => (item.id === track.id ? { ...item, isLiked: track.isLiked } : item))
      );

      if (error.status === 401) {
        onSessionExpired();
        return;
      }

      showToast(error.message || "Failed to update liked status");
    }
  }

  function renderTrackList(list) {
    if (list.length === 0) {
      return <p className="empty-state">No tracks found.</p>;
    }

    return (
      <div className="track-list">
        {list.map((track) => (
          <div className="track-row" key={track.id} onClick={() => handleSelectTrack(track)}>
            <div className="track-main">
              <img
                className="track-thumb"
                src={track.coverUrl ? createTrackCoverUrl(track.id, getAccessToken()) : DEFAULT_THUMBNAIL}
                alt="cover"
              />
              <div className="track-text">
                <strong>{track.title}</strong>
                <span>{track.artistName || `Artist #${track.artistId}`}</span>
              </div>
            </div>
            <div className="track-row-right">
              <button
                type="button"
                className={`track-like-btn ${track.isLiked ? "liked" : ""}`}
                onClick={(event) => {
                  event.stopPropagation();
                  handleToggleLike(track);
                }}
                title={track.isLiked ? "Unlike" : "Like"}
                aria-label={track.isLiked ? "Unlike" : "Like"}
              >
                ♥
              </button>
              <span className="track-duration">{formatDuration(track.duration)}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  function renderSectionContent() {
    if (activeSection === "change") {
      if (!isAdmin) {
        return (
          <section className="content-card">
            <h2>Access denied</h2>
            <p className="empty-state">Only admin role can use Change tab.</p>
          </section>
        );
      }

      return (
        <section className="content-card admin-change-card">
          <h2>Admin Change Page</h2>

          <div className="action-bar">
            <button type="button" className="secondary-btn" onClick={() => setShowAddModal(true)}>
              Add
            </button>
            <button type="button" className="secondary-btn" onClick={handleDeleteSelected}>
              Delete
            </button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: "42px" }}></th>
                  <th>Title</th>
                  <th>Artist</th>
                  <th>Album</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {tracks.map((track) => {
                  const isSelected = selectedTrackIds.includes(track.id);

                  return (
                    <tr key={track.id} className={isSelected ? "selected" : ""}>
                      <td>
                        <button
                          type="button"
                          className={`custom-checkbox ${isSelected ? "checked" : ""}`}
                          onClick={() => toggleTrackSelection(track.id)}
                          aria-label={`Select ${track.title}`}
                        >
                          ✓
                        </button>
                      </td>
                      <td>{track.title}</td>
                      <td>{track.artistName || `Artist #${track.artistId}`}</td>
                      <td>{track.albumName || (track.albumId ? `Album #${track.albumId}` : "-")}</td>
                      <td>{formatDuration(track.duration)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      );
    }

    if (activeSection === "search") {
      const filtered = tracks.filter((track) => {
        const query = searchText.trim().toLowerCase();

        if (!query) {
          return true;
        }

        const artistValue = (track.artistName || `Artist #${track.artistId}`).toLowerCase();
        return track.title.toLowerCase().includes(query) || artistValue.includes(query);
      });

      return (
        <section className="content-card">
          <h2>Search tracks</h2>
          <input
            className="search-input"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Type title or artist"
          />
          {renderTrackList(filtered)}
        </section>
      );
    }

    if (activeSection === "liked") {
      const stableLikedList = tracks.filter(
        (track) => track.isLiked || likedSectionSnapshotIds.includes(track.id)
      );

      return (
        <section className="content-card">
          <h2>Liked Tracks</h2>
          {renderTrackList(stableLikedList)}
        </section>
      );
    }

    if (activeSection === "recent") {
      return (
        <section className="content-card">
          <h2>Recently Played</h2>
          {renderTrackList(tracks.filter((track) => track.isRecent))}
        </section>
      );
    }

    return (
      <>
        <section className="profile-box">
          <h2>Profile</h2>
          <div className="profile-row">
            <span>Username</span>
            <strong>{profile.username}</strong>
          </div>
          <div className="profile-row">
            <span>Email</span>
            <strong>{profile.email}</strong>
          </div>
          <div className="profile-row">
            <span>Role</span>
            <strong>{profile.role === 0 ? "admin" : "user"}</strong>
          </div>
        </section>

        <section className="content-card compact">
          <h2>Quick stats</h2>
          <div className="stats-grid">
            <div className="stat-item">
              <span>Tracks</span>
              <strong>{tracks.length}</strong>
            </div>
            <div className="stat-item">
              <span>Liked</span>
              <strong>{tracks.filter((track) => track.isLiked).length}</strong>
            </div>
            <div className="stat-item">
              <span>Recent</span>
              <strong>{tracks.filter((track) => track.isRecent).length}</strong>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="app-shell app-shell-music">
      <div className="music-layout">
        <aside className="music-sidebar">
          <div className="logo-area">
            <div className="logo-icon">♪</div>
            <div>
              <div className="sidebar-title">Good Music</div>
              <div className="sidebar-subtitle">Your personal space</div>
            </div>
          </div>

          <nav className="nav-menu" aria-label="Sidebar navigation">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`nav-item ${activeSection === item.key ? "active" : ""}`}
                onClick={() => setActiveSection(item.key)}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="nav-divider" />

          <div className="bottom-section">
            {profile ? (
              <div className="user-card">
                <strong>{profile.username}</strong>
                <span>{profile.email}</span>
              </div>
            ) : null}
            <button type="button" className="secondary-btn full-width" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </aside>

        <main className={`music-content ${currentTrack && !isPlayerHidden ? "player-open" : ""}`}>
          <header className="music-header">
            <h1>{getSectionTitle()}</h1>
          </header>

          {loading ? (
            <p className="status">Loading profile...</p>
          ) : errorMessage ? (
            <p className="status error">{errorMessage}</p>
          ) : (
            renderSectionContent()
          )}
        </main>
      </div>

      {currentTrack && isPlayerHidden ? (
        <button type="button" className="show-player-btn" onClick={handleShowPlayer} title="Show player">
          ♪
        </button>
      ) : null}

      {currentTrack ? (
        <div className={`player-footer ${isPlayerHidden ? "is-hidden" : ""}`}>
          <button type="button" className="player-action-btn" onClick={handleClosePlayer} title="Close player">
            ✕
          </button>
          <button type="button" className="player-action-btn" onClick={handleHidePlayer} title="Hide player">
            _
          </button>

          <div className="player-track-meta">
            <strong>{currentTrack.title}</strong>
            <span>{currentTrack.artistName || `Artist #${currentTrack.artistId}`}</span>
          </div>

          <audio
            ref={audioRef}
            src={createTrackStreamUrl(currentTrack.id, getAccessToken())}
            controls
            autoPlay
            muted={false}
            className="player-audio"
            onVolumeChange={handleAudioVolumeChange}
          />
        </div>
      ) : null}

      {showAddModal ? (
        <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && closeAddModal()}>
          <div className="modal-card">
            <div className="modal-header">
              <h2>Add New Track</h2>
              <button type="button" className="modal-close" onClick={closeAddModal}>
                ×
              </button>
            </div>

            <form className="modal-form" onSubmit={handleAddTrack}>
              <label>
                Title
                <input
                  type="text"
                  value={addForm.title}
                  onChange={(event) => setAddForm((current) => ({ ...current, title: event.target.value }))}
                  required
                />
              </label>
              <label>
                Artist
                <input
                  type="text"
                  value={addForm.artist}
                  onChange={(event) => setAddForm((current) => ({ ...current, artist: event.target.value }))}
                  required
                />
              </label>
              <label>
                Album
                <input
                  type="text"
                  value={addForm.album}
                  onChange={(event) => setAddForm((current) => ({ ...current, album: event.target.value }))}
                />
              </label>
              <label>
                Audio file
                <input
                  type="file"
                  accept="audio/*"
                  onChange={async (event) => {
                    const selected = event.target.files && event.target.files[0];

                    if (!selected) {
                      setAddForm((current) => ({
                        ...current,
                        audioFile: null,
                        audioFileName: "",
                        durationSeconds: null
                      }));
                      return;
                    }

                    try {
                      const durationSeconds = await readAudioDuration(selected);
                      setAddForm((current) => ({
                        ...current,
                        audioFile: selected,
                        audioFileName: selected.name,
                        durationSeconds
                      }));
                    } catch (durationError) {
                      setAddForm((current) => ({
                        ...current,
                        audioFile: null,
                        audioFileName: "",
                        durationSeconds: null
                      }));
                      showToast(durationError.message);
                    }
                  }}
                  required
                />
              </label>
              <p className="duration-preview">
                Duration: {addForm.durationSeconds ? formatDuration(addForm.durationSeconds) : "not detected"}
              </p>
              <label>
                Cover image
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => {
                    const selected = event.target.files && event.target.files[0];
                    setAddForm((current) => ({
                      ...current,
                      coverImageFile: selected || null,
                      coverImageName: selected ? selected.name : ""
                    }));
                  }}
                />
              </label>

              <div className="modal-actions">
                <button type="button" className="secondary-btn" onClick={closeAddModal}>
                  Cancel
                </button>
                <button type="submit" className="primary-btn">
                  Add Track
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <div className={`toast ${toastMessage ? "show" : ""}`}>{toastMessage}</div>
    </div>
  );
}