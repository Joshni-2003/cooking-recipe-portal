
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    getMyRecipes,
    getCategories,
    updateRecipe,
    deleteRecipe as deleteRecipeApi,
    submitRecipe as submitRecipeApi
} from '../services/portalApi';

import { recipes as staticRecipes } from '../data/recipes';

import './MyDrafts.css';

import brownieImage from '../assets/ChocolateCake.jpg';
import friedRiceImage from '../assets/FriedRice.jpg';
import mangoImage from '../assets/MangoLassi.jpg';
import draftsHeroImage from '../assets/Biryani.jpg';

const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '');

const defaultDrafts = [
    {
        id: 'local-1',
        name: 'Chocolate Brownie',
        category: 'Dessert',
        description: 'A delicious homemade chocolate brownie.',
        ingredients: 'Chocolate, flour, sugar, butter, eggs',
        steps: 'Mix all ingredients. Pour into a baking tray and bake until ready.',
        image: brownieImage,
        prep_time_minutes: 15,
        cook_time_minutes: 30,
        servings: 4,
        difficulty: 'easy',
        isLocal: true,
        status: 'draft'
    },
    {
        id: 'local-2',
        name: 'Vegetable Fried Rice',
        category: 'Chinese',
        description: 'Healthy vegetable fried rice.',
        ingredients: 'Rice, carrots, beans, capsicum, soy sauce',
        steps: 'Cook rice and saute vegetables. Mix everything together.',
        image: friedRiceImage,
        prep_time_minutes: 15,
        cook_time_minutes: 20,
        servings: 2,
        difficulty: 'easy',
        isLocal: true,
        status: 'draft'
    },
    {
        id: 'local-3',
        name: 'Mango Milkshake',
        category: 'Drinks',
        description: 'Fresh mango milkshake.',
        ingredients: 'Mango, milk, sugar, ice cubes',
        steps: 'Blend mango, milk and sugar until smooth.',
        image: mangoImage,
        prep_time_minutes: 10,
        cook_time_minutes: 0,
        servings: 2,
        difficulty: 'easy',
        isLocal: true,
        status: 'draft'
    }
];

const getStoredDrafts = () => {
    try {
        const saved = JSON.parse(
            localStorage.getItem('my-drafts') || 'null'
        );

        return Array.isArray(saved) ? saved : defaultDrafts;
    } catch {
        return defaultDrafts;
    }
};

const getStoredCount = (key) => {
    try {
        const saved = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(saved) ? saved.length : 0;
    } catch {
        return 0;
    }
};

const getResponseArray = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.items)) return response.items;
    if (Array.isArray(response?.recipes)) return response.recipes;
    if (Array.isArray(response?.categories)) return response.categories;
    if (Array.isArray(response?.data)) return response.data;

    return [];
};

const getIngredientsText = (ingredients) => {
    if (Array.isArray(ingredients)) {
        return ingredients.map(item => {
            if (typeof item === 'string') return item;

            const name =
                item?.ingredient_name ||
                item?.name ||
                item?.ingredient ||
                '';

            return [
                item?.quantity ?? '',
                item?.unit || '',
                name
            ].filter(Boolean).join(' ');
        }).filter(Boolean).join('\n');
    }

    return ingredients || '';
};

const getStepsText = (steps) => {
    if (Array.isArray(steps)) {
        return steps.map(step =>
            typeof step === 'string'
                ? step
                : step?.description ||
                  step?.instruction ||
                  step?.step ||
                  ''
        ).filter(Boolean).join('\n');
    }

    return steps || '';
};

const getStaticRecipeImage = (draft) => {
    const name = String(
        draft?.name || draft?.title || ''
    ).trim().toLowerCase();

    const matching = staticRecipes.find(recipe =>
        String(recipe.name || recipe.title || '')
            .trim().toLowerCase() === name
    );

    if (matching?.image) return matching.image;

    if (name.includes('brownie') || name.includes('chocolate')) {
        return brownieImage;
    }

    if (name.includes('fried rice')) return friedRiceImage;

    if (name.includes('mango') || name.includes('milkshake')) {
        return mangoImage;
    }

    return '';
};

