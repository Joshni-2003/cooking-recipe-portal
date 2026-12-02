import './AdminSettings.css';
import { useEffect, useState } from 'react';

import {
    getAdminSettings,
    updateAdminSettings
} from '../services/portalApi';

import adminSettingsHero from '../assets/admin-settings-hero.jpg';

const defaultSettings = {
    recipeSubmissions: true,
    reviewsEnabled: true,
    reviewReports: true,
    automaticApproval: false
};

const settingItems = [
    {
        id: 'recipeSubmissions',
        number: '01',
        title: 'Recipe Submissions',
        description: 'Allow registered users to submit new recipes.',
        icon: 'bowl'
    },
    {
        id: 'reviewsEnabled',
        number: '02',
        title: 'Enable Reviews',
        description: 'Allow users to write reviews and ratings on recipes.',
        icon: 'star'
    },
    {
        id: 'reviewReports',
        number: '03',
        title: 'Review Reporting',
        description: 'Allow users to report inappropriate reviews.',
        icon: 'flag'
    },
    {
        id: 'automaticApproval',
        number: '04',
        title: 'Automatic Recipe Approval',
        description: 'Automatically approve submitted recipes without moderator review.',
        icon: 'shield'
    }
];

function SettingIcon({ type }) {
    const common = {
        width: 43,
        height: 43,
        viewBox: '0 0 48 48',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round'
    };

    return (
        <svg {...common}>
            {type === 'bowl' && (
                <>
                    <path d="M9 24h30" />
                    <path d="M12 25c1 9 5 13 12 13s11-4 12-13" />
                    <path d="M19 15c-2-3 3-5 2-9" />
                    <path d="M29 15c-2-3 3-5 2-9" />
                    <path d="M7 39h34" />
                </>
            )}

            {type === 'star' && (
                <path
                    d="M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35.1l-11.7 6.2 2.2-13.1L5 18.9 18.2 17z"
                    fill="currentColor"
                    stroke="none"
                />
            )}

            {type === 'flag' && (
                <>
                    <path d="M12 43V6" />
                    <path
                        d="M13 8h24l-5 9 5 9H13z"
                        fill="currentColor"
                        stroke="none"
                    />
                </>
            )}

            {type === 'shield' && (
                <>
                    <path d="M24 4 40 10v12c0 10-7 17-16 22C15 39 8 32 8 22V10z"
                        fill="currentColor"
                        stroke="none"
                    />
                    <path d="m17 23 5 5 10-11"
                        stroke="white"
                        strokeWidth="3"
                    />
                </>
            )}
        </svg>
    );
}

function OverviewIcon({ type }) {
    return (
        <svg
            width="43"
            height="43"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {type === 'users' && (
                <>
                    <circle cx="18" cy="15" r="7" />
                    <path d="M5 40v-4c0-7 5-11 13-11s13 4 13 11v4" />
                    <path d="M32 9c6 1 8 10 2 13" />
                    <path d="M35 26c5 2 8 6 8 12v2" />
                </>
            )}

            {type === 'admin' && (
                <>
                    <path d="M24 4 40 10v12c0 10-7 17-16 22C15 39 8 32 8 22V10z" />
                    <path d="m17 23 5 5 10-11" />
                </>
            )}
        </svg>
    );
}

function normalizeSettings(data) {
    if (!data || typeof data !== 'object') {
        return { ...defaultSettings };
    }

    const source = data.settings || data;

    return {
        recipeSubmissions:
            source.recipe_submissions ??
            source.recipeSubmissions ??
            defaultSettings.recipeSubmissions,

        reviewsEnabled:
            source.reviews_enabled ??
            source.reviewsEnabled ??
            defaultSettings.reviewsEnabled,

        reviewReports:
            source.review_reports ??
            source.reviewReports ??
            defaultSettings.reviewReports,

        automaticApproval:
            source.automatic_approval ??
            source.automaticApproval ??
            defaultSettings.automaticApproval
    };
}

function createBackendPayload(settings) {
    return {
        recipe_submissions: settings.recipeSubmissions,
        reviews_enabled: settings.reviewsEnabled,
        review_reports: settings.reviewReports,
        automatic_approval: settings.automaticApproval
    };
}

