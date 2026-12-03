
import './ModeratorDashboard.css';

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';
import { recipes as recipeImageLibrary } from '../data/recipes';

import DashboardInspiration from '../assets/recipe-hero.jpg';

function normalizeName(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
}

function getRecipeImage(recipe) {
    return (
        recipe?.image_url ||
        recipe?.image ||
        ''
    );
}

function ModeratorDashboard() {
    const { user } = useAuth();

    const [submittedRecipes, setSubmittedRecipes] = useState([]);
    const [historyRecords, setHistoryRecords] = useState([]);
    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [loading, setLoading] = useState(true);
    const [dashboardError, setDashboardError] = useState('');
    const [showNotice, setShowNotice] = useState(true);

    async function loadRecipes() {
        setLoading(true);
        setDashboardError('');

        try {
            const [publishedData, pendingData, historyData] =
                await Promise.all([
                    apiRequest('/recipes?page=1&page_size=100'),
                    apiRequest('/moderation/pending'),
                    apiRequest('/moderation/history')
                ]);

            const publishedRecipes = Array.isArray(publishedData?.items)
                ? publishedData.items
                : Array.isArray(publishedData)
                    ? publishedData
                    : [];

            const pendingRecipes = Array.isArray(pendingData)
                ? pendingData
                : Array.isArray(pendingData?.items)
                    ? pendingData.items
                    : [];

            const moderationHistory = Array.isArray(historyData)
                ? historyData
                : Array.isArray(historyData?.items)
                    ? historyData.items
                    : [];

            setHistoryRecords(moderationHistory);

            const recipeMap = new Map();

            recipeImageLibrary.forEach((recipe, index) => {
                const staticRecipe = {
                    ...recipe,
                    id: `static-${recipe.id ?? index}`,
                    name: recipe.name || 'Untitled Recipe',
                    category: recipe.category || 'Recipe',
                    status: 'Approved',
                    submittedAt: recipe.created_at || null,
                    submittedBy: recipe.createdBy || 'Recipe Library',
                    createdBy: recipe.createdBy || 'Recipe Library',
                    image: recipe.image || '',
                    isStatic: true
                };

                const key = normalizeName(staticRecipe.name);

                if (key) recipeMap.set(`name:${key}`, staticRecipe);
            });

            publishedRecipes.forEach(recipe => {
                const backendRecipe = {
                    ...recipe,
                    id: recipe.id,
                    name: recipe.title || 'Untitled Recipe',
                    category:
                        recipe.category?.name ||
                        recipe.category_name ||
                        'Recipe',
                    status: 'Approved',
                    submittedAt: recipe.created_at,
                    submittedBy:
                        recipe.author?.display_name ||
                        recipe.author?.username ||
                        'User',
                    createdBy:
                        recipe.author?.display_name ||
                        recipe.author?.username ||
                        'User',
                    image: recipe.image_url || recipe.image || '',
                    reviewedAt: recipe.reviewed_at || recipe.updated_at,
                    reviewedBy: recipe.moderator_name || 'Moderator',
                    isStatic: false
                };

                const key = normalizeName(backendRecipe.name);

                if (key) recipeMap.set(`name:${key}`, backendRecipe);
            });

            pendingRecipes.forEach(recipe => {
                const backendRecipe = {
                    ...recipe,
                    id: recipe.id,
                    name: recipe.title || 'Untitled Recipe',
                    category:
                        recipe.category?.name ||
                        recipe.category_name ||
                        'Recipe',
                    status: 'Pending',
                    submittedAt: recipe.created_at,
                    submittedBy:
                        recipe.author?.display_name ||
                        recipe.author?.username ||
                        'User',
                    createdBy:
                        recipe.author?.display_name ||
                        recipe.author?.username ||
                        'User',
                    image: recipe.image_url || recipe.image || '',
                    isStatic: false
                };

                const key = normalizeName(backendRecipe.name);

                if (key) recipeMap.set(`name:${key}`, backendRecipe);
            });

            moderationHistory.forEach(record => {
                const recipeId = String(record.recipe_id);

                const existingRecipe = Array.from(recipeMap.values()).find(
                    recipe =>
                        !recipe.isStatic &&
                        String(recipe.id) === recipeId
                );

                const rawStatus = String(record.status || '').toLowerCase();

                const status = rawStatus === 'approved'
                    ? 'Approved'
                    : rawStatus === 'rejected'
                        ? 'Rejected'
                        : record.status || 'Reviewed';

                const historyRecipe = {
                    ...(existingRecipe || {}),
                    id: record.recipe_id,
                    name:
                        existingRecipe?.name ||
                        record.recipe_title ||
                        'Untitled Recipe',
                    status,
                    reason: record.comments || '',
                    reviewedAt: record.reviewed_at,
                    reviewedBy: record.moderator_name || 'Moderator',
                    submittedBy:
                        existingRecipe?.submittedBy ||
                        `User ${record.author_id}`,
                    createdBy:
                        existingRecipe?.createdBy ||
                        `User ${record.author_id}`,
                    isStatic: false
                };

                const key = normalizeName(historyRecipe.name);

                if (key) recipeMap.set(`name:${key}`, historyRecipe);
            });

            setSubmittedRecipes(Array.from(recipeMap.values()));
        } catch (error) {
            setDashboardError(
                error.message || 'Unable to load recipes from the backend.'
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadRecipes();
    }, []);

    const pendingCount = submittedRecipes.filter(
        recipe => recipe.status === 'Pending'
    ).length;

    const approvedCount = submittedRecipes.filter(
        recipe => recipe.status === 'Approved'
    ).length;

    const rejectedCount = submittedRecipes.filter(
        recipe => recipe.status === 'Rejected'
    ).length;

    const totalCount = submittedRecipes.length;
    const readCount = approvedCount + rejectedCount;

    const completionPercentage = totalCount
        ? Math.round((readCount / totalCount) * 100)
        : 0;

    const moderatorName = user?.name || user?.username || 'Moderator';

    function formatDate(value) {
        if (!value) return 'Not available';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return 'Not available';
        }

        return date.toLocaleDateString(undefined, {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    async function approveRecipe(id) {
        const confirmed = window.confirm(
            'Are you sure you want to approve this recipe?'
        );

        if (!confirmed) return;

        try {
            const response = await apiRequest(
                `/moderation/${id}/approve`,
                { method: 'POST' }
            );

            alert(response.message || 'Recipe approved successfully.');
            await loadRecipes();
        } catch (error) {
            alert(error.message || 'Unable to approve recipe.');
        }
    }

    function openRejectForm(id) {
        setSelectedRecipe(id);
        setRejectionReason('');
    }

    async function rejectRecipe() {
        if (!rejectionReason.trim()) {
            alert('Please enter a rejection reason.');
            return;
        }

        const confirmed = window.confirm(
            'Are you sure you want to reject this recipe?'
        );

        if (!confirmed) return;

        try {
            const comments = encodeURIComponent(rejectionReason.trim());

            const response = await apiRequest(
                `/moderation/${selectedRecipe}/reject?comments=${comments}`,
                { method: 'POST' }
            );

            alert(response.message || 'Recipe rejected successfully.');

            setSelectedRecipe(null);
            setRejectionReason('');

            await loadRecipes();
        } catch (error) {
            alert(error.message || 'Unable to reject recipe.');
        }
    }

    function cancelRejection() {
        setSelectedRecipe(null);
        setRejectionReason('');
    }

    const filteredRecipes = submittedRecipes.filter(recipe => {
        const matchesFilter =
            filter === 'All' || recipe.status === filter;

        const search = searchTerm.trim().toLowerCase();

        const matchesSearch =
            (recipe.name || '').toLowerCase().includes(search) ||
            (recipe.category || '').toLowerCase().includes(search) ||
            (
                recipe.submittedBy ||
                recipe.createdBy ||
                ''
            ).toLowerCase().includes(search);

        return matchesFilter && matchesSearch;
    });

    const moderationHistory = historyRecords
        .map(record => {
            const rawStatus = String(record.status || '').toLowerCase();

            return {
                ...record,
                name: record.recipe_title || 'Untitled Recipe',
                displayStatus: rawStatus === 'approved'
                    ? 'Approved'
                    : rawStatus === 'rejected'
                        ? 'Rejected'
                        : record.status || 'Reviewed',
                createdBy: `User ${record.author_id}`,
                reviewedAt: record.reviewed_at
            };
        })
        .sort((a, b) =>
            String(b.reviewedAt || '').localeCompare(
                String(a.reviewedAt || '')
            )
        );

    const filterOptions = [
        { label: 'All Recipes', value: 'All', count: totalCount },
        { label: 'Pending', value: 'Pending', count: pendingCount },
        { label: 'Approved', value: 'Approved', count: approvedCount },
        { label: 'Rejected', value: 'Rejected', count: rejectedCount }
    ];

    function showPendingRecipes() {
        setFilter('Pending');

        document
            .getElementById('recipe-management')
            ?.scrollIntoView({ behavior: 'smooth' });
    }

    return (
        <main className="moderator-dashboard">
            <div className="moderator-container">

                <section className="moderator-hero">

                    <img
                        src={DashboardInspiration}
                        alt="Delicious recipes"
                        className="moderator-hero-image"
                    />

                    <div className="moderator-hero-overlay"></div>

                    <div className="hero-content">
                        <span className="hero-tag">
                            RECIPE PORTAL / MODERATION
                        </span>

                        <h1>Moderation Dashboard</h1>

                        <p className="hero-description">
                            Welcome back, {moderatorName}. Review community
                            recipes and help great food ideas reach everyone.
                        </p>

                        <div className="hero-status">
                            <span className="hero-status-dot"></span>
                            {pendingCount > 0
                                ? `${pendingCount} recipes are waiting for your review`
                                : "You're all caught up on recipe reviews"}
                        </div>

                        <div className="hero-buttons">
                            <button
                                className="hero-action"
                                type="button"
                                onClick={showPendingRecipes}
                            >
                                Review Pending Recipes
                                <span>→</span>
                            </button>

                            <button
                                className="hero-refresh"
                                type="button"
                                onClick={loadRecipes}
                                disabled={loading}
                            >
                                <span className="refresh-symbol">↻</span>
                                {loading ? 'Refreshing...' : 'Refresh'}
                            </button>
                        </div>
                    </div>
                </section>

                <section className="moderator-stats">
                    <button
                        type="button"
                        className="moderator-stat-card"
                        onClick={() => setFilter('All')}
                    >
                        <span className="stat-icon total-icon">01</span>
                        <div className="stat-content">
                            <strong>{totalCount}</strong>
                            <span>Total Recipes</span>
                            <small>Recipes in the collection</small>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="moderator-stat-card"
                        onClick={() => setFilter('Pending')}
                    >
                        <span className="stat-icon pending-icon">02</span>
                        <div className="stat-content">
                            <strong>{pendingCount}</strong>
                            <span>Pending Reviews</span>
                            <small>Waiting for your attention</small>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="moderator-stat-card"
                        onClick={() => setFilter('Approved')}
                    >
                        <span className="stat-icon approved-icon">03</span>
                        <div className="stat-content">
                            <strong>{approvedCount}</strong>
                            <span>Approved Recipes</span>
                            <small>Successfully approved</small>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="moderator-stat-card"
                        onClick={() => setFilter('Rejected')}
                    >
                        <span className="stat-icon rejected-icon">04</span>
                        <div className="stat-content">
                            <strong>{rejectedCount}</strong>
                            <span>Rejected Recipes</span>
                            <small>Not approved submissions</small>
                        </div>
                    </button>
                </section>

                {showNotice && (
                    <div className="moderator-notice">
                        <span className="notice-symbol">i</span>
                        <p>
                            Review each community submission carefully before
                            approving or rejecting it.
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowNotice(false)}
                            aria-label="Close notice"
                        >
                            ×
                        </button>
                    </div>
                )}

                <section className="moderator-summary">
                    <div>
                        <span className="summary-eyebrow">
                            MODERATION PROGRESS
                        </span>
                        <h2>Your Community Review</h2>
                        <p>
                            {pendingCount > 0
                                ? `${pendingCount} recipes are waiting for your review. Help creators share their recipes with the community.`
                                : 'All submitted recipes have been reviewed. Keep supporting your cooking community.'}
                        </p>
                    </div>

                    <div className="summary-progress">
                        <div className="summary-progress-heading">
                            <span>Review completion</span>
                            <strong>{completionPercentage}%</strong>
                        </div>

                        <div className="summary-progress-track">
                            <span style={{ width: `${completionPercentage}%` }}></span>
                        </div>

                        <small>
                            {readCount} of {totalCount} recipes reviewed
                        </small>
                    </div>
                </section>

                <section className="moderator-recipes" id="recipe-management">
                    <div className="management-heading">
                        <div>
                            <span className="section-eyebrow">
                                COMMUNITY SUBMISSIONS
                            </span>
                            <h2>Manage Recipes</h2>
                            <p>
                                Explore submissions and review recipes from the community.
                            </p>
                        </div>

                        <div className="management-total">
                            Total Recipes: <strong>{totalCount}</strong>
                        </div>
                    </div>

                    <div className="moderator-toolbar">
                        <div className="recipe-search">
                            <span className="search-icon">⌕</span>
                            <input
                                type="text"
                                placeholder="Search recipes, categories or creators..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />

                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    aria-label="Clear search"
                                >
                                    ×
                                </button>
                            )}
                        </div>

                        <span className="results-count">
                            Showing <strong>{filteredRecipes.length}</strong> recipes
                        </span>
                    </div>

                    <div className="moderator-filters">
                        {filterOptions.map(option => (
                            <button
                                type="button"
                                key={option.value}
                                className={`filter-tab ${filter === option.value ? 'active' : ''}`}
                                onClick={() => setFilter(option.value)}
                            >
                                {option.label}
                                <span>{option.count}</span>
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div className="moderator-empty">
                            <div className="loading-indicator"></div>
                            <h3>Loading recipes</h3>
                            <p>Please wait while recipes are fetched from the database.</p>
                        </div>
                    ) : dashboardError ? (
                        <div className="moderator-empty error-state">
                            <div className="empty-icon">!</div>
                            <h3>Unable to load recipes</h3>
                            <p>{dashboardError}</p>
                            <button type="button" onClick={loadRecipes}>
                                Try Again
                            </button>
                        </div>
                    ) : filteredRecipes.length === 0 ? (
                        <div className="moderator-empty">
                            <div className="empty-icon">⌕</div>
                            <h3>No recipes found</h3>
                            <p>
                                There are no matching recipes. Try another search
                                or select a different filter.
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setFilter('All');
                                    setSearchTerm('');
                                }}
                            >
                                Show All Recipes
                            </button>
                        </div>
                    ) : (
                        <div className="moderator-recipe-list">
                            {filteredRecipes.map(recipe => {
                                const status = (recipe.status || 'Pending').toLowerCase();
                                const recipeImage = getRecipeImage(recipe);

                                return (
                                    <article
                                        className={`moderator-recipe-card ${status}-card`}
                                        key={`${recipe.isStatic ? 'static' : 'backend'}-${recipe.id}`}
                                    >
                                        <div className="recipe-food-image">
                                            {recipeImage ? (
                                                <img
                                                    src={recipeImage}
                                                    alt={recipe.name || 'Recipe'}
                                                    loading="lazy"
                                                    onError={e => {
                                                        e.currentTarget.style.display = 'none';
                                                    }}
                                                />
                                            ) : (
                                                <div className="recipe-image-unavailable">
                                                    Recipe image unavailable
                                                </div>
                                            )}

                                            <span className={`recipe-status ${status}`}>
                                                {recipe.status || 'Pending'}
                                            </span>
                                        </div>

                                        <div className="recipe-card-content">
                                            <span className="recipe-category">
                                                {recipe.category || 'General'}
                                            </span>

                                            <h3>{recipe.name}</h3>

                                            <div className="recipe-card-meta">
                                                <span>
                                                    Submitted by
                                                    <strong>
                                                        {recipe.submittedBy || recipe.createdBy || 'User'}
                                                    </strong>
                                                </span>

                                                {recipe.reviewedAt && (
                                                    <span>
                                                        Reviewed by
                                                        <strong>
                                                            {recipe.reviewedBy || 'Moderator'}
                                                        </strong>
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {recipe.status === 'Pending' && !recipe.isStatic && (
                                            <div className="moderator-actions">
                                                <button
                                                    type="button"
                                                    className="approve-btn"
                                                    onClick={() => approveRecipe(recipe.id)}
                                                >
                                                    Approve
                                                </button>

                                                <button
                                                    type="button"
                                                    className="reject-btn"
                                                    onClick={() => openRejectForm(recipe.id)}
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}

                                        {recipe.status === 'Rejected' && recipe.reason && (
                                            <div className="recipe-rejection-reason">
                                                <strong>Reason for rejection</strong>
                                                <p>{recipe.reason}</p>
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>

                <section className="moderation-history">
                    <div className="history-heading">
                        <div>
                            <span className="section-eyebrow">
                                RECENT ACTIVITY
                            </span>
                            <h2>Moderation History</h2>
                            <p>A record of recently reviewed recipes.</p>
                        </div>

                        <div className="history-heading-icon">MH</div>
                    </div>

                    {moderationHistory.length === 0 ? (
                        <div className="history-empty">
                            <div className="empty-icon">MH</div>
                            <p>Your moderation activity will appear here.</p>
                        </div>
                    ) : (
                        <div className="history-list">
                            {moderationHistory.map((record, index) => {
                                const status = String(
                                    record.displayStatus || ''
                                ).toLowerCase();

                                return (
                                    <div
                                        className="history-item"
                                        key={record.id ?? `${record.recipe_id}-${index}`}
                                    >
                                        <div className={`history-status-icon ${status}`}>
                                            {status === 'approved' ? 'A' : 'R'}
                                        </div>

                                        <div className="history-details">
                                            <strong>{record.name}</strong>
                                            <span>Submitted by {record.createdBy}</span>
                                            <span>
                                                Reviewed by {record.moderator_name || 'Moderator'}
                                            </span>
                                        </div>

                                        <span className={`history-badge ${status}`}>
                                            {record.displayStatus}
                                        </span>

                                        <span className="history-date">
                                            {formatDate(record.reviewedAt)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {selectedRecipe !== null && (
                    <div className="rejection-overlay">
                        <div
                            className="rejection-form"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="rejection-title"
                        >
                            <button
                                type="button"
                                className="close-rejection"
                                onClick={cancelRejection}
                                aria-label="Close"
                            >
                                ×
                            </button>

                            <div className="rejection-icon">!</div>

                            <span className="section-eyebrow">
                                MODERATION ACTION
                            </span>

                            <h2 id="rejection-title">Reject Recipe</h2>

                            <p>
                                Please provide a clear reason so the recipe
                                creator understands what needs improvement.
                            </p>

                            <label htmlFor="rejectionReason">
                                Reason for rejection
                            </label>

                            <textarea
                                id="rejectionReason"
                                rows="5"
                                value={rejectionReason}
                                onChange={e => setRejectionReason(e.target.value)}
                                placeholder="Explain why this recipe cannot be approved..."
                                autoFocus
                            />

                            <div className="rejection-actions">
                                <button
                                    type="button"
                                    className="confirm-reject-btn"
                                    onClick={rejectRecipe}
                                >
                                    Confirm Rejection
                                </button>

                                <button
                                    type="button"
                                    className="cancel-reject-btn"
                                    onClick={cancelRejection}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <footer className="moderator-footer">
                    <span></span>
                    Recipe Portal · Supporting a better cooking community
                    <span></span>
                </footer>
            </div>
        </main>
    );
}

export default ModeratorDashboard;