const getLocalImage = (draft) => {
    const image =
        draft?.image_url ||
        draft?.image ||
        draft?.imageUrl ||
        '';

    if (typeof image === 'string' && image.trim()) {
        if (/^(https?:\/\/|data:image\/|blob:)/i.test(image)) {
            return image;
        }

        if (
            image.startsWith('/src/assets/') ||
            image.startsWith('/assets/')
        ) {
            return image;
        }

        if (
            image.startsWith('/uploads/') ||
            image.startsWith('uploads/')
        ) {
            return `${API_BASE_URL}/${image.replace(/^\/+/, '')}`;
        }

        return image.startsWith('/')
            ? `${API_BASE_URL}${image}`
            : `${API_BASE_URL}/${image}`;
    }

    return getStaticRecipeImage(draft);
};

const normalizeDraft = (draft) => ({
    ...draft,
    name: draft.name || draft.title || '',
    category:
        draft.category?.name ||
        draft.category_name ||
        draft.category ||
        '',
    description: draft.description || '',
    ingredients: getIngredientsText(draft.ingredients),
    steps: getStepsText(draft.steps || draft.instructions),
    image: getLocalImage(draft),

    prep_time_minutes:
        draft.prep_time_minutes ??
        draft.prep_time ??
        0,

    cook_time_minutes:
        draft.cook_time_minutes ??
        draft.cook_time ??
        0,

    servings: draft.servings || 1,
    difficulty: draft.difficulty || 'easy',

    updatedAt:
        draft.updatedAt ||
        draft.updated_at ||
        draft.createdAt ||
        draft.created_at ||
        '',

    isLocal:
        draft.isLocal ?? String(draft.id).startsWith('local-'),

    status: draft.status || 'draft'
});

const formatDraftDate = (value) => {
    if (!value) return 'Date not available';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Date not available';
    }

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
};

const isRecentlyUpdated = (draft) => {
    if (!draft.updatedAt) return false;

    const date = new Date(draft.updatedAt);

    if (Number.isNaN(date.getTime())) return false;

    const difference = Date.now() - date.getTime();

    return difference >= 0 &&
        difference <= 7 * 24 * 60 * 60 * 1000;
};

const isReadyToSubmit = (draft) => {
    return Boolean(
        draft.name?.trim() &&
        draft.category &&
        draft.description?.trim() &&
        draft.ingredients?.trim() &&
        draft.steps?.trim()
    );
};

