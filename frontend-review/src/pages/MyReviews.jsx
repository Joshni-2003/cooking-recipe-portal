
import './MyReviews.css';
import { useState, useEffect } from 'react';
import { recipes } from '../data/recipes';

import {
    getMyReviews,
    updateReview as updateBackendReview,
    deleteReview as deleteBackendReview,
    updateRating,
    createRating,
    updateStaticRating,
    createStaticRating
} from '../services/portalApi';

import reviewsHeroImage from '../assets/MyReviewsFood.jpg';

const STORAGE_KEY = 'my-reviews-data';

const defaultReviews = [
    {
        id: 1,
        recipeName: 'Vegetable Biryani',
        rating: 5,
        comment: 'Very tasty and easy to prepare!'
    },
    {
        id: 2,
        recipeName: 'Chocolate Cake',
        rating: 4,
        comment: 'The cake was delicious. I really enjoyed it.'
    },
    {
        id: 3,
        recipeName: 'Masala Dosa',
        rating: 3,
        comment: 'Good recipe, but the instructions could be clearer.'
    }
];

function loadReviews() {
    try {
        const savedReviews = localStorage.getItem(STORAGE_KEY);

        if (savedReviews === null) return defaultReviews;

        const parsedReviews = JSON.parse(savedReviews);

        return Array.isArray(parsedReviews)
            ? parsedReviews.filter(
                review =>
                    review &&
                    typeof review === 'object' &&
                    review.id !== undefined
            )
            : defaultReviews;
    } catch (error) {
        console.error('Unable to load reviews:', error);
        return defaultReviews;
    }
}

function findStaticRecipe(recipeId) {
    if (recipeId === undefined || recipeId === null) return null;

    return recipes.find(recipe =>
        [recipe.id, recipe.recipe_id, recipe.slug].some(
            value =>
                value !== undefined &&
                value !== null &&
                String(value) === String(recipeId)
        )
    );
}

function normalizeBackendReview(review) {
    const isDatabaseRecipe =
        review.recipe_id !== null &&
        review.recipe_id !== undefined;

    const recipeId = isDatabaseRecipe
        ? review.recipe_id
        : review.static_recipe_id;

    const matchedRecipe = isDatabaseRecipe
        ? null
        : findStaticRecipe(review.static_recipe_id);

    return {
        id: `backend-${review.id}`,
        backendId: review.id,
        isBackendReview: true,
        isDatabaseRecipe,
        recipeId,
        staticRecipeId: review.static_recipe_id,
        recipeName:
            review.recipeName ||
            matchedRecipe?.name ||
            matchedRecipe?.title ||
            'Untitled Recipe',
        recipeImage: matchedRecipe?.image || '',
        rating: Number(review.rating) || 0,
        comment: review.comment || '',
        status: review.status,
        createdAt: review.created_at,
        reviewDate: review.created_at
    };
}

function getReviewImage(review) {
    const matchedRecipe =
        findStaticRecipe(review.staticRecipeId) ||
        recipes.find(
            recipe =>
                recipe.name?.trim().toLowerCase() ===
                String(review.recipeName || '').trim().toLowerCase()
        );

    return (
        review.recipeImage ||
        review.image ||
        review.imageUrl ||
        review.recipeImageUrl ||
        review.recipe?.image ||
        review.recipe?.imageUrl ||
        matchedRecipe?.image ||
        ''
    );
}

