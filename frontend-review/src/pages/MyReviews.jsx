
import './MyReviews.css';
import { useState, useEffect } from 'react';
import { recipes } from '../data/recipes';

import {
    getMyReviews,
    getRecipe,
    updateReview as updateBackendReview,
    deleteReview as deleteBackendReview,
    updateRating,
    createRating,
    updateStaticRating,
    createStaticRating
} from '../services/portalApi';

import reviewsHeroImage from '../assets/MyReviewsFood.jpg';

const STORAGE_KEY = 'my-reviews-data';
const API_BASE_URL = 'http://127.0.0.1:8000';

const defaultReviews = [
    {
        id: 1,
        recipeName: 'Vegetable Biryani',
        rating: 5,
        comment: 'Very tasty and easy to prepare!',
        reviewDate: '2026-11-11'
    },
    {
        id: 2,
        recipeName: 'Chocolate Cake',
        rating: 4,
        comment: 'The cake was delicious. I really enjoyed it.',
        reviewDate: '2026-11-10'
    },
    {
        id: 3,
        recipeName: 'Masala Dosa',
        rating: 3,
        comment: 'Good recipe, but the instructions could be clearer.',
        reviewDate: '2026-11-09'
    }
];

function loadReviews() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved === null) return defaultReviews;

        const parsed = JSON.parse(saved);

        return Array.isArray(parsed)
            ? parsed.filter(r => r && typeof r === 'object' && r.id !== undefined)
            : defaultReviews;
    } catch (error) {
        console.error('Unable to load reviews:', error);
        return defaultReviews;
    }
}

function findStaticRecipe(recipeId) {
    if (recipeId == null) return null;

    return recipes.find(recipe =>
        [recipe.id, recipe.recipe_id, recipe.slug].some(
            value => value != null && String(value) === String(recipeId)
        )
    );
}

// Keep frontend assets on the frontend.
// Convert only backend upload paths into backend URLs.
function normalizeImageUrl(image) {
    if (!image || typeof image !== 'string') return '';

    const trimmedImage = image.trim();

    if (!trimmedImage) return '';

    if (
        trimmedImage.startsWith('http://') ||
        trimmedImage.startsWith('https://') ||
        trimmedImage.startsWith('data:')
    ) {
        return trimmedImage;
    }

    // Vite/frontend assets must NOT be sent to FastAPI.
    if (
        trimmedImage.startsWith('/src/assets/') ||
        trimmedImage.startsWith('/assets/')
    ) {
        return trimmedImage;
    }

    // Backend uploaded images.
    if (trimmedImage.startsWith('/uploads/')) {
        return `${API_BASE_URL}${trimmedImage}`;
    }

    if (trimmedImage.startsWith('/')) {
        return trimmedImage;
    }

    return trimmedImage;
}

function getRecipeImageFromResponse(response) {
    if (!response) return '';

    const recipe = response.recipe || response.data || response;

    return normalizeImageUrl(
        recipe.image_url ||
        recipe.image ||
        recipe.imageUrl ||
        recipe.photo_url ||
        recipe.photo ||
        recipe.thumbnail_url ||
        recipe.thumbnail ||
        response.image_url ||
        response.image ||
        ''
    );
}

// Normalize backend review data without mixing database and static images.
function normalizeBackendReview(review) {
    const isDatabaseRecipe =
        review.recipe_id !== null && review.recipe_id !== undefined;

    const recipeId = isDatabaseRecipe
        ? review.recipe_id
        : review.static_recipe_id;

    const matchedRecipe = isDatabaseRecipe
        ? null
        : findStaticRecipe(review.static_recipe_id);

    const backendImage = normalizeImageUrl(
        review.recipe_image ||
        review.recipe_image_url ||
        review.image_url ||
        review.recipe?.image_url ||
        review.recipe?.image ||
        ''
    );

    return {
        id: `backend-${review.id}`,
        backendId: review.id,
        isBackendReview: true,
        isDatabaseRecipe,
        recipeId,
        staticRecipeId: review.static_recipe_id,

        recipeName:
            review.recipeName ||
            review.recipe_name ||
            review.recipe?.title ||
            review.recipe?.name ||
            matchedRecipe?.name ||
            matchedRecipe?.title ||
            'Untitled Recipe',

        // Static reviews may use their matching static asset.
        // Database reviews must use their own backend image.
        recipeImage: backendImage || (
            !isDatabaseRecipe ? matchedRecipe?.image || '' : ''
        ),

        rating: Number(review.rating) || 0,
        comment: review.comment || '',
        status: review.status,
        createdAt: review.created_at,
        reviewDate: review.created_at
    };
}