function MyDrafts() {
    const [drafts, setDrafts] = useState(getStoredDrafts);
    const [editingDraft, setEditingDraft] = useState(null);

    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('');

    const [categories, setCategories] = useState([]);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [discardedCount, setDiscardedCount] = useState(
        () => getStoredCount('my-discarded-recipes')
    );

    const recentlyUpdatedCount = drafts.filter(
        isRecentlyUpdated
    ).length;

    const readyCount = drafts.filter(
        isReadyToSubmit
    ).length;

    const inProgressCount = drafts.length - readyCount;

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
    };

    const loadBackendDrafts = async () => {
        setIsLoading(true);

        try {
            const [recipesResponse, categoriesResponse] =
                await Promise.all([
                    getMyRecipes(),
                    getCategories()
                ]);

            const backendRecipes = getResponseArray(recipesResponse);
            const backendCategories = getResponseArray(categoriesResponse);

            setCategories(backendCategories);

            const backendDrafts = backendRecipes
                .filter(recipe =>
                    String(recipe.status || '').toLowerCase() === 'draft'
                )
                .map(recipe => {
                    const categoryId =
                        recipe.category_id ||
                        recipe.category?.id ||
                        '';

                    const matchedCategory = backendCategories.find(
                        category =>
                            String(category.id) === String(categoryId)
                    );

                    return normalizeDraft({
                        ...recipe,
                        id: recipe.id,
                        name: recipe.title || recipe.name,

                        category:
                            recipe.category?.name ||
                            recipe.category_name ||
                            matchedCategory?.name ||
                            recipe.category ||
                            '',

                        category_id: categoryId,
                        image: recipe.image_url || recipe.image || '',
                        isLocal: false
                    });
                });

            setDrafts(current => {
                const localDrafts = current
                    .filter(draft => draft.isLocal)
                    .map(normalizeDraft);

                return [...backendDrafts, ...localDrafts];
            });

        } catch (error) {
            console.error('Error loading drafts:', error);

            setDrafts(current =>
                current.map(normalizeDraft)
            );
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadBackendDrafts();
    }, []);

    useEffect(() => {
        const localDrafts = drafts.filter(draft => draft.isLocal);

        localStorage.setItem(
            'my-drafts',
            JSON.stringify(localDrafts)
        );
    }, [drafts]);

    const continueDraft = (draft) => {
        setEditingDraft({
            ...draft,
            name: draft.name || '',
            category: draft.category || '',
            description: draft.description || '',
            ingredients: draft.ingredients || '',
            steps: draft.steps || ''
        });

        setMessage('');

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setEditingDraft(current => ({
            ...current,
            [name]: value
        }));
    };

    const saveDraft = async (event) => {
        event.preventDefault();

        if (
            !editingDraft.name.trim() ||
            !editingDraft.category ||
            !editingDraft.description.trim()
        ) {
            showMessage(
                'Please enter recipe name, category and description.',
                'error'
            );
            return;
        }

        setIsSaving(true);

        try {
            const updatedAt = new Date().toISOString();

            if (editingDraft.isLocal) {
                setDrafts(current =>
                    current.map(draft =>
                        draft.id === editingDraft.id
                            ? normalizeDraft({
                                ...draft,
                                ...editingDraft,
                                updatedAt
                            })
                            : draft
                    )
                );

                setEditingDraft(null);
                showMessage('Your draft has been saved successfully.');
                return;
            }

            const selectedCategory = categories.find(
                category =>
                    String(category.id) ===
                        String(editingDraft.category_id) ||
                    category.name === editingDraft.category
            );

            if (!selectedCategory) {
                showMessage('Please select a valid category.', 'error');
                return;
            }

            await updateRecipe(editingDraft.id, {
                title: editingDraft.name.trim(),
                description: editingDraft.description.trim(),
                category_id: selectedCategory.id,

                image_url:
                    editingDraft.image_url ||
                    editingDraft.image ||
                    null,

                prep_time_minutes:
                    Number(editingDraft.prep_time_minutes) ||
                    Number(editingDraft.prep_time) || 0,

                cook_time_minutes:
                    Number(editingDraft.cook_time_minutes) ||
                    Number(editingDraft.cook_time) || 0,

                servings: Number(editingDraft.servings) || 1,

                difficulty: String(
                    editingDraft.difficulty || 'easy'
                ).toLowerCase(),

                ingredients: editingDraft.ingredients
                    .split('\n')
                    .map(item => item.trim())
                    .filter(Boolean),

                steps: editingDraft.steps
                    .split('\n')
                    .map(item => item.trim())
                    .filter(Boolean)
            });

            setEditingDraft(null);
            showMessage('Your draft has been updated successfully.');

            await loadBackendDrafts();

        } catch (error) {
            console.error('Error saving draft:', error);

            showMessage(
                error?.message || 'Unable to save your draft.',
                'error'
            );
        } finally {
            setIsSaving(false);
        }
    };

    const submitDraft = async (draft) => {
        if (!window.confirm(
            `Are you sure you want to submit "${draft.name}" for review?`
        )) return;

        try {
            if (draft.isLocal) {
                const submitted = JSON.parse(
                    localStorage.getItem('my-submitted-recipes') || '[]'
                );

                submitted.push({
                    ...draft,
                    status: 'pending',
                    submittedAt: new Date().toISOString()
                });

                localStorage.setItem(
                    'my-submitted-recipes',
                    JSON.stringify(submitted)
                );
            } else {
                await submitRecipeApi(draft.id);
            }

            setDrafts(current =>
                current.filter(item => item.id !== draft.id)
            );

            if (editingDraft?.id === draft.id) {
                setEditingDraft(null);
            }

            showMessage('Your recipe has been submitted for review.');

            if (!draft.isLocal) {
                await loadBackendDrafts();
            }

        } catch (error) {
            console.error('Error submitting draft:', error);

            showMessage(
                error?.message || 'Unable to submit your recipe.',
                'error'
            );
        }
    };

    const deleteDraft = async (draft) => {
        if (!window.confirm(
            `Are you sure you want to delete "${draft.name}"?`
        )) return;

        try {
            if (!draft.isLocal) {
                await deleteRecipeApi(draft.id);
            }

            const discarded = JSON.parse(
                localStorage.getItem('my-discarded-recipes') || '[]'
            );

            discarded.push({
                id: draft.id,
                name: draft.name,
                discardedAt: new Date().toISOString()
            });

            localStorage.setItem(
                'my-discarded-recipes',
                JSON.stringify(discarded)
            );

            setDiscardedCount(discarded.length);

            setDrafts(current =>
                current.filter(item => item.id !== draft.id)
            );

            if (editingDraft?.id === draft.id) {
                setEditingDraft(null);
            }

            showMessage('Draft deleted successfully.');

        } catch (error) {
            console.error('Error deleting draft:', error);

            showMessage(
                error?.message || 'Unable to delete this draft.',
                'error'
            );
        }
    };

    return (
        <main className="my-drafts-page">

            {/* HERO BANNER */}
            <section
                className="drafts-hero"
                style={{
                    backgroundImage: `linear-gradient(
                        90deg,
                        rgba(65, 25, 5, 0.94) 0%,
                        rgba(87, 35, 8, 0.78) 43%,
                        rgba(87, 35, 8, 0.12) 100%
                    ), url(${draftsHeroImage})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center 48%',
                    backgroundRepeat: 'no-repeat'
                }}
            >
                <div className="drafts-hero-content">
                    <span className="drafts-eyebrow">
                        YOUR DRAFTS
                    </span>

                    <h1>
                        My Drafts
                        <span className="hero-heart">♡</span>
                    </h1>

                    <p>
                        Continue editing your saved recipes and bring
                        your ideas to life.
                    </p>
                </div>

                <div className="drafts-hero-note">
                    <span className="hero-chef-mark">♧</span>
                    <strong>Keep Cooking...</strong>
                    <span className="hero-note-line" />
                </div>
            </section>

            {/* THREE STATISTICS CARDS */}
            <section className="drafts-stats-section">

                <article className="drafts-stat-card">
                    <div className="drafts-stat-icon">▤</div>

                    <div className="drafts-stat-number">
                        <strong>
                            {String(drafts.length).padStart(2, '0')}
                        </strong>
                        <span>Total Drafts</span>
                    </div>

                    <div className="drafts-stat-description">
                        Your saved recipes
                        <br />
                        are waiting!
                    </div>
                </article>

                <article className="drafts-stat-card">
                    <div className="drafts-stat-icon">▢</div>

                    <div className="drafts-stat-number">
                        <strong>
                            {String(inProgressCount).padStart(2, '0')}
                        </strong>
                        <span>In Progress</span>
                    </div>

                    <div className="drafts-stat-description">
                        Continue editing
                        <br />
                        your ideas.
                    </div>
                </article>

                <article className="drafts-stat-card">
                    <div className="drafts-stat-icon">➤</div>

                    <div className="drafts-stat-number">
                        <strong>
                            {String(readyCount).padStart(2, '0')}
                        </strong>
                        <span>Ready to Submit</span>
                    </div>

                    <div className="drafts-stat-description">
                        Share your recipes
                        <br />
                        with the community.
                    </div>
                </article>

            </section>

            {/* MESSAGE */}
            {message && (
                <div
                    className={`drafts-message ${messageType}`}
                    role="status"
                    aria-live="polite"
                >
                    <span className="drafts-message-icon">
                        {messageType === 'error' ? '!' : '✓'}
                    </span>

                    <span className="drafts-message-text">
                        {message}
                    </span>

                    <button
                        type="button"
                        onClick={() => setMessage('')}
                        aria-label="Close message"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* EDIT FORM */}
            {editingDraft && (
                <section className="draft-edit-form">

                    <div className="draft-section-heading">
                        <div>
                            <span className="drafts-section-label">
                                CONTINUE YOUR WORK
                            </span>

                            <h2>Edit Your Draft</h2>

                            <p>
                                Make changes to your recipe and save it.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="draft-cancel-button"
                            onClick={() => setEditingDraft(null)}
                        >
                            × Close
                        </button>
                    </div>

                    <form onSubmit={saveDraft}>
                        <div className="draft-form-grid">

                            <div className="draft-form-group">
                                <label htmlFor="draft-name">
                                    Recipe Name
                                </label>

                                <input
                                    id="draft-name"
                                    type="text"
                                    name="name"
                                    value={editingDraft.name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="draft-form-group">
                                <label htmlFor="draft-category">
                                    Category
                                </label>

                                {editingDraft.isLocal ? (
                                    <input
                                        id="draft-category"
                                        type="text"
                                        name="category"
                                        value={editingDraft.category}
                                        onChange={handleChange}
                                        required
                                    />
                                ) : (
                                    <select
                                        id="draft-category"
                                        name="category_id"
                                        value={editingDraft.category_id || ''}
                                        onChange={event => {
                                            const selected = categories.find(
                                                category =>
                                                    String(category.id) ===
                                                    event.target.value
                                            );

                                            setEditingDraft(current => ({
                                                ...current,
                                                category_id: event.target.value,
                                                category: selected?.name || ''
                                            }));
                                        }}
                                        required
                                    >
                                        <option value="">
                                            Select category
                                        </option>

                                        {categories.map(category => (
                                            <option
                                                key={category.id}
                                                value={category.id}
                                            >
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div className="draft-form-group full-width">
                                <label htmlFor="draft-description">
                                    Description
                                </label>

                                <textarea
                                    id="draft-description"
                                    name="description"
                                    value={editingDraft.description}
                                    onChange={handleChange}
                                    rows="3"
                                    required
                                />
                            </div>

                            <div className="draft-form-group">
                                <label htmlFor="draft-ingredients">
                                    Ingredients (one per line)
                                </label>

                                <textarea
                                    id="draft-ingredients"
                                    name="ingredients"
                                    value={editingDraft.ingredients}
                                    onChange={handleChange}
                                    rows="5"
                                />
                            </div>

                            <div className="draft-form-group">
                                <label htmlFor="draft-steps">
                                    Cooking Instructions
                                </label>

                                <textarea
                                    id="draft-steps"
                                    name="steps"
                                    value={editingDraft.steps}
                                    onChange={handleChange}
                                    rows="5"
                                />
                            </div>

                        </div>

                        <div className="draft-form-actions">
                            <button
                                type="submit"
                                className="draft-primary-button"
                                disabled={isSaving}
                            >
                                {isSaving ? 'Saving...' : 'Save Changes'}
                            </button>

                            <button
                                type="button"
                                className="draft-secondary-button"
                                onClick={() => submitDraft(editingDraft)}
                            >
                                Submit for Review
                            </button>

                            <button
                                type="button"
                                className="draft-secondary-button"
                                onClick={() => setEditingDraft(null)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* CONTINUE COOKING */}
            <section
                className="drafts-collection"
                id="drafts-collection"
            >
                <div className="drafts-collection-heading">
                    <div>
                        <span className="drafts-heading-line" />

                        <h2>Continue Cooking</h2>

                        <p>
                            Pick up where you left off or create something new!
                        </p>
                    </div>

                    <span className="drafts-view-all">
                        {drafts.length} Saved Recipes
                    </span>
                </div>

                {isLoading ? (
                    <div className="drafts-loading">
                        <div className="drafts-loader" />
                        <p>Loading your drafts...</p>
                    </div>
                ) : drafts.length === 0 ? (
                    <div className="drafts-empty-state">
                        <div className="drafts-empty-icon">+</div>

                        <h3>No Drafts Yet</h3>

                        <p>
                            You haven't saved any unfinished recipes.
                            Start creating something delicious.
                        </p>

                        <Link
                            to="/create-recipe"
                            className="drafts-empty-button"
                        >
                            + Create Your First Recipe
                        </Link>
                    </div>
                ) : (
                    <div className="draft-list">

                        {drafts.map(draft => {
                            const prepTime = Number(
                                draft.prep_time_minutes ??
                                draft.prep_time ??
                                0
                            );

                            const cookTime = Number(
                                draft.cook_time_minutes ??
                                draft.cook_time ??
                                0
                            );

                            const totalTime = prepTime + cookTime;

                            const servings = draft.servings || 1;

                            const difficulty = String(
                                draft.difficulty || 'Easy'
                            );

                            return (
                                <article
                                    className="draft-card"
                                    key={`${draft.isLocal ? 'local' : 'api'}-${draft.id}`}
                                >
                                    <div className="draft-card-image">

                                        {draft.image ? (
                                            <img
                                                src={draft.image}
                                                alt={draft.name || 'Saved recipe'}
                                                onError={event => {
                                                    event.currentTarget.style.display = 'none';

                                                    event.currentTarget.parentElement.classList.add(
                                                        'draft-image-failed'
                                                    );
                                                }}
                                            />
                                        ) : (
                                            <div className="draft-image-placeholder">
                                                Recipe Image
                                            </div>
                                        )}

                                        <span className="draft-image-status">
                                            <span>✎</span>
                                            Draft
                                        </span>
                                    </div>

                                    <div className="draft-card-details">

                                        <h3>
                                            {draft.name || 'Untitled Recipe'}
                                        </h3>

                                        <span className="draft-card-category">
                                            {draft.category || 'Uncategorized'}
                                        </span>

                                        {/* RECIPE INFORMATION */}
                                        <div className="draft-card-meta">

                                            <div>
                                                <span className="draft-meta-icon">
                                                    ◷
                                                </span>

                                                <strong>
                                                    {totalTime > 0
                                                        ? `${totalTime} min`
                                                        : 'Not set'}
                                                </strong>

                                                <small>Total Time</small>
                                            </div>

                                            <div>
                                                <span className="draft-meta-icon">
                                                    ♙
                                                </span>

                                                <strong>{servings}</strong>

                                                <small>Servings</small>
                                            </div>

                                            <div>
                                                <span className="draft-meta-icon">
                                                    ✦
                                                </span>

                                                <strong>
                                                    {difficulty.charAt(0).toUpperCase() +
                                                        difficulty.slice(1).toLowerCase()}
                                                </strong>

                                                <small>Difficulty</small>
                                            </div>

                                        </div>

                                        <p className="draft-card-description">
                                            {draft.description ||
                                                'Add a description to complete your recipe.'}
                                        </p>

                                        <div className="draft-date">
                                            <span>▦</span>
                                            Last edited: {formatDraftDate(draft.updatedAt)}
                                        </div>

                                        {/* CARD ACTIONS */}
                                        <div className="draft-card-actions">

                                            <button
                                                type="button"
                                                className="draft-edit-button"
                                                onClick={() => continueDraft(draft)}
                                            >
                                                <span>✎</span>
                                                Continue Editing
                                            </button>

                                            <button
                                                type="button"
                                                className="draft-delete-button"
                                                onClick={() => deleteDraft(draft)}
                                            >
                                                Delete
                                            </button>

                                        </div>

                                        <button
                                            type="button"
                                            className="draft-submit-button draft-submit-full"
                                            onClick={() => submitDraft(draft)}
                                        >
                                            <span>➤</span>
                                            Submit for Review
                                        </button>

                                    </div>
                                </article>
                            );
                        })}

                        {/* CREATE NEW RECIPE CARD */}
                        <article className="draft-create-card">

                            <div className="draft-create-illustration">
                                <span className="draft-create-hat">♧</span>
                                <span className="draft-create-plate" />
                                <span className="draft-create-leaf">✦</span>
                            </div>

                            <h3>Create New Recipe</h3>

                            <p>
                                Share your culinary creation with the community!
                            </p>

                            <Link
                                to="/create-recipe"
                                className="draft-create-card-button"
                            >
                                <span>+</span>
                                Create New Recipe
                            </Link>

                        </article>

                    </div>
                )}
            </section>

        </main>
    );
}

export default MyDrafts;
