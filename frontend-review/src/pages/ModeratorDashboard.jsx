
import './ModeratorDashboard.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getImageUrl } from '../api';
import { recipes as staticRecipes } from '../data/recipes';
import heroImage from '../assets/recipe-hero.jpg';

// ==========================================
// COMMON HELPERS
// ==========================================

const getItems = data => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.data)) return data.data;
    return [];
};

const getId = recipe => recipe?.id ?? recipe?.recipe_id;

const getTitle = recipe =>
    recipe?.title || recipe?.name || 'Untitled Recipe';

const getAuthor = recipe =>
    recipe?.author?.display_name ||
    recipe?.author?.username ||
    recipe?.author_name ||
    recipe?.submitted_by ||
    'Community Member';

// ==========================================
// RECIPE IMAGE HELPER
// ==========================================

const getImage = recipe => {
    const image =
        recipe?.image_url ||
        recipe?.recipe_image ||
        recipe?.image ||
        recipe?.imageUrl ||
        recipe?.recipe?.image_url ||
        recipe?.recipe?.recipe_image ||
        recipe?.recipe?.image ||
        recipe?.recipe?.imageUrl ||
        '';

    if (typeof image === 'string' && image.trim()) {
        const imagePath = image.trim();

        if (
            imagePath.startsWith('http://') ||
            imagePath.startsWith('https://') ||
            imagePath.startsWith('data:') ||
            imagePath.startsWith('blob:')
        ) {
            return imagePath;
        }

        if (imagePath.includes('/src/assets/')) {
            // Invalid frontend source path.
            // Continue to static fallback.
        } else if (imagePath.startsWith('/assets/')) {
            return imagePath;
        } else {
            return getImageUrl(imagePath);
        }
    }

    // Static image fallback
    const recipeTitle = String(
        recipe?.title ||
        recipe?.name ||
        recipe?.recipe_title ||
        recipe?.recipe?.title ||
        recipe?.recipe?.name ||
        ''
    ).trim().toLowerCase();

    if (!recipeTitle) return '';

    const matchingRecipe = staticRecipes.find(item => {
        const staticTitle = String(
            item.title || item.name || ''
        ).trim().toLowerCase();

        return staticTitle === recipeTitle;
    });

    return matchingRecipe?.image || '';
};

// ==========================================
// NORMALIZE STATUS
// ==========================================

const normalizeStatus = status => {
    const value = String(status || '').toLowerCase();

    if (value === 'published' || value === 'approved') {
        return 'Approved';
    }

    if (value === 'pending') {
        return 'Pending';
    }

    if (value === 'rejected') {
        return 'Rejected';
    }

    return value || 'Unknown';
};

// ==========================================
// RELATIVE TIME
// ==========================================

const getRelativeTime = value => {
    if (!value) return 'Recently';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Recently';

    const difference = Math.max(0, Date.now() - date.getTime());
    const hours = Math.floor(difference / 3600000);

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);

    return days === 1 ? '1 day ago' : `${days} days ago`;
};

// ==========================================
// MODERATOR DASHBOARD
// ==========================================