// Load images only for database recipes.
async function enrichBackendReviews(response) {
    const backendReviews = response
        .filter(r => r.status !== 'deleted')
        .map(normalizeBackendReview);

    const recipeIds = [
        ...new Set(
            backendReviews
                .filter(review =>
                    review.isDatabaseRecipe &&
                    review.recipeId != null &&
                    !review.recipeImage
                )
                .map(review => String(review.recipeId))
        )
    ];

    const imageResults = await Promise.all(
        recipeIds.map(async id => {
            try {
                const recipe = await getRecipe(id);

                return {
                    id,
                    image: getRecipeImageFromResponse(recipe)
                };
            } catch (error) {
                console.error(
                    `Unable to load image for database recipe ${id}:`,
                    error
                );

                return { id, image: '' };
            }
        })
    );

    const imageMap = new Map(
        imageResults.map(item => [item.id, item.image])
    );

    return backendReviews.map(review => ({
        ...review,
        recipeImage:
            review.recipeImage ||
            (review.isDatabaseRecipe
                ? imageMap.get(String(review.recipeId)) || ''
                : '')
    }));
}

// Get the correct image based on recipe type.
function getReviewImage(review) {
    if (review.isDatabaseRecipe) {
        return (
            normalizeImageUrl(review.recipeImage) ||
            normalizeImageUrl(review.image) ||
            normalizeImageUrl(review.imageUrl) ||
            normalizeImageUrl(review.recipeImageUrl) ||
            normalizeImageUrl(review.recipe?.image) ||
            normalizeImageUrl(review.recipe?.image_url) ||
            ''
        );
    }

    const matchedRecipe =
        findStaticRecipe(review.staticRecipeId) ||
        findStaticRecipe(review.recipeId) ||
        recipes.find(recipe =>
            recipe.name?.trim().toLowerCase() ===
            String(review.recipeName || '').trim().toLowerCase()
        );

    return (
        normalizeImageUrl(review.recipeImage) ||
        normalizeImageUrl(review.image) ||
        normalizeImageUrl(review.imageUrl) ||
        normalizeImageUrl(review.recipeImageUrl) ||
        normalizeImageUrl(review.recipe?.image) ||
        normalizeImageUrl(review.recipe?.image_url) ||
        matchedRecipe?.image ||
        ''
    );
}

