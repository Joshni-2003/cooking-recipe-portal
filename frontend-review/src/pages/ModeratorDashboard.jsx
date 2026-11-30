
import './ModeratorDashboard.css';

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api';
import { recipes as recipeImageLibrary } from '../data/recipes';

const heroRecipe = recipeImageLibrary.find(recipe => recipe?.image);

function normalizeName(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
}

function getRecipeImage(recipe) {
    const recipeName = normalizeName(recipe?.name || recipe?.title);

    const matchingRecipe = recipeImageLibrary.find(item =>
        normalizeName(item.name) === recipeName && item.image
    );

    return matchingRecipe?.image || heroRecipe?.image || '';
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

                if (key) {
                    recipeMap.set(`name:${key}`, staticRecipe);
                }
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

                if (key) {
                    recipeMap.set(`name:${key}`, backendRecipe);
                }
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

                if (key) {
                    recipeMap.set(`name:${key}`, backendRecipe);
                }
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

                if (key) {
                    recipeMap.set(`name:${key}`, historyRecipe);
                }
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

    const moderatorName =
        user?.name || user?.username || 'Moderator';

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
                    {heroRecipe?.image && (
                        <img
                            className="moderator-hero-image"
                            src={heroRecipe.image}
                            alt="Featured food"
                        />
                    )}

                    <div className="moderator-hero-overlay"></div>

                    <div className="hero-content">
                        <span className="hero-tag">
                            RECIPE PORTAL / MODERATION
                        </span>

                        <p className="hero-kicker">
                            COMMUNITY MANAGEMENT
                        </p>

                        <h1>
                            Welcome Back,
                            <span>{moderatorName}</span>
                        </h1>

                        <p className="hero-description">
                            Every great recipe deserves a place at the table.
                            Review submissions, support creators and help
                            our cooking community grow.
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
                                Review Submissions
                                <span>→</span>
                            </button>

                            <button
                                className="hero-refresh"
                                type="button"
                                onClick={loadRecipes}
                                disabled={loading}
                            >
                                <span className="refresh-symbol">↻</span>
                                {loading ? 'Refreshing...' : 'Refresh Data'}
                            </button>
                        </div>
                    </div>

                    <div className="hero-side-content">
                        <div className="hero-collection-card">
                            <span className="collection-label">
                                COMMUNITY COLLECTION
                            </span>
                            <strong>{totalCount}</strong>
                            <span className="collection-caption">
                                Recipes in the portal
                            </span>
                            <div className="collection-divider"></div>
                            <span className="collection-trust">
                                Trusted Moderator
                            </span>
                        </div>
                    </div>
                </section>

                <section className="moderator-stats">
                    <button
                        type="button"
                        className="moderator-stat-card total-stat"
                        onClick={() => setFilter('All')}
                    >
                        <div className="stat-card-top">
                            <span className="stat-index">01</span>
                            <span className="stat-arrow">↗</span>
                        </div>
                        <span className="stat-label">TOTAL SUBMISSIONS</span>
                        <strong>{totalCount}</strong>
                        <p>All recipes in the collection</p>
                        <div className="stat-progress">
                            <span style={{ width: totalCount ? '100%' : '0%' }}></span>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="moderator-stat-card pending-stat"
                        onClick={() => setFilter('Pending')}
                    >
                        <div className="stat-card-top">
                            <span className="stat-index">02</span>
                            <span className="stat-arrow">↗</span>
                        </div>
                        <span className="stat-label">AWAITING REVIEW</span>
                        <strong>{pendingCount}</strong>
                        <p>Recipes needing your attention</p>
                        <div className="stat-progress">
                            <span style={{
                                width: `${totalCount ? pendingCount / totalCount * 100 : 0}%`
                            }}></span>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="moderator-stat-card approved-stat"
                        onClick={() => setFilter('Approved')}
                    >
                        <div className="stat-card-top">
                            <span className="stat-index">03</span>
                            <span className="stat-arrow">↗</span>
                        </div>
                        <span className="stat-label">APPROVED RECIPES</span>
                        <strong>{approvedCount}</strong>
                        <p>Successfully approved recipes</p>
                        <div className="stat-progress">
                            <span style={{
                                width: `${totalCount ? approvedCount / totalCount * 100 : 0}%`
                            }}></span>
                        </div>
                    </button>

                    <button
                        type="button"
                        className="moderator-stat-card rejected-stat"
                        onClick={() => setFilter('Rejected')}
                    >
                        <div className="stat-card-top">
                            <span className="stat-index">04</span>
                            <span className="stat-arrow">↗</span>
                        </div>
                        <span className="stat-label">REJECTED RECIPES</span>
                        <strong>{rejectedCount}</strong>
                        <p>Submissions not approved</p>
                        <div className="stat-progress">
                            <span style={{
                                width: `${totalCount ? rejectedCount / totalCount * 100 : 0}%`
                            }}></span>
                        </div>
                    </button>
                </section>

                <section className="moderator-overview">
                    <div className="overview-message">
                        <span className="overview-accent"></span>
                        <div>
                            <span className="overview-label">
                                MODERATION SUMMARY
                            </span>
                            <strong>Your moderation overview</strong>
                            <p>
                                {pendingCount > 0
                                    ? `You have ${pendingCount} recipes waiting for review. Help creators share their delicious recipes with the community!`
                                    : 'Wonderful! All submitted recipes have been reviewed. Keep encouraging your cooking community!'}
                            </p>
                        </div>
                    </div>

                    <div className="overview-completion">
                        <div className="completion-heading">
                            <span>Review completion</span>
                            <strong>{completionPercentage}%</strong>
                        </div>

                        <div className="completion-track">
                            <span style={{ width: `${completionPercentage}%` }}></span>
                        </div>

                        <small>
                            {readCount} of {totalCount} recipes reviewed
                        </small>
                    </div>
                </section>

                <section
                    className="moderator-recipes"
                    id="recipe-management"
                >
                    <div className="management-heading">
                        <div>
                            <span className="section-eyebrow">
                                YOUR COMMUNITY
                            </span>
                            <h2>Manage Recipes</h2>
                            <p>
                                Review, approve and manage community submissions.
                            </p>
                        </div>

                        <div className="management-total">
                            <span className="management-total-number">
                                {totalCount}
                            </span>
                            <span>Total Recipes</span>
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

                                return (
                                    <article
                                        className={`moderator-recipe-card ${status}-card`}
                                        key={`${recipe.isStatic ? 'static' : 'backend'}-${recipe.id}`}
                                    >
                                        <div className="recipe-food-image">
                                            <img
                                                src={getRecipeImage(recipe)}
                                                alt={recipe.name || 'Recipe'}
                                                loading="lazy"
                                                onError={e => {
                                                    if (heroRecipe?.image) {
                                                        e.currentTarget.src = heroRecipe.image;
                                                    }
                                                }}
                                            />

                                            <span className={`recipe-status ${status}`}>
                                                <span></span>
                                                {recipe.status || 'Pending'}
                                            </span>

                                            <span className="recipe-image-overlay">
                                                {recipe.isStatic
                                                    ? 'RECIPE LIBRARY'
                                                    : 'COMMUNITY RECIPE'}
                                            </span>
                                        </div>

                                        <div className="recipe-card-content">
                                            <span className="recipe-category">
                                                {recipe.category || 'General'}
                                            </span>

                                            <h3>{recipe.name}</h3>

                                            <p className="recipe-description">
                                                {recipe.description ||
                                                    'A delicious recipe from the cooking community.'}
                                            </p>
                                        </div>

                                        <div className="recipe-meta">
                                            <div className="recipe-meta-item">
                                                <span>CREATED BY</span>
                                                <strong>
                                                    {recipe.createdBy ||
                                                        recipe.submittedBy ||
                                                        'User'}
                                                </strong>
                                            </div>

                                            <div className="recipe-meta-item">
                                                <span>SUBMITTED ON</span>
                                                <strong>
                                                    {formatDate(recipe.submittedAt)}
                                                </strong>
                                            </div>
                                        </div>

                                        {recipe.status === 'Pending' && !recipe.isStatic && (
                                            <div className="moderator-actions">
                                                <button
                                                    type="button"
                                                    className="approve-btn"
                                                    onClick={() => approveRecipe(recipe.id)}
                                                >
                                                    Approve Recipe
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

                                        {recipe.status !== 'Pending' && (
                                            <div className="recipe-review-info">
                                                <span>
                                                    Reviewed by {recipe.reviewedBy || 'Moderator'}
                                                </span>
                                                <span>{formatDate(recipe.reviewedAt)}</span>
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}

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
                </section>

                <section className="moderation-history">
                    <div className="history-heading">
                        <div>
                            <span className="section-eyebrow">
                                YOUR DECISIONS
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
