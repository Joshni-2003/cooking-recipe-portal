import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    getMyRecipes,
    getCategories,
    updateRecipe,
    deleteRecipe as deleteRecipeApi,
    submitRecipe as submitRecipeApi
} from '../services/portalApi';

import './MyDrafts.css';

import brownieImage from '../assets/ChocolateCake.jpg';
import friedRiceImage from '../assets/FriedRice.jpg';
import mangoImage from '../assets/MangoLassi.jpg';
import draftsHeroImage from '../assets/hero.png';

const defaultDrafts = [
    {
        id: 'local-1',
        name: 'Chocolate Brownie',
        category: 'Desserts',
        description: 'A rich and delicious chocolate brownie.',
        ingredients: 'Chocolate, flour, sugar, butter, eggs',
        steps: 'Mix all ingredients. Pour into a baking tray and bake until ready.',
        image: brownieImage,
        isLocal: true,
        status: 'draft'
    },
    {
        id: 'local-2',
        name: 'Vegetable Fried Rice',
        category: 'Chinese',
        description: 'A simple and tasty vegetable fried rice.',
        ingredients: 'Rice, carrots, beans, capsicum, soy sauce',
        steps: 'Cook the rice. Saute the vegetables and mix everything together.',
        image: friedRiceImage,
        isLocal: true,
        status: 'draft'
    },
    {
        id: 'local-3',
        name: 'Mango Milkshake',
        category: 'Desserts',
        description: 'A refreshing homemade mango milkshake.',
        ingredients: 'Mango, milk, sugar, ice cubes',
        steps: 'Blend mango, milk and sugar until smooth. Serve chilled.',
        image: mangoImage,
        isLocal: true,
        status: 'draft'
    }
];

const getStoredDrafts = () => {
    try {
        const savedDrafts = JSON.parse(
            localStorage.getItem('my-drafts') || 'null'
        );

        if (Array.isArray(savedDrafts)) {
            return savedDrafts;
        }

        return defaultDrafts;
    } catch {
        return defaultDrafts;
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
        return ingredients
            .map((item) => {
                if (typeof item === 'string') return item;
                return item?.name || item?.ingredient || '';
            })
            .filter(Boolean)
            .join('\n');
    }

    return ingredients || '';
};

const getStepsText = (steps) => {
    if (Array.isArray(steps)) {
        return steps
            .map((step) => {
                if (typeof step === 'string') return step;
                return step?.description || step?.instruction || step?.step || '';
            })
            .filter(Boolean)
            .join('\n');
    }

    return steps || '';
};

const getLocalImage = (draft) => {
    if (draft?.image && !draft.image.startsWith('http')) {
        return draft.image;
    }

    const name = (draft?.name || draft?.title || '').toLowerCase();

    if (name.includes('brownie') || name.includes('chocolate')) {
        return brownieImage;
    }

    if (name.includes('fried rice')) {
        return friedRiceImage;
    }

    if (name.includes('mango') || name.includes('milkshake')) {
        return mangoImage;
    }

    return draft?.image || '';
};

const normalizeDraft = (draft) => ({
    ...draft,
    name: draft.name || draft.title || '',
    category: draft.category?.name || draft.category || '',
    description: draft.description || '',
    ingredients: getIngredientsText(draft.ingredients),
    steps: getStepsText(draft.steps || draft.instructions),
    image: getLocalImage(draft),
    isLocal: draft.isLocal ?? String(draft.id).startsWith('local-'),
    status: draft.status || 'draft'
});