function getReviewDate(review) {
    const date = review.reviewDate || review.createdAt || review.date;

    if (!date) return 'Date not available';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return String(date);
    }

    return parsedDate.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function updateRecipeReview(review, action) {
    if (
        review.recipeId === undefined ||
        review.recipeId === null
    ) return;

    const recipeStorageKey = `recipe-reviews-${review.recipeId}`;

    try {
        const savedReviews = JSON.parse(
            localStorage.getItem(recipeStorageKey) || '[]'
        );

        if (!Array.isArray(savedReviews)) return;

        let updatedReviews;

        if (action === 'update') {
            updatedReviews = savedReviews.map(item =>
                String(item.id) === String(review.id)
                    ? {
                        ...item,
                        rating: review.rating,
                        comment: review.comment
                    }
                    : item
            );
        } else {
            updatedReviews = savedReviews.filter(
                item => String(item.id) !== String(review.id)
            );
        }

        localStorage.setItem(
            recipeStorageKey,
            JSON.stringify(updatedReviews)
        );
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

        async function loadBackendReviews() {
            try {
                const response = await getMyReviews();

                if (!active || !Array.isArray(response)) return;

                const backendReviews = response
                    .filter(review => review.status !== 'deleted')
                    .map(normalizeBackendReview);

                const localReviews = loadReviews().filter(
                    review => !review.isBackendReview
                );

                setReviews([
                    ...backendReviews,
                    ...localReviews
                ]);
            } catch (error) {
                console.error('Unable to load backend reviews:', error);
            }
        }

        loadBackendReviews();

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(reviews)
            );
        } catch (error) {
            console.error('Unable to save reviews:', error);
        }
    }, [reviews]);

    useEffect(() => {
        let active = true;

        async function refreshReviews() {
            try {
                const response = await getMyReviews();

                if (!active || !Array.isArray(response)) return;

                const backendReviews = response
                    .filter(review => review.status !== 'deleted')
                    .map(normalizeBackendReview);

                const localReviews = loadReviews().filter(
                    review => !review.isBackendReview
                );

                setReviews([
                    ...backendReviews,
                    ...localReviews
                ]);
            } catch (error) {
                console.error('Unable to refresh reviews:', error);
            }
        }

        window.addEventListener('my-reviews-updated', refreshReviews);
        window.addEventListener('storage', refreshReviews);

        return () => {
            active = false;
            window.removeEventListener('my-reviews-updated', refreshReviews);
            window.removeEventListener('storage', refreshReviews);
        };
    }, []);

    const filteredReviews = reviews.filter(review => {
        if (filter === 'All') return true;
        return Number(review.rating) === Number(filter);
    });

    function editReview(review) {
        setEditingReview({ ...review });
        setMessage('');
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setEditingReview(previousReview => ({
            ...previousReview,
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
            comment: editingReview.comment.trim()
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
                    updatedReview.recipeId !== undefined &&
                    updatedReview.recipeId !== null &&
                    score >= 1 &&
                    score <= 5
                ) {
                    try {
                        if (updatedReview.isDatabaseRecipe) {
                            await updateRating(
                                updatedReview.recipeId,
                                score
                            );
                        } else {
                            await updateStaticRating(
                                updatedReview.recipeId,
                                score
                            );
                        }
                    } catch (ratingError) {
                        if (updatedReview.isDatabaseRecipe) {
                            await createRating(
                                updatedReview.recipeId,
                                score
                            );
                        } else {
                            await createStaticRating(
                                updatedReview.recipeId,
                                score
                            );
                        }
                    }
                }
            } else {
                updateRecipeReview(updatedReview, 'update');
            }

            setReviews(previousReviews =>
                previousReviews.map(review =>
                    String(review.id) === String(updatedReview.id)
                        ? updatedReview
                        : review
                )
            );

            setEditingReview(null);
            setMessage('Review updated successfully!');
        } catch (error) {
            console.error('Unable to update review:', error);
            setMessage(
                error?.message ||
                'Unable to update review. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    }

    async function deleteReview(id) {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this review?'
        );

        if (!confirmDelete) return;

        const reviewToDelete = reviews.find(
            review => String(review.id) === String(id)
        );

        if (!reviewToDelete) return;

        try {
            if (reviewToDelete.isBackendReview) {
                await deleteBackendReview(reviewToDelete.backendId);
            } else {
                updateRecipeReview(reviewToDelete, 'delete');
            }

            setReviews(previousReviews =>
                previousReviews.filter(
                    review => String(review.id) !== String(id)
                )
            );

            if (String(editingReview?.id) === String(id)) {
                setEditingReview(null);
            }

            setMessage('Review deleted successfully!');
        } catch (error) {
            console.error('Unable to delete review:', error);
            setMessage(
                error?.message ||
                'Unable to delete review. Please try again.'
            );
        }
    }

    const filterOptions = [
        { label: 'All Reviews', value: 'All' },
        { label: '5 Stars', value: '5' },
        { label: '4 Stars', value: '4' },
        { label: '3 Stars', value: '3' },
        { label: '2 Stars', value: '2' },
        { label: '1 Star', value: '1' }
    ];

    return (
        <main className="my-reviews-page">

            <section
                className="my-reviews-hero"
                style={{
                    backgroundImage: `linear-gradient(90deg, rgba(91, 35, 9, 0.92), rgba(170, 66, 13, 0.72), rgba(238, 94, 12, 0.18)), url(${reviewsHeroImage})`
                }}
            >
                <div className="reviews-hero-content">
                    <span className="reviews-hero-label">
                        YOUR FOOD EXPERIENCES
                    </span>

                    <h1>My Reviews</h1>

                    <p>
                        Every recipe has a story. See and manage
                        all the recipes you have reviewed.
                    </p>
                </div>
            </section>

            {message && (
                <div className="my-reviews-message" role="status">
                    <span>{message}</span>
                    <button
                        type="button"
                        onClick={() => setMessage('')}
                        aria-label="Close message"
                    >
                        Close
                    </button>
                </div>
            )}

            <section className="reviews-summary">
                <div className="reviews-summary-content">
                    <span className="reviews-section-label">
                        YOUR COLLECTION
                    </span>

                    <h2>Your Recipe Experiences</h2>

                    <p>
                        Manage your feedback and see the recipes
                        you have reviewed.
                    </p>
                </div>

                <div className="reviews-total-box">
                    <span className="reviews-total-number">
                        {reviews.length}
                    </span>

                    <span className="reviews-total-label">
                        {reviews.length === 1 ? 'Review' : 'Reviews'}
                    </span>
                </div>
            </section>

            <section className="reviews-filter-section">
                <div className="reviews-filter-heading">
                    <div>
                        <span className="reviews-section-label">
                            FILTER YOUR FEEDBACK
                        </span>

                        <h2>My Recipe Reviews</h2>
                    </div>

                    <span className="review-count">
                        {filteredReviews.length} Showing
                    </span>
                </div>

                <div className="reviews-filter-tabs">
                    {filterOptions.map(option => (
                        <button
                            type="button"
                            key={option.value}
                            className={`review-filter-btn ${
                                filter === option.value ? 'active' : ''
                            }`}
                            onClick={() => setFilter(option.value)}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </section>

            {editingReview && (
                <form
                    className="edit-review-form"
                    onSubmit={saveReview}
                >
                    <div className="edit-review-heading">
                        <div>
                            <span className="reviews-section-label">
                                UPDATE YOUR EXPERIENCE
                            </span>

                            <h2>Edit Your Review</h2>

                            <p>
                                Update your rating and share your thoughts.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="close-edit-btn"
                            onClick={() => setEditingReview(null)}
                            aria-label="Close edit form"
                        >
                            Close
                        </button>
                    </div>

                    <div className="edit-review-fields">
                        <div className="edit-review-field">
                            <label htmlFor="edit-recipe-name">
                                Recipe Name
                            </label>

                            <input
                                id="edit-recipe-name"
                                type="text"
                                value={editingReview.recipeName || ''}
                                disabled
                            />
                        </div>

                        <div className="edit-review-field">
                            <label htmlFor="edit-review-rating">
                                Rating
                            </label>

                            <select
                                id="edit-review-rating"
                                name="rating"
                                value={editingReview.rating || 5}
                                onChange={handleChange}
                            >
                                <option value="5">5 Stars</option>
                                <option value="4">4 Stars</option>
                                <option value="3">3 Stars</option>
                                <option value="2">2 Stars</option>
                                <option value="1">1 Star</option>
                            </select>
                        </div>

                        <div className="edit-review-field edit-review-full">
                            <label htmlFor="edit-review-comment">
                                Your Review
                            </label>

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
                        <button
                            type="submit"
                            className="review-save-btn"
                            disabled={saving}
                        >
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

            <section className="my-reviews-list">
                <div className="reviews-list-heading">
                    <span className="reviews-section-label">
                        YOUR FEEDBACK
                    </span>

                    <h2>All Your Reviews</h2>

                    <p>
                        Your ratings and thoughts about the recipes you have tried.
                    </p>
                </div>

                {filteredReviews.length === 0 ? (
                    <div className="no-reviews">
                        <div className="empty-review-line" />

                        <h2>
                            {reviews.length === 0
                                ? 'No Reviews Yet'
                                : 'No Reviews Found'}
                        </h2>

                        <p>
                            {reviews.length === 0
                                ? 'Start reviewing your favourite recipes and share your thoughts.'
                                : 'No reviews are available for this rating.'}
                        </p>

                        {reviews.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setFilter('All')}
                            >
                                Show All Reviews
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="reviews-card-grid">
                        {filteredReviews.map((review, index) => {
                            const safeRating = Math.min(
                                5,
                                Math.max(0, Number(review.rating) || 0)
                            );

                            const image = getReviewImage(review);

                            return (
                                <article
                                    className="my-review-card"
                                    key={review.id}
                                >
                                    <div className="review-recipe-image">
                                        {image ? (
                                            <img
                                                src={image}
                                                alt={review.recipeName || 'Recipe'}
                                                onError={event => {
                                                    event.currentTarget.style.display = 'none';
                                                }}
                                            />
                                        ) : (
                                            <div className="review-image-placeholder">
                                                Recipe Image
                                            </div>
                                        )}

                                        <span className="review-image-label">
                                            RECIPE REVIEW
                                        </span>
                                    </div>

                                    <div className="review-card-content">
                                        <div className="review-card-top">
                                            <span className="review-category">
                                                RECIPE REVIEW
                                            </span>

                                            <span className="review-number">
                                                REVIEW {index + 1}
                                            </span>
                                        </div>

                                        <h3>
                                            {review.recipeName || 'Untitled Recipe'}
                                        </h3>

                                        <div className="review-rating-row">
                                            <span
                                                className="review-stars"
                                                aria-label={`${safeRating} out of 5 stars`}
                                            >
                                                {'★'.repeat(safeRating)}
                                                {'☆'.repeat(5 - safeRating)}
                                            </span>

                                            <span className="rating-number">
                                                {safeRating.toFixed(1)} / 5
                                            </span>
                                        </div>

                                        <p className="review-comment">
                                            {review.comment || 'No comment added.'}
                                        </p>

                                        <div className="review-date">
                                            Reviewed on: {getReviewDate(review)}
                                        </div>

                                        <div className="my-review-actions">
                                            <button
                                                type="button"
                                                className="edit-review-btn"
                                                onClick={() => editReview(review)}
                                            >
                                                Edit Review
                                            </button>

                                            <button
                                                type="button"
                                                className="delete-review-btn"
                                                onClick={() => deleteReview(review.id)}
                                            >
                                                Delete Review
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            {reviews.length > 0 && (
                <div className="reviews-bottom-message">
                    <h3>Your Feedback Makes a Difference</h3>

                    <p>
                        Keep cooking, keep reviewing! Your feedback
                        helps others discover great recipes.
                    </p>
                </div>
            )}
        </main>
    );
}

export default MyReviews;