function getReviewDate(review) {
    const date = review.reviewDate || review.createdAt || review.date;

    if (!date) return 'Date not available';

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return String(date);

    return parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

// Use separate localStorage keys for database and static recipes.
function updateRecipeReview(review, action) {
    if (review.recipeId == null) return;

    const key = review.isDatabaseRecipe
        ? `recipe-reviews-db-${review.recipeId}`
        : `recipe-reviews-static-${review.recipeId}`;

    try {
        const saved = JSON.parse(localStorage.getItem(key) || '[]');

        if (!Array.isArray(saved)) return;

        const updated = action === 'update'
            ? saved.map(item =>
                String(item.id) === String(review.id)
                    ? {
                        ...item,
                        rating: review.rating,
                        comment: review.comment
                    }
                    : item
            )
            : saved.filter(item => String(item.id) !== String(review.id));

        localStorage.setItem(key, JSON.stringify(updated));
    } catch (error) {
        console.error('Unable to update recipe review:', error);
    }
}

function MyReviews() {
    const [reviews, setReviews] = useState(loadReviews);
    const [filter, setFilter] = useState('All');
    const [editingReview, setEditingReview] = useState(null);
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let active = true;

        async function refreshReviews() {
            try {
                const response = await getMyReviews();

                if (!active || !Array.isArray(response)) return;

                const backendReviews = await enrichBackendReviews(response);

                if (!active) return;

                const localReviews = loadReviews()
                    .filter(r => !r.isBackendReview);

                setReviews([...backendReviews, ...localReviews]);
            } catch (error) {
                console.error('Unable to load backend reviews:', error);
            }
        }

        refreshReviews();

        window.addEventListener('my-reviews-updated', refreshReviews);
        window.addEventListener('storage', refreshReviews);

        return () => {
            active = false;
            window.removeEventListener('my-reviews-updated', refreshReviews);
            window.removeEventListener('storage', refreshReviews);
        };
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
        } catch (error) {
            console.error('Unable to save reviews:', error);
        }
    }, [reviews]);

    const filteredReviews = reviews.filter(review =>
        filter === 'All' || Number(review.rating) === Number(filter)
    );

    const averageRating = reviews.length
        ? (
            reviews.reduce(
                (sum, r) => sum + (Number(r.rating) || 0), 0
            ) / reviews.length
        ).toFixed(1)
        : '0.0';

    const positiveReviews = reviews.filter(
        r => Number(r.rating) >= 4
    ).length;

    const editedReviews = reviews.filter(
        r => r.updatedAt || r.editedAt
    ).length;

    const thisMonthReviews = reviews.filter(r => {
        const date = new Date(r.reviewDate || r.createdAt || r.date);
        const now = new Date();

        return !Number.isNaN(date.getTime()) &&
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear();
    }).length;

    const topRated = reviews.filter(
        r => Number(r.rating) === 5
    ).length;

    const statistics = [
        {
            icon: '👥',
            number: reviews.length,
            title: 'Total Reviews',
            sub: 'All your reviews'
        },
        {
            icon: '★',
            number: averageRating,
            title: 'Average Rating',
            sub: 'Overall rating'
        },
        {
            icon: '♥',
            number: positiveReviews,
            title: 'Positive Reviews',
            sub: '4 & 5 star reviews'
        },
        {
            icon: '✎',
            number: editedReviews,
            title: 'Edited Reviews',
            sub: 'Reviews updated'
        },
        {
            icon: '▦',
            number: thisMonthReviews,
            title: 'This Month',
            sub: 'Reviews added'
        },
        {
            icon: '🏆',
            number: topRated,
            title: 'Top Rated',
            sub: '5 star reviews'
        }
    ];

    const ratingDistribution = [5, 4, 3, 2, 1].map(star => {
        const count = reviews.filter(
            r => Number(r.rating) === star
        ).length;

        return {
            star,
            count,
            percentage: reviews.length
                ? Math.round((count / reviews.length) * 100)
                : 0
        };
    });

    const filterOptions = [
        { label: 'All Reviews', value: 'All' },
        { label: '5 Stars', value: '5' },
        { label: '4 Stars', value: '4' },
        { label: '3 Stars', value: '3' },
        { label: '2 Stars', value: '2' },
        { label: '1 Star', value: '1' }
    ];

    function editReview(review) {
        setEditingReview({ ...review });
        setMessage('');
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setEditingReview(previous => ({
            ...previous,
            [name]: name === 'rating' ? Number(value) : value
        }));
    }

    async function saveReview(event) {
        event.preventDefault();

        if (!editingReview.comment?.trim()) {
            setMessage('Please enter your review.');
            return;
        }

        if (editingReview.comment.trim().length < 2) {
            setMessage('Review must contain at least 2 characters.');
            return;
        }

        const updatedReview = {
            ...editingReview,
            comment: editingReview.comment.trim(),
            updatedAt: new Date().toISOString()
        };

        setSaving(true);
        setMessage('');

        try {
            if (updatedReview.isBackendReview) {
                await updateBackendReview(
                    updatedReview.backendId,
                    updatedReview.comment
                );

                const score = Number(updatedReview.rating);

                if (
                    updatedReview.recipeId != null &&
                    score >= 1 && score <= 5
                ) {
                    try {
                        if (updatedReview.isDatabaseRecipe) {
                            await updateRating(updatedReview.recipeId, score);
                        } else {
                            await updateStaticRating(updatedReview.recipeId, score);
                        }
                    } catch {
                        if (updatedReview.isDatabaseRecipe) {
                            await createRating(updatedReview.recipeId, score);
                        } else {
                            await createStaticRating(updatedReview.recipeId, score);
                        }
                    }
                }
            } else {
                updateRecipeReview(updatedReview, 'update');
            }

            setReviews(previous =>
                previous.map(r =>
                    String(r.id) === String(updatedReview.id)
                        ? updatedReview
                        : r
                )
            );

            setEditingReview(null);
            setMessage('Review updated successfully!');
        } catch (error) {
            console.error(error);
            setMessage(error?.message || 'Unable to update review.');
        } finally {
            setSaving(false);
        }
    }

    async function deleteReview(id) {
        if (!window.confirm('Are you sure you want to delete this review?')) {
            return;
        }

        const review = reviews.find(
            r => String(r.id) === String(id)
        );

        if (!review) return;

        try {
            if (review.isBackendReview) {
                await deleteBackendReview(review.backendId);
            } else {
                updateRecipeReview(review, 'delete');
            }

            setReviews(previous =>
                previous.filter(r => String(r.id) !== String(id))
            );

            if (String(editingReview?.id) === String(id)) {
                setEditingReview(null);
            }

            setMessage('Review deleted successfully!');
        } catch (error) {
            console.error(error);
            setMessage(error?.message || 'Unable to delete review.');
        }
    }

    return (
        <main className="my-reviews-page">
            <section
                className="my-reviews-hero"
                style={{
                    backgroundImage: `linear-gradient(90deg, rgba(110, 38, 4, .96) 0%, rgba(173, 64, 5, .82) 42%, rgba(238, 94, 12, .08) 100%), url(${reviewsHeroImage})`
                }}
            >
                <div className="reviews-hero-content">
                    <span className="reviews-hero-label">
                        <span aria-hidden="true">★</span> YOUR FOOD EXPERIENCES
                    </span>
                    <h1>My Reviews</h1>
                    <p>
                        Track your ratings, manage your feedback and explore
                        all your recipe experiences.
                    </p>
                    <span className="hero-orange-line" />
                </div>
            </section>

            {message && (
                <div className="my-reviews-message" role="status">
                    <span>{message}</span>
                    <button type="button" onClick={() => setMessage('')}>
                        Close ✕
                    </button>
                </div>
            )}

            <section className="reviews-overview">
                <div className="reviews-section-heading">
                    <div>
                        <span className="reviews-section-label">OVERVIEW</span>
                        <h2>My Recipe Performance</h2>
                        <p>A complete overview of your recipe feedback.</p>
                    </div>
                </div>

                <div className="reviews-stat-grid">
                    {statistics.map((stat, index) => (
                        <article className="review-stat-card" key={index}>
                            <div className="review-stat-icon" aria-hidden="true">
                                {stat.icon}
                            </div>
                            <div className="review-stat-info">
                                <strong>{stat.number}</strong>
                                <h4>{stat.title}</h4>
                                <p>{stat.sub}</p>
                            </div>
                        </article>
                    ))}
                </div>

                <div className="reviews-analytics-grid">
                    <article className="review-analytics-panel">
                        <div className="analytics-panel-heading">
                            <div>
                                <span className="reviews-section-label">RATING ANALYSIS</span>
                                <h2>Your Rating Distribution</h2>
                                <p>See how you rated your recipes.</p>
                            </div>
                            <div className="analytics-total">
                                <strong>{reviews.length}</strong>
                                <span>Total Reviews</span>
                            </div>
                        </div>

                        <div className="rating-distribution">
                            {ratingDistribution.map(item => (
                                <div className="rating-bar-row" key={item.star}>
                                    <span className="rating-bar-label">
                                        {item.star} <span aria-hidden="true">★</span>
                                    </span>
                                    <div className="rating-bar-track">
                                        <div
                                            className="rating-bar-fill"
                                            style={{ width: `${item.percentage}%` }}
                                        />
                                    </div>
                                    <strong>{item.count}</strong>
                                    <span className="rating-percentage">
                                        {item.percentage}%
                                    </span>
                                </div>
                            ))}
                        </div>
                    </article>

                    <article className="review-analytics-panel">
                        <div className="analytics-panel-heading">
                            <div>
                                <span className="reviews-section-label">COMMUNITY FEEDBACK</span>
                                <h2>Your Review Highlights</h2>
                                <p>A quick look at your feedback activity.</p>
                            </div>
                            <div className="analytics-total">
                                <strong>{averageRating}</strong>
                                <span>Average Rating</span>
                            </div>
                        </div>

                        <div className="review-highlight-list">
                            <div className="review-highlight-item">
                                <span className="highlight-icon" aria-hidden="true">🏆</span>
                                <strong>{topRated}</strong>
                                <h3>Top Rated Reviews</h3>
                                <p>Recipes you rated five stars</p>
                            </div>
                            <div className="review-highlight-item">
                                <span className="highlight-icon" aria-hidden="true">♥</span>
                                <strong>{positiveReviews}</strong>
                                <h3>Positive Experiences</h3>
                                <p>Recipes rated four stars or more</p>
                            </div>
                            <div className="review-highlight-item">
                                <span className="highlight-icon" aria-hidden="true">✎</span>
                                <strong>{editedReviews}</strong>
                                <h3>Updated Feedback</h3>
                                <p>Reviews you have edited</p>
                            </div>
                        </div>
                    </article>
                </div>
            </section>

            <section className="reviews-collection">
                <div className="reviews-collection-heading">
                    <div>
                        <span className="reviews-section-label">YOUR COLLECTION</span>
                        <h2>All Your Reviews</h2>
                        <p>Manage your ratings and thoughts about the recipes you have tried.</p>
                    </div>
                    <div className="collection-count">
                        <strong>{filteredReviews.length}</strong>
                        <span>Showing Reviews</span>
                    </div>
                </div>

                <div className="reviews-filter-tabs">
                    {filterOptions.map(option => (
                        <button
                            type="button"
                            key={option.value}
                            className={`review-filter-btn ${filter === option.value ? 'active' : ''}`}
                            onClick={() => setFilter(option.value)}
                        >
                            <span aria-hidden="true">
                                {option.value === 'All' ? '▦' : '★'}
                            </span>
                            {option.label}
                        </button>
                    ))}
                </div>

                {editingReview && (
                    <form className="edit-review-form" onSubmit={saveReview}>
                        <div className="edit-review-heading">
                            <div>
                                <span className="reviews-section-label">UPDATE YOUR EXPERIENCE</span>
                                <h2>Edit Your Review</h2>
                                <p>Update your rating and share your thoughts.</p>
                            </div>
                            <button
                                type="button"
                                className="close-edit-btn"
                                onClick={() => setEditingReview(null)}
                            >
                                ✕ Close
                            </button>
                        </div>

                        <div className="edit-review-fields">
                            <div className="edit-review-field">
                                <label htmlFor="edit-recipe-name">Recipe Name</label>
                                <input
                                    id="edit-recipe-name"
                                    value={editingReview.recipeName || ''}
                                    disabled
                                />
                            </div>
                            <div className="edit-review-field">
                                <label htmlFor="edit-review-rating">Rating</label>
                                <select
                                    id="edit-review-rating"
                                    name="rating"
                                    value={editingReview.rating || 5}
                                    onChange={handleChange}
                                >
                                    {[5, 4, 3, 2, 1].map(n => (
                                        <option value={n} key={n}>{n} Stars</option>
                                    ))}
                                </select>
                            </div>
                            <div className="edit-review-field edit-review-full">
                                <label htmlFor="edit-review-comment">Your Review</label>
                                <textarea
                                    id="edit-review-comment"
                                    name="comment"
                                    value={editingReview.comment || ''}
                                    onChange={handleChange}
                                    rows="5"
                                    placeholder="Write your review..."
                                />
                            </div>
                        </div>

                        <div className="review-form-actions">
                            <button type="submit" className="review-save-btn" disabled={saving}>
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button
                                type="button"
                                className="review-cancel-btn"
                                onClick={() => setEditingReview(null)}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                )}

                {filteredReviews.length === 0 ? (
                    <div className="no-reviews">
                        <div className="empty-review-line" />
                        <h2>{reviews.length === 0 ? 'No Reviews Yet' : 'No Reviews Found'}</h2>
                        <p>
                            {reviews.length === 0
                                ? 'Start reviewing your favourite recipes and share your thoughts.'
                                : 'No reviews are available for this rating.'}
                        </p>
                        {reviews.length > 0 && (
                            <button type="button" onClick={() => setFilter('All')}>
                                Show All Reviews
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="reviews-card-grid">
                        {filteredReviews.map((review, index) => {
                            const rating = Math.min(5, Math.max(0, Number(review.rating) || 0));
                            const image = getReviewImage(review);

                            return (
                                <article className="my-review-card" key={review.id}>
                                    <div className="review-recipe-image">
                                        {image ? (
                                            <img
                                                src={image}
                                                alt={review.recipeName || 'Recipe'}
                                                onError={event => {
                                                    console.error(
                                                        'Review image failed to load:',
                                                        image
                                                    );
                                                    event.currentTarget.style.display = 'none';
                                                }}
                                            />
                                        ) : (
                                            <div className="review-image-placeholder">
                                                Recipe Image
                                            </div>
                                        )}
                                        <span className="review-image-label">RECIPE REVIEW</span>
                                    </div>

                                    <div className="review-card-content">
                                        <div className="review-card-top">
                                            <span className="review-category">RECIPE REVIEW</span>
                                            <span className="review-number">
                                                REVIEW {String(index + 1).padStart(2, '0')}
                                            </span>
                                        </div>

                                        <h3>{review.recipeName || 'Untitled Recipe'}</h3>

                                        <div className="review-rating-row">
                                            <span
                                                className="review-stars"
                                                aria-label={`${rating} out of 5 stars`}
                                            >
                                                {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
                                            </span>
                                            <span className="rating-number">
                                                {rating.toFixed(1)} / 5
                                            </span>
                                        </div>

                                        <p className="review-comment">
                                            {review.comment || 'No comment added.'}
                                        </p>

                                        <div className="review-card-bottom">
                                            <div className="review-date">
                                                <span aria-hidden="true">▦</span>
                                                Reviewed on: {getReviewDate(review)}
                                            </div>
                                            <div className="my-review-actions">
                                                <button
                                                    type="button"
                                                    className="edit-review-btn"
                                                    onClick={() => editReview(review)}
                                                >
                                                    <span aria-hidden="true">✎</span> Edit Review
                                                </button>
                                                <button
                                                    type="button"
                                                    className="delete-review-btn"
                                                    onClick={() => deleteReview(review.id)}
                                                >
                                                    <span aria-hidden="true">♜</span> Delete Review
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            <section className="reviews-bottom-message">
                <div className="footer-decoration" aria-hidden="true">♡</div>
                <div>
                    <h3>Your Feedback Makes a Difference</h3>
                    <p>
                        Keep cooking, keep reviewing! Your feedback helps others
                        discover great recipes.
                    </p>
                </div>
            </section>
        </main>
    );
}

export default MyReviews;