function ModeratorDashboard() {
    const { user } = useAuth();

    const [recipes, setRecipes] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');

    const [showAllRecipes, setShowAllRecipes] = useState(false);
    const [showAllHistory, setShowAllHistory] = useState(false);

    const moderatorName =
        user?.name ||
        user?.username ||
        user?.display_name ||
        'Moderator';

    // ==========================================
    // LOAD DASHBOARD DATA
    // ==========================================

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const [allRecipesData, historyData] =
                await Promise.all([
                    apiRequest('/moderation/recipes'),
                    apiRequest('/moderation/history')
                ]);

            const allRecipes = getItems(allRecipesData);
            const historyItems = getItems(historyData);

            const recipeMap = new Map();

            allRecipes.forEach(recipe => {
                const id = getId(recipe);

                if (id == null) return;

                recipeMap.set(String(id), {
                    ...recipe,
                    id,
                    title: getTitle(recipe),
                    authorName: getAuthor(recipe),
                    imageUrl: getImage(recipe),
                    status: normalizeStatus(recipe.status)
                });
            });

            setRecipes(Array.from(recipeMap.values()));
            setHistory(historyItems);

        } catch (err) {
            setError(
                err.message ||
                'Unable to load dashboard information.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    // ==========================================
    // HISTORY IMAGE DATA
    // MATCH HISTORY recipe_id WITH RECIPE ID
    // ==========================================

    const getHistoryImageData = record => {
        const matchingRecipe = recipes.find(
            recipe =>
                String(recipe.id) === String(record.recipe_id)
        );

        const title =
            matchingRecipe?.title ||
            record.recipe_title ||
            record.recipe?.title ||
            record.recipe?.name ||
            'Recipe';

        return {
            title,
            imageUrl:
                matchingRecipe?.imageUrl ||
                getImage({
                    ...record,
                    ...(record.recipe || {}),
                    title
                })
        };
    };

    // ==========================================
    // DASHBOARD COUNTS
    // ==========================================

    const pendingRecipes = useMemo(
        () => recipes.filter(recipe => recipe.status === 'Pending'),
        [recipes]
    );

    const approvedCount = recipes.filter(
        recipe => recipe.status === 'Approved'
    ).length;

    const rejectedCount = recipes.filter(
        recipe => recipe.status === 'Rejected'
    ).length;

    const totalCount = recipes.length;
    const pendingCount = pendingRecipes.length;
    const reviewedCount = approvedCount + rejectedCount;

    const progress = totalCount
        ? Math.round((reviewedCount / totalCount) * 100)
        : 0;

    // ==========================================
    // DISPLAYED RECIPES
    // ==========================================

    const displayedRecipes = showAllRecipes
        ? recipes
        : recipes.slice(0, 3);

    const recentActivity = useMemo(() => {
        return [...history]
            .sort((a, b) =>
                new Date(b.reviewed_at || b.created_at || 0) -
                new Date(a.reviewed_at || a.created_at || 0)
            )
            .slice(0, 3);
    }, [history]);

    const displayedHistory = useMemo(() => {
        const sorted = [...history].sort((a, b) =>
            new Date(b.reviewed_at || b.created_at || 0) -
            new Date(a.reviewed_at || a.created_at || 0)
        );

        return showAllHistory ? sorted : sorted.slice(0, 3);
    }, [history, showAllHistory]);

    // ==========================================
    // STATISTICS
    // ==========================================

    const stats = [
        {
            title: 'Total Recipes',
            count: totalCount,
            icon: '🍴',
            type: 'total',
            note: 'Recipes in the portal'
        },
        {
            title: 'Pending Reviews',
            count: pendingCount,
            icon: '⌛',
            type: 'pending',
            note: 'Waiting for your review'
        },
        {
            title: 'Approved Recipes',
            count: approvedCount,
            icon: '✓',
            type: 'approved',
            note: 'Successfully approved'
        },
        {
            title: 'Rejected Recipes',
            count: rejectedCount,
            icon: '×',
            type: 'rejected',
            note: 'Not approved submissions'
        }
    ];

    // ==========================================
    // APPROVE RECIPE
    // ==========================================

    async function handleApprove(id) {
        const confirmed = window.confirm(
            'Are you sure you want to approve this recipe?'
        );

        if (!confirmed) return;

        try {
            const response = await apiRequest(
                `/moderation/${id}/approve`,
                { method: 'POST' }
            );

            window.alert(
                response?.message ||
                'Recipe approved successfully!'
            );

            await loadDashboard();

        } catch (err) {
            window.alert(
                err.message ||
                'Unable to approve recipe.'
            );
        }
    }

    // ==========================================
    // REJECT RECIPE
    // ==========================================

    function openRejectModal(recipe) {
        setSelectedRecipe(recipe);
        setRejectionReason('');
    }

    async function handleReject() {
        if (!rejectionReason.trim()) {
            window.alert('Please enter a rejection reason.');
            return;
        }

        try {
            const comments = encodeURIComponent(
                rejectionReason.trim()
            );

            const response = await apiRequest(
                `/moderation/${selectedRecipe.id}/reject?comments=${comments}`,
                { method: 'POST' }
            );

            window.alert(
                response?.message ||
                'Recipe rejected successfully!'
            );

            setSelectedRecipe(null);
            setRejectionReason('');

            await loadDashboard();

        } catch (err) {
            window.alert(
                err.message ||
                'Unable to reject recipe.'
            );
        }
    }

    // ==========================================
    // SCROLL TO MANAGE RECIPES
    // ==========================================

    function scrollToRecipes() {
        document
            .getElementById('manage-recipes')
            ?.scrollIntoView({ behavior: 'smooth' });
    }

    // ==========================================
    // RECIPE IMAGE
    // ==========================================

    function renderRecipeImage(recipe, className = '') {
        return (
            <div className={`moderator-food-image ${className}`}>
                {recipe.imageUrl ? (
                    <img
                        src={recipe.imageUrl}
                        alt={recipe.title || 'Recipe'}
                        loading="lazy"
                        onError={event => {
                            event.currentTarget.style.display = 'none';

                            const placeholder =
                                event.currentTarget.parentElement
                                    ?.querySelector(
                                        '.moderator-image-placeholder'
                                    );

                            if (placeholder) {
                                placeholder.style.display = 'flex';
                            }
                        }}
                    />
                ) : null}

                <div
                    className="moderator-image-placeholder"
                    style={{
                        display: recipe.imageUrl ? 'none' : 'flex'
                    }}
                >
                    🍲
                </div>
            </div>
        );
    }

    // ==========================================
    // MAIN DASHBOARD
    // ==========================================

    return (
        <main className="moderator-dashboard">
            <div className="moderator-dashboard-content">

                {/* HERO BANNER */}

                <section className="moderator-hero">
                    <img
                        src={heroImage}
                        alt="Delicious food"
                        className="moderator-hero-bg"
                    />

                    <div className="moderator-hero-shade" />

                    <div className="moderator-hero-content">
                        <span className="moderator-hero-label">
                            RECIPE PORTAL / MODERATION
                        </span>

                        <h1>Moderation Dashboard</h1>

                        <h2>
                            Welcome back, {moderatorName}!
                        </h2>

                        <p>
                            Review community recipes and help great
                            food ideas reach everyone.
                        </p>

                        <div className="moderator-hero-status">
                            <span className="moderator-live-dot" />
                            {pendingCount} recipes are waiting for your review
                        </div>

                        <div className="moderator-hero-buttons">
                            <button
                                type="button"
                                className="moderator-primary-btn"
                                onClick={scrollToRecipes}
                            >
                                Review Pending Recipes
                                <span>→</span>
                            </button>

                            <button
                                type="button"
                                className="moderator-refresh-btn"
                                onClick={loadDashboard}
                                disabled={loading}
                            >
                                <span>↻</span>
                                Refresh
                            </button>
                        </div>
                    </div>
                </section>

                {/* STATISTICS */}

                <section className="moderator-stat-grid">
                    {stats.map(stat => (
                        <article
                            className="moderator-stat-card"
                            key={stat.type}
                        >
                            <div
                                className={`moderator-stat-icon ${stat.type}`}
                            >
                                {stat.icon}
                            </div>

                            <div className="moderator-stat-info">
                                <strong>{stat.count}</strong>
                                <span>{stat.title}</span>
                                <small>{stat.note}</small>
                            </div>
                        </article>
                    ))}
                </section>

                {error && (
                    <div className="moderator-error">
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={loadDashboard}
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* PROGRESS AND RECENT ACTIVITY */}

                <section className="moderator-overview-grid">

                    {/* MODERATION PROGRESS */}

                    <article className="moderator-panel progress-panel">
                        <div className="moderator-panel-heading">
                            <span className="panel-heading-icon">★</span>
                            <h3>Your Moderation Progress</h3>
                        </div>

                        <div className="progress-panel-content">
                            <div className="progress-message">
                                <h2>
                                    {progress >= 90
                                        ? 'Keep up the great work!'
                                        : 'Every review makes a difference!'}
                                </h2>

                                <p>
                                    You've reviewed {progress}% of the
                                    recipes currently in the portal.
                                </p>
                            </div>

                            <div className="progress-decoration">
                                <span>♡</span>
                                <span>♧</span>
                                <span className="chef-hat">♨</span>
                            </div>
                        </div>

                        <div className="progress-bar-row">
                            <div className="moderator-progress-track">
                                <div
                                    className="moderator-progress-fill"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>

                            <strong>{progress}%</strong>
                        </div>

                        <small className="progress-caption">
                            {reviewedCount} out of {totalCount} recipes reviewed
                        </small>
                    </article>

                    {/* RECENT ACTIVITY */}

                    <article className="moderator-panel activity-panel">
                        <div className="moderator-panel-heading activity-heading">
                            <div>
                                <span className="panel-heading-icon">◷</span>
                                <h3>Recent Activity</h3>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowAllHistory(true)}
                            >
                                View All →
                            </button>
                        </div>

                        {loading ? (
                            <p className="moderator-muted">
                                Loading recent activity...
                            </p>
                        ) : recentActivity.length === 0 ? (
                            <p className="moderator-muted">
                                No recent moderation activity.
                            </p>
                        ) : (
                            <div className="activity-list">
                                {recentActivity.map((record, index) => {
                                    const rejected =
                                        String(record.status || '')
                                            .toLowerCase()
                                            .includes('reject');

                                    const historyImage =
                                        getHistoryImageData(record);

                                    return (
                                        <div
                                            className="activity-item"
                                            key={record.id ?? index}
                                        >
                                            {renderRecipeImage(
                                                historyImage,
                                                'activity-image'
                                            )}

                                            <div className="activity-info">
                                                <strong>
                                                    {historyImage.title}
                                                </strong>

                                                <span>
                                                    {rejected
                                                        ? 'Rejected by you'
                                                        : 'Approved by you'}
                                                    {' • '}
                                                    {getRelativeTime(
                                                        record.reviewed_at ||
                                                        record.created_at
                                                    )}
                                                </span>
                                            </div>

                                            <span
                                                className={`activity-status ${
                                                    rejected
                                                        ? 'rejected'
                                                        : 'approved'
                                                }`}
                                            >
                                                {rejected
                                                    ? 'Rejected'
                                                    : 'Approved'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </article>
                </section>

                {/* MANAGE RECIPES AND MODERATION HISTORY */}

                <section className="moderator-bottom-grid">

                    {/* MANAGE RECIPES */}

                    <article
                        className="moderator-panel manage-panel"
                        id="manage-recipes"
                    >
                        <div className="moderator-panel-heading manage-heading">
                            <div>
                                <span className="panel-heading-icon">♧</span>
                                <h3>Manage Recipes</h3>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowAllRecipes(value => !value)
                                }
                            >
                                {showAllRecipes
                                    ? 'Show Less ↑'
                                    : 'View All →'}
                            </button>
                        </div>

                        <p className="panel-description">
                            Review and moderate recipe submissions from
                            our community.
                        </p>

                        {loading ? (
                            <p className="moderator-muted">
                                Loading recipes...
                            </p>
                        ) : displayedRecipes.length === 0 ? (
                            <div className="moderator-no-recipes">
                                <span>✓</span>
                                <strong>No recipes found</strong>
                                <p>
                                    Recipes will appear here when they are
                                    available in the portal.
                                </p>
                            </div>
                        ) : (
                            <div className="moderator-pending-grid">
                                {displayedRecipes.map(recipe => (
                                    <div
                                        className="moderator-pending-card"
                                        key={recipe.id}
                                    >
                                        {renderRecipeImage(
                                            recipe,
                                            'pending-card-image'
                                        )}

                                        <div className="pending-card-details">
                                            <h4>{recipe.title}</h4>

                                            <p>
                                                By {recipe.authorName}
                                            </p>

                                            <span
                                                className={`pending-label ${
                                                    String(recipe.status || 'Pending')
                                                        .toLowerCase()
                                                }`}
                                            >
                                                {recipe.status}
                                            </span>

                                            {recipe.status === 'Pending' && (
                                                <div className="pending-card-actions">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleApprove(recipe.id)
                                                        }
                                                    >
                                                        Approve
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openRejectModal(recipe)
                                                        }
                                                    >
                                                        Reject
                                                    </button>
                                                </div>
                                            )}

                                            {recipe.status !== 'Pending' && (
                                                <span className="recipe-reviewed-label">
                                                    {recipe.status === 'Approved'
                                                        ? '✓ Successfully approved'
                                                        : recipe.status === 'Rejected'
                                                            ? '✕ Recipe rejected'
                                                            : ''}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </article>

                    {/* MODERATION HISTORY */}

                    <article className="moderator-panel history-panel">
                        <div className="moderator-panel-heading">
                            <div>
                                <span className="panel-heading-icon">◴</span>
                                <h3>Moderation History</h3>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setShowAllHistory(value => !value)
                                }
                            >
                                {showAllHistory
                                    ? 'Show Less ↑'
                                    : 'View All →'}
                            </button>
                        </div>

                        {loading ? (
                            <p className="moderator-muted">
                                Loading history...
                            </p>
                        ) : displayedHistory.length === 0 ? (
                            <p className="moderator-muted">
                                No moderation history available.
                            </p>
                        ) : (
                            <div className="moderator-history-list">
                                {displayedHistory.map((record, index) => {
                                    const rejected =
                                        String(record.status || '')
                                            .toLowerCase()
                                            .includes('reject');

                                    const historyImage =
                                        getHistoryImageData(record);

                                    return (
                                        <div
                                            className="moderator-history-item"
                                            key={record.id ?? index}
                                        >
                                            {renderRecipeImage(
                                                historyImage,
                                                'history-image'
                                            )}

                                            <div className="history-item-info">
                                                <strong>
                                                    {historyImage.title}
                                                </strong>

                                                <span
                                                    className={
                                                        rejected
                                                            ? 'history-rejected-text'
                                                            : 'history-approved-text'
                                                    }
                                                >
                                                    {rejected
                                                        ? 'Rejected'
                                                        : 'Approved'}
                                                    {' • '}
                                                    {getRelativeTime(
                                                        record.reviewed_at ||
                                                        record.created_at
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </article>
                </section>

                {/* FOOTER */}

                <footer className="moderator-dashboard-footer">
                    <span>Recipe Portal</span>
                    <span>Good Food · Good Mood</span>
                </footer>
            </div>

            {/* REJECTION MODAL */}

            {selectedRecipe && (
                <div
                    className="moderator-modal-overlay"
                    onClick={event => {
                        if (event.target === event.currentTarget) {
                            setSelectedRecipe(null);
                        }
                    }}
                >
                    <div className="moderator-modal">
                        <button
                            type="button"
                            className="moderator-modal-close"
                            onClick={() => setSelectedRecipe(null)}
                        >
                            ×
                        </button>

                        <span className="moderator-modal-icon">!</span>

                        <h2>Reject Recipe</h2>

                        <p>
                            You're rejecting{' '}
                            <strong>{selectedRecipe.title}</strong>.
                            Please provide a reason for the creator.
                        </p>

                        <label htmlFor="moderator-rejection-reason">
                            Rejection Reason
                        </label>

                        <textarea
                            id="moderator-rejection-reason"
                            value={rejectionReason}
                            onChange={event =>
                                setRejectionReason(event.target.value)
                            }
                            placeholder="Enter the reason for rejecting this recipe..."
                            rows="4"
                        />

                        <div className="moderator-modal-actions">
                            <button
                                type="button"
                                className="modal-confirm-btn"
                                onClick={handleReject}
                            >
                                Confirm Reject
                            </button>

                            <button
                                type="button"
                                className="modal-cancel-btn"
                                onClick={() => setSelectedRecipe(null)}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}

export default ModeratorDashboard;