function AdminSettings() {
    const [settings, setSettings] = useState(defaultSettings);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    function synchronizeSettings(updatedSettings) {
        localStorage.setItem(
            'recipe-admin-settings',
            JSON.stringify(updatedSettings)
        );

        window.dispatchEvent(
            new Event('admin-settings-updated')
        );
    }

    useEffect(() => {
        let active = true;

        async function loadSettings() {
            setLoading(true);
            setError('');

            try {
                const response = await getAdminSettings();

                if (!active) return;

                const backendSettings = normalizeSettings(response);

                setSettings(backendSettings);
                synchronizeSettings(backendSettings);
            } catch (err) {
                if (!active) return;

                console.error('Unable to load admin settings:', err);

                setError(
                    err.message ||
                    'Unable to load settings from the backend.'
                );
            } finally {
                if (active) setLoading(false);
            }
        }

        loadSettings();

        return () => {
            active = false;
        };
    }, []);

    async function saveSettings(updatedSettings, successMessage) {
        setSaving(true);
        setMessage('');
        setError('');

        try {
            const response = await updateAdminSettings(
                createBackendPayload(updatedSettings)
            );

            const savedSettings = normalizeSettings(response);

            setSettings(savedSettings);
            synchronizeSettings(savedSettings);

            setMessage(successMessage);
        } catch (err) {
            console.error('Unable to save admin settings:', err);

            setError(
                err.message ||
                'Unable to save settings. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    }

    function handleToggle(settingName) {
        if (saving || loading) return;

        const updatedSettings = {
            ...settings,
            [settingName]: !settings[settingName]
        };

        saveSettings(
            updatedSettings,
            'Settings updated successfully!'
        );
    }

    function handleReset() {
        if (saving || loading) return;

        const confirmReset = window.confirm(
            'Are you sure you want to restore all settings to their default values?'
        );

        if (!confirmReset) return;

        saveSettings(
            { ...defaultSettings },
            'Settings restored to default values!'
        );
    }

    const enabledCount = Object.values(settings).filter(Boolean).length;

    return (
        <main className="admin-settings-page">

            {/* HERO BANNER */}

            <section className="settings-hero">

                <img
                    className="settings-hero-background"
                    src={adminSettingsHero}
                    alt="Delicious recipe"
                />

                <div className="settings-hero-content">

                    <span className="settings-hero-label">
                        ADMIN CONTROL PANEL
                    </span>

                    <h1>Admin Settings</h1>

                    <p>
                        Customize your recipe portal preferences
                        and manage community moderation.
                    </p>

                    <div className="settings-hero-line"></div>

                </div>

            </section>

            {/* SETTINGS HEADING */}

            <section className="settings-main">

                <div className="settings-heading">

                    <div>
                        <span className="settings-section-label">
                            PREFERENCES
                        </span>

                        <h2>Moderation Settings</h2>

                        <p>
                            Manage how your recipe community interacts with the portal.
                        </p>
                    </div>

                    <span className="settings-count">
                        04 SETTINGS
                    </span>

                </div>

                {/* OVERVIEW CARDS */}

                <div className="settings-overview">

                    <div className="settings-overview-item">

                        <div className="overview-icon">
                            <OverviewIcon type="users" />
                        </div>

                        <div className="overview-text">
                            <strong>{enabledCount} / 4</strong>
                            <span>Active Settings</span>
                        </div>

                    </div>

                    <div className="settings-overview-item">

                        <div className="overview-icon">
                            <OverviewIcon type="admin" />
                        </div>

                        <div className="overview-text">
                            <strong>Admin</strong>
                            <span>Control Panel</span>
                        </div>

                    </div>

                </div>

                {loading && (
                    <p className="settings-message loading-message" role="status">
                        Loading settings from backend...
                    </p>
                )}

                {/* SETTINGS LIST */}

                <div className="settings-list">

                    {settingItems.map(item => (

                        <div className="setting-item" key={item.id}>

                            <div className="setting-item-left">

                                <div className="setting-icon">
                                    <SettingIcon type={item.icon} />
                                </div>

                                <div className="setting-text">

                                    <span className="setting-number">
                                        SETTING {item.number}
                                    </span>

                                    <h3>{item.title}</h3>

                                    <p>{item.description}</p>

                                </div>

                            </div>

                            <div className="setting-item-right">

                                <span
                                    className={`setting-status ${
                                        settings[item.id]
                                            ? 'is-enabled'
                                            : 'is-disabled'
                                    }`}
                                >
                                    <span className="status-symbol">
                                        {settings[item.id] ? '✓' : '×'}
                                    </span>

                                    {settings[item.id] ? 'Enabled' : 'Disabled'}
                                </span>

                                <label className="setting-switch">

                                    <input
                                        type="checkbox"
                                        checked={Boolean(settings[item.id])}
                                        disabled={loading || saving}
                                        onChange={() => handleToggle(item.id)}
                                        aria-label={`Toggle ${item.title}`}
                                    />

                                    <span className="setting-slider"></span>

                                </label>

                            </div>

                        </div>

                    ))}

                </div>

                {/* RESET SECTION */}

                <div className="settings-bottom">

                    <div className="settings-bottom-left">

                        <div className="settings-bottom-icon">
                            ↻
                        </div>

                        <div className="settings-bottom-text">

                            <h3>Manage Your Preferences</h3>

                            <p>
                                Changes are automatically saved to the backend.
                            </p>

                        </div>

                    </div>

                    <button
                        type="button"
                        className="reset-settings-btn"
                        onClick={handleReset}
                        disabled={loading || saving}
                    >
                        <span>↻</span>
                        {saving ? 'Saving...' : 'Reset Default Settings'}
                    </button>

                </div>

                {message && (
                    <p className="settings-message settings-success" role="status">
                        ✓ &nbsp; {message}
                    </p>
                )}

                {error && (
                    <p className="settings-message settings-error" role="alert">
                        {error}
                    </p>
                )}

                {/* INFORMATION NOTE */}

                <div className="settings-note">

                    <span className="note-icon">i</span>

                    <p>
                        Settings are loaded and saved through the backend.
                        Changes are synchronized with the recipe submission
                        and review components.
                    </p>

                </div>

                <div className="settings-footer">
                    <span></span>
                    <p>Keeping your recipe community safe and enjoyable</p>
                    <span></span>
                </div>

            </section>

        </main>
    );
}

export default AdminSettings;