function MyDrafts() {
    const [drafts, setDrafts] = useState(getStoredDrafts);
    const [editingDraft, setEditingDraft] = useState(null);
    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('');
    const [categories, setCategories] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const showMessage = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
    };

    const loadBackendDrafts = async () => {
        setIsLoading(true);

        try {
            const [recipesResponse, categoriesResponse] = await Promise.all([
                getMyRecipes(),
                getCategories()
            ]);

            const backendRecipes = getResponseArray(recipesResponse);
            const backendCategories = getResponseArray(categoriesResponse);

            setCategories(backendCategories);

            const backendDrafts = backendRecipes
                .filter((recipe) => {
                    const status = String(recipe.status || '').toLowerCase();
                    return status === 'draft';
                })
                .map((recipe) => normalizeDraft({
                    ...recipe,
                    id: recipe.id,
                    name: recipe.title || recipe.name,
                    category:
                        recipe.category?.name ||
                        recipe.category_name ||
                        recipe.category ||
                        '',
                    category_id:
                        recipe.category_id ||
                        recipe.category?.id ||
                        '',
                    image:
                        recipe.image_url ||
                        recipe.image ||
                        '',
                    isLocal: false
                }));

            setDrafts((currentDrafts) => {
                const localDrafts = currentDrafts
                    .filter((draft) => draft.isLocal)
                    .map(normalizeDraft);

                return [...backendDrafts, ...localDrafts];
            });
        } catch (error) {
            console.error('Error loading drafts:', error);
            setDrafts((currentDrafts) => currentDrafts.map(normalizeDraft));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadBackendDrafts();
    }, []);

    useEffect(() => {
        const localDrafts = drafts.filter((draft) => draft.isLocal);
        localStorage.setItem('my-drafts', JSON.stringify(localDrafts));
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
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setEditingDraft((current) => ({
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
                'Please enter the recipe name, category and description.',
                'error'
            );
            return;
        }

        setIsSaving(true);

        try {
            if (editingDraft.isLocal) {
                setDrafts((currentDrafts) =>
                    currentDrafts.map((draft) =>
                        draft.id === editingDraft.id
                            ? { ...draft, ...editingDraft }
                            : draft
                    )
                );

                showMessage('Your draft has been saved successfully.');
                setEditingDraft(null);
                return;
            }

            const selectedCategory = categories.find(
                (category) =>
                    String(category.id) === String(editingDraft.category_id) ||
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
                image_url: editingDraft.image || '',
                prep_time: Number(editingDraft.prep_time) || 0,
                cook_time: Number(editingDraft.cook_time) || 0,
                servings: Number(editingDraft.servings) || 1,
                difficulty: editingDraft.difficulty || 'Easy',
                ingredients: editingDraft.ingredients
                    .split('\n')
                    .map((item) => item.trim())
                    .filter(Boolean),
                steps: editingDraft.steps
                    .split('\n')
                    .map((item) => item.trim())
                    .filter(Boolean)
            });

            showMessage('Your draft has been updated successfully.');
            setEditingDraft(null);
            await loadBackendDrafts();
        } catch (error) {
            console.error('Error saving draft:', error);
            showMessage(
                error?.message || 'Unable to save your draft. Please try again.',
                'error'
            );
        } finally {
            setIsSaving(false);
        }
    };

    const submitDraft = async (draft) => {
        const confirmed = window.confirm(
            `Are you sure you want to submit "${draft.name}" for review?`
        );

        if (!confirmed) return;

        try {
            if (draft.isLocal) {
                const submittedDrafts = JSON.parse(
                    localStorage.getItem('my-submitted-recipes') || '[]'
                );

                submittedDrafts.push({
                    ...draft,
                    status: 'pending',
                    submittedAt: new Date().toISOString()
                });

                localStorage.setItem(
                    'my-submitted-recipes',
                    JSON.stringify(submittedDrafts)
                );
            } else {
                await submitRecipeApi(draft.id);
            }

            setDrafts((currentDrafts) =>
                currentDrafts.filter((item) => item.id !== draft.id)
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
                error?.message || 'Unable to submit your recipe. Please try again.',
                'error'
            );
        }
    };

    const deleteDraft = async (draft) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${draft.name}"?`
        );

        if (!confirmed) return;

        try {
            if (!draft.isLocal) {
                await deleteRecipeApi(draft.id);
            }

            setDrafts((currentDrafts) =>
                currentDrafts.filter((item) => item.id !== draft.id)
            );

            if (editingDraft?.id === draft.id) {
                setEditingDraft(null);
            }

            showMessage('Draft deleted successfully.');
        } catch (error) {
            console.error('Error deleting draft:', error);
            showMessage(
                error?.message || 'Unable to delete this draft. Please try again.',
                'error'
            );
        }
    };

    return (
        <main className="my-drafts-page">
            <section
                className="drafts-hero"
                style={{
                    backgroundImage: `linear-gradient(90deg, rgba(91, 35, 9, 0.92), rgba(170, 66, 13, 0.72), rgba(238, 94, 12, 0.18)), url(${draftsHeroImage})`
                }}
            >
                <div className="drafts-hero-content">
                    <span className="drafts-eyebrow">
                        YOUR RECIPE WORKSPACE
                    </span>

                    <h1>My Drafts</h1>

                    <p>
                        Your unfinished recipes, all in one place.
                        Continue editing and submit them for approval.
                    </p>

                    <Link to="/create-recipe" className="drafts-hero-button">
                        Create New Recipe
                    </Link>
                </div>
            </section>

            <section className="drafts-info-strip">
                <div className="drafts-info-text">
                    <span className="drafts-info-label">YOUR COLLECTION</span>
                    <h2>Recipes in Progress</h2>
                    <p>Pick up where you left off and finish your recipes.</p>
                </div>

                <div className="drafts-total-box">
                    <span className="drafts-total-number">{drafts.length}</span>
                    <span className="drafts-total-label">
                        {drafts.length === 1 ? 'Saved Draft' : 'Saved Drafts'}
                    </span>
                </div>
            </section>

            {message && (
                <div className={`drafts-message ${messageType}`}>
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

            {editingDraft && (
                <section className="draft-edit-form">
                    <div className="draft-section-heading">
                        <div>
                            <span className="drafts-section-label">
                                CONTINUE YOUR WORK
                            </span>
                            <h2>Edit Your Draft</h2>
                            <p>Make changes to your recipe and save it.</p>
                        </div>

                        <button
                            type="button"
                            className="draft-cancel-button"
                            onClick={() => setEditingDraft(null)}
                        >
                            Cancel
                        </button>
                    </div>

                    <form onSubmit={saveDraft}>
                        <div className="draft-form-grid">
                            <div className="draft-form-group">
                                <label htmlFor="draft-name">Recipe Name</label>
                                <input
                                    id="draft-name"
                                    type="text"
                                    name="name"
                                    value={editingDraft.name}
                                    onChange={handleChange}
                                    placeholder="Enter recipe name"
                                    required
                                />
                            </div>

                            <div className="draft-form-group">
                                <label htmlFor="draft-category">Category</label>

                                {editingDraft.isLocal ? (
                                    <input
                                        id="draft-category"
                                        type="text"
                                        name="category"
                                        value={editingDraft.category}
                                        onChange={handleChange}
                                        placeholder="Enter category"
                                        required
                                    />
                                ) : (
                                    <select
                                        id="draft-category"
                                        name="category_id"
                                        value={editingDraft.category_id || ''}
                                        onChange={(event) => {
                                            const selected = categories.find(
                                                (category) =>
                                                    String(category.id) ===
                                                    event.target.value
                                            );

                                            setEditingDraft((current) => ({
                                                ...current,
                                                category_id: event.target.value,
                                                category: selected?.name || ''
                                            }));
                                        }}
                                        required
                                    >
                                        <option value="">Select category</option>
                                        {categories.map((category) => (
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

                            <div className="draft-form-group draft-form-full">
                                <label htmlFor="draft-description">
                                    Description
                                </label>
                                <textarea
                                    id="draft-description"
                                    name="description"
                                    value={editingDraft.description}
                                    onChange={handleChange}
                                    placeholder="Write a short description about your recipe"
                                    rows="3"
                                    required
                                />
                            </div>

                            <div className="draft-form-group">
                                <label htmlFor="draft-ingredients">
                                    Ingredients
                                </label>
                                <textarea
                                    id="draft-ingredients"
                                    name="ingredients"
                                    value={editingDraft.ingredients}
                                    onChange={handleChange}
                                    placeholder="Enter each ingredient on a new line"
                                    rows="6"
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
                                    placeholder="Enter each cooking step on a new line"
                                    rows="6"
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
                                onClick={() => setEditingDraft(null)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="drafts-collection">
                <div className="drafts-collection-heading">
                    <div>
                        <span className="drafts-section-label">
                            YOUR SAVED RECIPES
                        </span>
                        <h2>Continue Cooking</h2>
                        <p>
                            Open a draft to continue editing, or submit it
                            when your recipe is ready.
                        </p>
                    </div>

                    <span className="drafts-count">
                        {drafts.length} {drafts.length === 1 ? 'Recipe' : 'Recipes'}
                    </span>
                </div>

                {isLoading ? (
                    <div className="drafts-loading">
                        <div className="drafts-loader" />
                        <p>Loading your drafts...</p>
                    </div>
                ) : drafts.length === 0 ? (
                    <div className="drafts-empty-state">
                        <div className="drafts-empty-line" />
                        <h3>No Drafts Yet</h3>
                        <p>
                            You haven't saved any unfinished recipes.
                            Start creating something delicious.
                        </p>
                        <Link
                            to="/create-recipe"
                            className="drafts-empty-button"
                        >
                            Create Your First Recipe
                        </Link>
                    </div>
                ) : (
                    <div className="draft-list">
                        {drafts.map((draft) => (
                            <article className="draft-card" key={draft.id}>
                                <div className="draft-card-image">
                                    {draft.image ? (
                                        <img
                                            src={draft.image}
                                            alt={draft.name}
                                        />
                                    ) : (
                                        <div className="draft-image-placeholder">
                                            Recipe Image
                                        </div>
                                    )}

                                    <span className="draft-status">DRAFT</span>
                                </div>

                                <div className="draft-card-content">
                                    <span className="draft-card-category">
                                        {draft.category || 'Uncategorized'}
                                    </span>

                                    <h3>{draft.name || 'Untitled Recipe'}</h3>

                                    <p>
                                        {draft.description ||
                                            'Add a description to complete your recipe.'}
                                    </p>

                                    <div className="draft-card-actions">
                                        <button
                                            type="button"
                                            className="draft-continue-button"
                                            onClick={() => continueDraft(draft)}
                                        >
                                            Continue Editing
                                        </button>

                                        <button
                                            type="button"
                                            className="draft-submit-button"
                                            onClick={() => submitDraft(draft)}
                                        >
                                            Submit for Review
                                        </button>

                                        <button
                                            type="button"
                                            className="draft-delete-button"
                                            onClick={() => deleteDraft(draft)}
                                        >
                                            Delete Draft
                                        </button>
                                    </div>
                                </div>
                            </article>
                        ))}

                        <article className="draft-create-card">
                            <div className="draft-create-inner">
                                <span className="drafts-section-label">
                                    HAVE ANOTHER IDEA?
                                </span>
                                <h3>Create Something New</h3>
                                <p>
                                    Start with a fresh recipe and save it
                                    whenever you need to continue later.
                                </p>
                                <Link
                                    to="/create-recipe"
                                    className="draft-create-button"
                                >
                                    Create New Recipe
                                </Link>
                            </div>
                        </article>
                    </div>
                )}
            </section>

            <div className="drafts-bottom-message">
                <h3>Every Great Recipe Starts Somewhere</h3>
                <p>
                    Keep experimenting, save your progress and share
                    your favourite creations with the community.
                </p>
            </div>
        </main>
    );
}

export default MyDrafts;