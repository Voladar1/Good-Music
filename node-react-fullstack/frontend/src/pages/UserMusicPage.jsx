import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  createAdminTrackRequest,
  deleteAdminTracksRequest,
  meRequest,
  setTrackLikeRequest,
  tracksRequest
} from "../services/apiClient.js";
import { clearAccessToken, getAccessToken } from "../services/authStorage.js";

const USER_NAV_ITEMS = [
  { key: "home", icon: "🏠", label: "Home" },
  { key: "search", icon: "🔎", label: "Search" },
  { key: "library", icon: "🎵", label: "Your Library" },
  { key: "liked", icon: "💜", label: "Liked Tracks" },
  { key: "recent", icon: "🕒", label: "Recently Played" }
];

const ADMIN_CHANGE_TAB = { key: "change", icon: "🛠️", label: "Change" };

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) {
    return "0:00";
  }

  const totalSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(totalSeconds / 60);
  const remaining = totalSeconds % 60;
  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

function parseDurationInput(rawDuration) {
  if (typeof rawDuration !== "string") {
    return null;
  }

  const value = rawDuration.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);

  if (!match) {
    return null;
  }

  const minutes = Number(match[1]);
  const seconds = Number(match[2]);

  if (!Number.isInteger(minutes) || !Number.isInteger(seconds) || seconds > 59) {
    return null;
  }

  return minutes * 60 + seconds;
}

export function UserMusicPage({ onSessionExpired }) {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("home");
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [profile, setProfile] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [likedSectionSnapshotIds, setLikedSectionSnapshotIds] = useState([]);
  const [selectedTrackIds, setSelectedTrackIds] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [addForm, setAddForm] = useState({
    title: "",
    artist: "",
    album: "",
    duration: "",
    fileName: ""
  });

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
    if (!isAdmin && activeSection === "change") {
      setActiveSection("home");
    }
  }, [activeSection, isAdmin]);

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

  function handleLogout() {
    clearAccessToken();
    navigate("/", { replace: true });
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
      duration: "",
      fileName: ""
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
    const parsedDuration = parseDurationInput(addForm.duration);

    if (!title || !artist || !parsedDuration) {
      showToast("Please fill title/artist and duration as mm:ss");
      return;
    }

    const token = getAccessToken();

    if (!token) {
      onSessionExpired();
      return;
    }

    try {
      await createAdminTrackRequest(token, {
        title,
        artistName: artist,
        albumName: album,
        duration: parsedDuration,
        fileUrl: addForm.fileName ? `/app/storage/music/${addForm.fileName}` : `/app/storage/music/${title}.mp3`
      });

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
          <div className="track-row" key={track.id}>
            <div className="track-main">
              <strong>{track.title}</strong>
              <span>{track.artistName || `Artist #${track.artistId}`}</span>
            </div>
            <div className="track-row-right">
              <button
                type="button"
                className={`track-like-btn ${track.isLiked ? "liked" : ""}`}
                onClick={() => handleToggleLike(track)}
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

    if (activeSection === "library") {
      return (
        <section className="content-card">
          <h2>Your Library</h2>
          {renderTrackList(tracks)}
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

        <main className="music-content">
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
                Duration
                <input
                  type="text"
                  value={addForm.duration}
                  onChange={(event) => setAddForm((current) => ({ ...current, duration: event.target.value }))}
                  placeholder="03:45"
                  required
                />
              </label>
              <label>
                Audio file
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(event) => {
                    const selected = event.target.files && event.target.files[0];
                    setAddForm((current) => ({ ...current, fileName: selected ? selected.name : "" }));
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