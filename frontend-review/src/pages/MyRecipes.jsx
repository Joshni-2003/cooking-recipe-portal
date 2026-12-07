
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getImageUrl } from '../api';
import { submitRecipe } from '../services/portalApi';
import MyRecipesHero from '../assets/MyRecipesHero.png';
import './MyRecipes.css';

const dietaryOptions = [
    'Vegetarian',
    'Vegan',
    'Gluten-Free',
    'Dairy-Free',
    'Keto',
    'Low-Carb',
    'High-Protein'
];

const allergenOptions = [
    'Milk',
    'Eggs',
    'Peanuts',
    'Tree Nuts',
    'Soy',
    'Wheat',
    'Fish',
    'Shellfish'
];

const statusLabels = {
    published: 'Approved',
    approved: 'Approved',
    pending: 'Pending',
    draft: 'Draft',
    rejected: 'Rejected'
};

function getStatus(status) {
    const value = String(status || 'pending').toLowerCase();
    return statusLabels[value] ||
        value.charAt(0).toUpperCase() + value.slice(1);
}

function getRecipeImage(recipe) {
    const image =
        recipe?.image_url ||
        recipe?.image ||
        recipe?.imageUrl ||
        '';

    return typeof image === 'string'
        ? getImageUrl(image.trim())
        : '';
}

function getIngredients(value) {
    if (!Array.isArray(value)) return [];

    return value.map((item) => {
        if (typeof item === 'string') return item;
        return (
            item?.ingredient_name ||
            item?.name ||
            item?.ingredient ||
            ''
        );
    }).filter(Boolean);
}

function getEditableIngredients(value) {
    if (!Array.isArray(value)) return [];

    return value
        .map((item) => {
            if (typeof item === 'string') {
                const name = item.trim();
                return name
                    ? { ingredient_name: name, quantity: null, unit: null }
                    : null;
            }

            const name = (
                item?.ingredient_name ||
                item?.name ||
                item?.ingredient ||
                ''
            ).trim();

            if (!name) return null;

            return {
                ingredient_name: name,
                quantity: item?.quantity ?? null,
                unit: item?.unit ?? null
            };
        })
        .filter(Boolean);
}

function getInstructions(value) {
    if (!Array.isArray(value)) return [];

    return value.map((item) => {
        if (typeof item === 'string') return item;
        return item?.instruction || item?.step || item?.description || '';
    }).filter(Boolean);
}

function Icon({ name, size = 20 }) {
    const common = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true
    };

    const paths = {
        chef: <>
            <path d="M6 13a5 5 0 0 1 0-10 5.5 5.5 0 0 1 10.5 1.5A4.5 4.5 0 0 1 18 13" />
            <path d="M5 13h14l-1 8H6l-1-8Z" />
            <path d="M8 17h8" />
        </>,
        heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
        star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
        thumb: <>
            <path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Z" />
            <path d="M7 10 12 3a3 3 0 0 1 2 3v4h5a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7" />
        </>,
        edit: <>
            <path d="m15 5 4 4" />
            <path d="M4 20 5 15 16 4a2.8 2.8 0 0 1 4 4L9 19l-5 1Z" />
        </>,
        eye: <>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
        </>,
        trash: <>
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="m19 6-1 14H6L5 6" />
            <path d="M10 11v5M14 11v5" />
        </>,
        plus: <><path d="M12 5v14M5 12h14" /></>,
        arrow: <>
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
        </>,
        clock: <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </>,
        close: <><path d="m18 6-12 12M6 6l12 12" /></>,
        upload: <>
            <path d="M12 16V4m-4 4 4-4 4 4" />
            <path d="M4 16v4h16v-4" />
        </>,
        grip: <>
            <path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" />
        </>
    };

    return <svg {...common}>{paths[name] || null}</svg>;
}

function formatRecipe(recipe, categories) {
    const category = categories.find(
        (item) => Number(item.id) === Number(recipe.category_id)
    );

    return {
        ...recipe,
        id: recipe.id,
        title: recipe.title || recipe.name || 'Untitled Recipe',
        categoryName: recipe.category_name || category?.name || 'Main Dish',
        status: getStatus(recipe.status),
        description: recipe.description || '',
        cookingTime:
            recipe.cook_time_minutes || recipe.prep_time_minutes || 0,
        image: getRecipeImage(recipe),
        rawIngredients: Array.isArray(recipe.ingredients)
            ? recipe.ingredients
            : [],
        ingredients: getIngredients(recipe.ingredients),
        steps: getInstructions(recipe.steps || recipe.instructions),
        moderatorReason:
            recipe.moderator_reason || recipe.rejection_reason || ''
    };
}

function getDuplicateDetails(error) {
    const possibleDetails = [
        error?.detail,
        error?.response?.data?.detail,
        error?.data?.detail,
        error?.message
    ];

    for (const value of possibleDetails) {
        if (!value) continue;

        if (
            typeof value === 'object' &&
            value.code === 'DUPLICATE_RECIPE'
        ) {
            return value;
        }

        if (typeof value === 'string') {
            try {
                const parsed = JSON.parse(value);

                if (parsed?.code === 'DUPLICATE_RECIPE') {
                    return parsed;
                }
            } catch {
                // Check other error properties.
            }
        }
    }

    return null;
}

export default function MyRecipes() {
    const [recipes, setRecipes] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [activeFilter, setActiveFilter] = useState('All');
    const [sortOrder, setSortOrder] = useState('Recent First');
    const [editingRecipe, setEditingRecipe] = useState(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [modalError, setModalError] = useState('');

    const [duplicateModal, setDuplicateModal] = useState(null);
    const [submittingId, setSubmittingId] = useState(null);

    const loadRecipes = async () => {
        setLoading(true);
        setError('');

        try {
            const [recipeResponse, categoryResponse] =
                await Promise.all([
                    apiRequest('/recipes/my-recipes'),
                    apiRequest('/categories')
                ]);

            const recipeList = Array.isArray(recipeResponse)
                ? recipeResponse
                : recipeResponse?.items ||
                  recipeResponse?.recipes || [];

            const categoryList = Array.isArray(categoryResponse)
                ? categoryResponse
                : categoryResponse?.items ||
                  categoryResponse?.categories || [];

            setCategories(categoryList);

            const formatted = recipeList.map((recipe) =>
                formatRecipe(recipe, categoryList)
            );

            setRecipes(formatted);
        } catch (err) {
            setError(
                err.message ||
                'Unable to load your recipes. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadRecipes();
    }, []);

    const counts = useMemo(() => ({
        All: recipes.length,
        Draft: recipes.filter(
            (recipe) => recipe.status === 'Draft'
        ).length,
        Pending: recipes.filter(
            (recipe) => recipe.status === 'Pending'
        ).length,
        Approved: recipes.filter(
            (recipe) => recipe.status === 'Approved'
        ).length,
        Rejected: recipes.filter(
            (recipe) => recipe.status === 'Rejected'
        ).length
    }), [recipes]);

    const filteredRecipes = useMemo(() => {
        let result = activeFilter === 'All'
            ? [...recipes]
            : recipes.filter(
                (recipe) => recipe.status === activeFilter
            );

        if (sortOrder === 'Oldest First') {
            result.reverse();
        } else if (sortOrder === 'Name A-Z') {
            result.sort((a, b) =>
                a.title.localeCompare(b.title)
            );
        } else if (sortOrder === 'Name Z-A') {
            result.sort((a, b) =>
                b.title.localeCompare(a.title)
            );
        }

        return result;
    }, [recipes, activeFilter, sortOrder]);

    const openEdit = (recipe) => {
        if (imagePreview?.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        const editableIngredients = getEditableIngredients(
            recipe.rawIngredients?.length
                ? recipe.rawIngredients
                : recipe.ingredients
        );

        setEditingRecipe({
            ...recipe,
            title: recipe.title,
            category_id: recipe.category_id || '',
            description: recipe.description,
            cook_time_minutes:
                recipe.cook_time_minutes ?? recipe.cookingTime ?? '',
            image_url: recipe.image_url || recipe.image || '',
            servings: recipe.servings || 1,
            difficulty: String(recipe.difficulty || 'easy').toLowerCase(),
            ingredients: editableIngredients.length
                ? editableIngredients
                : [{ ingredient_name: '', quantity: null, unit: null }],
            steps: recipe.steps.length
                ? [...recipe.steps]
                : [''],
            dietary_preferences: recipe.dietary_preferences || [],
            allergens: recipe.allergens || []
        });

        setImagePreview(recipe.image || '');
        setImageFile(null);
        setModalError('');
        setMessage('');
        setError('');
    };

    const closeEdit = () => {
        if (imagePreview?.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        setEditingRecipe(null);
        setImagePreview('');
        setImageFile(null);
        setModalError('');
    };

    const updateEditField = (field, value) => {
        setEditingRecipe((current) => ({
            ...current,
            [field]: value
        }));
    };

    const updateListItem = (field, index, value) => {
        setEditingRecipe((current) => {
            const list = [...current[field]];

            if (field === 'ingredients') {
                const currentItem = list[index];
                list[index] =
                    typeof currentItem === 'object' && currentItem !== null
                        ? { ...currentItem, ingredient_name: value }
                        : { ingredient_name: value, quantity: null, unit: null };
            } else {
                list[index] = value;
            }

            return {
                ...current,
                [field]: list
            };
        });
    };

    const addListItem = (field) => {
        setEditingRecipe((current) => ({
            ...current,
            [field]: [
                ...current[field],
                field === 'ingredients'
                    ? { ingredient_name: '', quantity: null, unit: null }
                    : ''
            ]
        }));
    };

    const removeListItem = (field, index) => {
        setEditingRecipe((current) => ({
            ...current,
            [field]: current[field].filter(
                (_, itemIndex) => itemIndex !== index
            )
        }));
    };

    const moveListItem = (field, index, direction) => {
        setEditingRecipe((current) => {
            const list = [...current[field]];
            const target = index + direction;

            if (target < 0 || target >= list.length) {
                return current;
            }

            [list[index], list[target]] =
                [list[target], list[index]];

            return {
                ...current,
                [field]: list
            };
        });
    };

    const toggleArrayValue = (field, value) => {
        setEditingRecipe((current) => {
            const values = current[field] || [];

            return {
                ...current,
                [field]: values.includes(value)
                    ? values.filter((item) => item !== value)
                    : [...values, value]
            };
        });
    };

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';

        if (!file) return;

        const isImageFile =
            file.type.startsWith('image/') ||
            /\.(jpe?g|png|webp|gif)$/i.test(file.name);

        if (!isImageFile) {
            setModalError('Please choose a JPG, PNG, or WEBP image file.');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setModalError('Image size must not exceed 5 MB.');
            return;
        }

        if (imagePreview?.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        const previewUrl = URL.createObjectURL(file);
        setImageFile(file);
        setImagePreview(previewUrl);
        setModalError('');
        setError('');
    };

    const removeImage = () => {
        if (imagePreview?.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        setImageFile(null);
        setImagePreview('');
        updateEditField('image_url', '');
        setModalError('');
    };

    // Upload recipe image and convert the returned path
    // into a complete image URL.
    const uploadRecipeImage = async () => {
        if (!imageFile) {
            return getImageUrl(editingRecipe.image_url || '');
        }

        const formData = new FormData();
        formData.append('file', imageFile);

        setUploading(true);

        try {
            const response = await apiRequest('/uploads/image', {
                method: 'POST',
                body: formData
            });

            const uploadedImage =
                response?.image_url ||
                response?.url ||
                response?.file_url ||
                '';

            if (!uploadedImage) {
                throw new Error(
                    'Image URL was not returned by the server.'
                );
            }

            return getImageUrl(uploadedImage);
        } finally {
            setUploading(false);
        }
    };

    // Save edited recipe.
    const saveRecipe = async (event) => {
        event.preventDefault();

        if (!editingRecipe?.title?.trim()) {
            setModalError('Please enter a recipe name.');
            return;
        }

        if (!editingRecipe.category_id) {
            setModalError('Please select a category.');
            return;
        }

        const ingredients = editingRecipe.ingredients
            .map((item) => {
                const name = (
                    typeof item === 'string'
                        ? item
                        : item?.ingredient_name || ''
                ).trim();

                if (!name) return null;

                return {
                    ingredient_name: name,
                    quantity:
                        typeof item === 'object' && item !== null
                            ? (item.quantity ?? null)
                            : null,
                    unit:
                        typeof item === 'object' && item !== null
                            ? (item.unit ?? null)
                            : null
                };
            })
            .filter(Boolean);

        const steps = editingRecipe.steps
            .map((item) => item.trim())
            .filter(Boolean);

        if (!ingredients.length || !steps.length) {
            setModalError(
                'Please add at least one ingredient and one instruction.'
            );
            return;
        }

        setSaving(true);
        setModalError('');
        setError('');
        setMessage('');

        try {
            const imageUrl = await uploadRecipeImage();

            const payload = {
                title: editingRecipe.title.trim(),
                description: editingRecipe.description || '',
                category_id: Number(editingRecipe.category_id),
                image_url: imageUrl || null,
                cook_time_minutes:
                    Number(editingRecipe.cook_time_minutes) || 0,
                servings: Number(editingRecipe.servings) || 1,
                difficulty: String(
                    editingRecipe.difficulty || 'easy'
                ).toLowerCase(),
                ingredients,
                steps: steps.map((instruction, index) => ({
                    step_number: index + 1,
                    instruction
                }))
            };

            await apiRequest(`/recipes/${editingRecipe.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            setMessage(
                'Your recipe has been updated successfully.'
            );

            closeEdit();
            await loadRecipes();
        } catch (err) {
            setModalError(
                err.message || 'Unable to update this recipe.'
            );
        } finally {
            setSaving(false);
        }
    };

    // First submission attempt.
    const handleSubmitRecipe = async (recipe) => {
        setError('');
        setMessage('');
        setSubmittingId(recipe.id);

        try {
            await submitRecipe(recipe.id, false);

            setMessage(
                'Your recipe has been submitted successfully.'
            );

            await loadRecipes();
        } catch (err) {
            const duplicate = getDuplicateDetails(err);

            if (duplicate) {
                setDuplicateModal({
                    recipe,
                    matches: duplicate.matches || [],
                    message:
                        duplicate.message ||
                        'A recipe with this name already exists. Please review it before submitting.'
                });
            } else {
                setError(
                    err.message ||
                    'Unable to submit your recipe. Please try again.'
                );
            }
        } finally {
            setSubmittingId(null);
        }
    };

    // Continue submission after duplicate confirmation.
    const continueWithDuplicate = async () => {
        if (!duplicateModal?.recipe) return;

        const recipe = duplicateModal.recipe;

        setSubmittingId(recipe.id);
        setDuplicateModal(null);
        setError('');
        setMessage('');

        try {
            await submitRecipe(recipe.id, true);

            setMessage(
                'Your recipe has been submitted successfully.'
            );

            await loadRecipes();
        } catch (err) {
            setError(
                err.message || 'Unable to submit your recipe.'
            );
        } finally {
            setSubmittingId(null);
        }
    };

    // Delete recipe.
    const deleteRecipe = async (recipe) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${recipe.title}"?`
        );

        if (!confirmed) return;

        setDeletingId(recipe.id);
        setError('');
        setMessage('');

        try {
            await apiRequest(`/recipes/${recipe.id}`, {
                method: 'DELETE'
            });

            setRecipes((current) =>
                current.filter(
                    (item) => item.id !== recipe.id
                )
            );

            setMessage('Recipe deleted successfully.');
        } catch (err) {
            setError(
                err.message || 'Unable to delete this recipe.'
            );
        } finally {
            setDeletingId(null);
        }
    };

    const recipeRating = (recipe) =>
        Number(recipe.average_rating || recipe.rating || 0);

    const reviewCount = (recipe) =>
        Number(recipe.review_count || recipe.total_reviews || 0);

    return (
        <main className="my-recipes-page">

            {/* Hero Section */}
            <section
                className="my-recipes-hero"
                style={{
                    backgroundImage: `url(${MyRecipesHero})`
                }}
            >
                <div className="my-recipes-hero-content">
                    <span className="my-recipes-eyebrow">
                        Your Personal Recipe Workspace
                    </span>

                    <h1>My Recipes</h1>

                    <p>
                        Your culinary creations, all in one place. Manage your recipes,
                        <br className="desktop-break" />
                        make changes and share your favourite dishes with the community.
                    </p>

                    <div className="my-recipes-hero-actions">
                        <Link
                            to="/create-recipe"
                            className="my-recipes-primary-btn"
                        >
                            <Icon name="plus" size={18} />
                            Create New Recipe
                        </Link>

                        <Link
                            to="/recipes"
                            className="my-recipes-outline-btn"
                        >
                            Explore Recipes
                            <Icon name="arrow" size={17} />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Alerts */}
            {(message || error) && (
                <div
                    className={`my-recipes-alert ${
                        error ? 'error' : 'success'
                    }`}
                >
                    <span>{error || message}</span>

                    <button
                        type="button"
                        onClick={() => {
                            setMessage('');
                            setError('');
                        }}
                        aria-label="Close message"
                    >
                        <Icon name="close" size={17} />
                    </button>
                </div>
            )}

            {/* Overview */}
            <section className="my-recipes-overview">

                <div className="my-recipes-overview-intro">
                    <div className="my-recipes-overview-icon">
                        <Icon name="chef" size={42} />
                    </div>

                    <div>
                        <h2>Your Collection</h2>
                        <p>Track your recipe journey</p>
                    </div>
                </div>

                <div className="my-recipes-stat">
                    <span className="my-recipes-stat-icon">
                        <Icon name="chef" size={30} />
                    </span>

                    <div>
                        <strong>{counts.All}</strong>
                        <span>Total Recipes</span>
                    </div>
                </div>

                <div className="my-recipes-stat">
                    <span className="my-recipes-stat-icon">
                        <Icon name="heart" size={30} />
                    </span>

                    <div>
                        <strong>{counts.Draft}</strong>
                        <span>Draft Recipes</span>
                    </div>
                </div>

                <div className="my-recipes-stat">
                    <span className="my-recipes-stat-icon">
                        <Icon name="star" size={30} />
                    </span>

                    <div>
                        <strong>{counts.Pending}</strong>
                        <span>Pending Review</span>
                    </div>
                </div>

                <div className="my-recipes-stat">
                    <span className="my-recipes-stat-icon">
                        <Icon name="thumb" size={30} />
                    </span>

                    <div>
                        <strong>{counts.Approved}</strong>
                        <span>Approved</span>
                    </div>
                </div>

            </section>

            {/* Recipe Collection */}
            <section className="my-recipes-collection">

                <div className="my-recipes-collection-heading">
                    <div>
                        <h2>
                            <Icon name="star" size={25} />
                            Your Recipe Collection
                        </h2>

                        <p>
                            Explore all your recipes and manage them here.
                        </p>
                    </div>

                    <div className="my-recipes-toolbar">

                        <label className="my-recipes-select-wrap">
                            <span className="sr-only">
                                Filter recipes
                            </span>

                            <select
                                value={activeFilter}
                                onChange={(event) =>
                                    setActiveFilter(event.target.value)
                                }
                            >
                                {[
                                    'All',
                                    'Draft',
                                    'Pending',
                                    'Approved',
                                    'Rejected'
                                ].map((item) => (
                                    <option key={item} value={item}>
                                        {item === 'All'
                                            ? 'All Recipes'
                                            : item}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="my-recipes-select-wrap sort-select">
                            <span className="sr-only">
                                Sort recipes
                            </span>

                            <select
                                value={sortOrder}
                                onChange={(event) =>
                                    setSortOrder(event.target.value)
                                }
                            >
                                <option>Recent First</option>
                                <option>Oldest First</option>
                                <option>Name A-Z</option>
                                <option>Name Z-A</option>
                            </select>
                        </label>

                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="my-recipes-filter-tabs">
                    {[
                        'All',
                        'Draft',
                        'Pending',
                        'Approved',
                        'Rejected'
                    ].map((filter) => (
                        <button
                            key={filter}
                            type="button"
                            className={
                                activeFilter === filter ? 'active' : ''
                            }
                            onClick={() => setActiveFilter(filter)}
                        >
                            {filter === 'All'
                                ? 'All Recipes'
                                : filter}

                            <span>{counts[filter]}</span>
                        </button>
                    ))}
                </div>

                {/* Loading */}
                {loading ? (
                    <div className="my-recipes-state">
                        <span className="my-recipes-loader" />
                        <h3>Loading your recipes...</h3>
                        <p>
                            Please wait while we prepare your collection.
                        </p>
                    </div>

                ) : filteredRecipes.length === 0 ? (

                    /* Empty State */
                    <div className="my-recipes-state">
                        <div className="my-recipes-empty-icon">
                            <Icon name="chef" size={42} />
                        </div>

                        <h3>
                            {activeFilter === 'All'
                                ? 'Your recipe collection is waiting'
                                : `No ${activeFilter.toLowerCase()} recipes`}
                        </h3>

                        <p>
                            {activeFilter === 'All'
                                ? 'Create your first recipe and start building your collection.'
                                : 'Try another filter or add a new recipe to your collection.'}
                        </p>

                        <Link
                            to="/create-recipe"
                            className="my-recipes-primary-btn"
                        >
                            <Icon name="plus" size={17} />
                            Create New Recipe
                        </Link>
                    </div>

                ) : (

                    /* Recipe Cards */
                    <div className="my-recipes-grid">

                        {filteredRecipes.map((recipe) => (
                            <article
                                className="my-recipe-card"
                                key={recipe.id}
                            >
                                <div className="my-recipe-image-wrap">

                                    {recipe.image ? (
                                        <img
                                            key={recipe.image}
                                            src={recipe.image}
                                            alt={recipe.title}
                                            className="my-recipe-image"
                                            onLoad={(event) => {
                                                event.currentTarget.style.display =
                                                    'block';

                                                const placeholder =
                                                    event.currentTarget
                                                        .nextElementSibling;

                                                if (placeholder) {
                                                    placeholder.style.display =
                                                        'none';
                                                }
                                            }}
                                            onError={(event) => {
                                                event.currentTarget.style.display =
                                                    'none';

                                                const placeholder =
                                                    event.currentTarget
                                                        .nextElementSibling;

                                                if (placeholder) {
                                                    placeholder.style.display =
                                                        'grid';
                                                }
                                            }}
                                        />
                                    ) : null}

                                    <div
                                        className="my-recipe-image-placeholder"
                                        style={{
                                            display: recipe.image
                                                ? 'none'
                                                : 'grid'
                                        }}
                                    >
                                        <Icon name="chef" size={42} />
                                        <span>No recipe image</span>
                                    </div>

                                    <span className="my-recipe-category">
                                        {recipe.categoryName}
                                    </span>

                                    <span
                                        className={`my-recipe-status ${recipe.status.toLowerCase()}`}
                                    >
                                        {recipe.status}
                                    </span>

                                </div>

                                <div className="my-recipe-card-body">

                                    <h3 title={recipe.title}>
                                        {recipe.title}
                                    </h3>

                                    <div className="my-recipe-meta">

                                        <span className="my-recipe-rating">
                                            <Icon name="star" size={16} />
                                            {recipeRating(recipe).toFixed(1)}
                                        </span>

                                        <span>
                                            ({reviewCount(recipe)} reviews)
                                        </span>

                                        {recipe.cookingTime > 0 && (
                                            <span className="my-recipe-time">
                                                <Icon name="clock" size={14} />
                                                {recipe.cookingTime} min
                                            </span>
                                        )}

                                    </div>

                                    {recipe.moderatorReason &&
                                        recipe.status === 'Rejected' && (
                                            <p className="my-recipe-feedback">
                                                <strong>
                                                    Moderator feedback:
                                                </strong>{' '}
                                                {recipe.moderatorReason}
                                            </p>
                                        )}

                                    <div className="my-recipe-actions">

                                        {[
                                            'Draft',
                                            'Rejected'
                                        ].includes(recipe.status) && (
                                            <button
                                                type="button"
                                                className="recipe-action-submit"
                                                onClick={() =>
                                                    handleSubmitRecipe(recipe)
                                                }
                                                disabled={
                                                    submittingId === recipe.id ||
                                                    deletingId === recipe.id
                                                }
                                            >
                                                {submittingId === recipe.id
                                                    ? 'Submitting...'
                                                    : 'Submit for Review'}
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            className="recipe-action-edit"
                                            onClick={() => openEdit(recipe)}
                                        >
                                            <Icon name="edit" size={15} />
                                            Edit
                                        </button>

                                        <Link
                                            to={`/recipes/${recipe.id}`}
                                            className="recipe-action-view"
                                        >
                                            <Icon name="eye" size={15} />
                                            View
                                        </Link>

                                        <button
                                            type="button"
                                            className="recipe-action-delete"
                                            onClick={() =>
                                                deleteRecipe(recipe)
                                            }
                                            disabled={
                                                deletingId === recipe.id ||
                                                submittingId === recipe.id
                                            }
                                        >
                                            <Icon name="trash" size={15} />

                                            {deletingId === recipe.id
                                                ? 'Deleting'
                                                : 'Delete'}
                                        </button>

                                    </div>
                                </div>
                            </article>
                        ))}

                        <Link
                            to="/create-recipe"
                            className="my-recipe-add-card"
                        >
                            <span className="my-recipe-add-icon">
                                <Icon name="plus" size={30} />
                            </span>

                            <strong>Create a New Recipe</strong>
                            <span>
                                Share another delicious creation
                            </span>
                        </Link>

                    </div>
                )}

            </section>

            {/* Bottom Banner */}
            <section className="my-recipes-bottom-banner">
                <span className="my-recipes-leaf-decoration">✦</span>
                <span className="my-recipes-bottom-line" />
                <Icon name="chef" size={31} />
                <p>Good food brings people together.</p>
                <span className="my-recipes-bottom-line" />
                <span className="my-recipes-leaf-decoration">✦</span>
            </section>

            {/* Edit Recipe Modal */}
            {editingRecipe && (
                <div
                    className="my-recipes-modal-backdrop"
                    role="presentation"
                >
                    <section
                        className="my-recipes-edit-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-recipe-title"
                    >
                        <div className="my-recipes-modal-header">
                            <div>
                                <span className="my-recipes-eyebrow">
                                    Recipe Workspace
                                </span>

                                <h2 id="edit-recipe-title">
                                    Edit Your Recipe
                                </h2>

                                <p>
                                    Update your recipe details and save your changes.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="my-recipes-modal-close"
                                onClick={closeEdit}
                                aria-label="Close edit form"
                            >
                                <Icon name="close" size={21} />
                            </button>
                        </div>

                        <form
                            className="my-recipes-edit-form"
                            onSubmit={saveRecipe}
                        >

                            {modalError && (
                                <div className="my-recipes-alert error my-recipes-modal-alert">
                                    <span>{modalError}</span>
                                    <button
                                        type="button"
                                        onClick={() => setModalError('')}
                                        aria-label="Close error message"
                                    >
                                        <Icon name="close" size={17} />
                                    </button>
                                </div>
                            )}

                            <div className="my-recipes-form-grid">

                                <label className="my-recipes-field full">
                                    Recipe Name

                                    <input
                                        type="text"
                                        value={editingRecipe.title}
                                        onChange={(event) =>
                                            updateEditField(
                                                'title',
                                                event.target.value
                                            )
                                        }
                                        placeholder="Enter recipe name"
                                        required
                                    />
                                </label>

                                <label className="my-recipes-field">
                                    Category

                                    <select
                                        value={editingRecipe.category_id}
                                        onChange={(event) =>
                                            updateEditField(
                                                'category_id',
                                                event.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="">
                                            Select category
                                        </option>

                                        {categories.map((category) => (
                                            <option
                                                key={category.id}
                                                value={category.id}
                                            >
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="my-recipes-field">
                                    Cooking Time (minutes)

                                    <input
                                        type="number"
                                        min="1"
                                        value={editingRecipe.cook_time_minutes}
                                        onChange={(event) =>
                                            updateEditField(
                                                'cook_time_minutes',
                                                event.target.value
                                            )
                                        }
                                        placeholder="e.g. 30"
                                    />
                                </label>

                                <label className="my-recipes-field">
                                    Servings

                                    <input
                                        type="number"
                                        min="1"
                                        value={editingRecipe.servings}
                                        onChange={(event) =>
                                            updateEditField(
                                                'servings',
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label className="my-recipes-field">
                                    Difficulty

                                    <select
                                        value={editingRecipe.difficulty}
                                        onChange={(event) =>
                                            updateEditField(
                                                'difficulty',
                                                event.target.value
                                            )
                                        }
                                    >
                                        <option value="easy">Easy</option>
                                        <option value="medium">Medium</option>
                                        <option value="hard">Hard</option>
                                    </select>
                                </label>

                                <label className="my-recipes-field full">
                                    Description

                                    <textarea
                                        rows="3"
                                        value={editingRecipe.description}
                                        onChange={(event) =>
                                            updateEditField(
                                                'description',
                                                event.target.value
                                            )
                                        }
                                        placeholder="Describe your recipe..."
                                    />
                                </label>

                            </div>

                            {/* Recipe Image */}
                            <div className="my-recipes-form-section">
                                <h3>Recipe Image</h3>

                                <div className="my-recipes-image-editor">

                                    {imagePreview ? (
                                        <img
                                            key={imagePreview}
                                            src={imagePreview}
                                            alt="Recipe preview"
                                            className="my-recipes-preview-img"
                                            onError={() => {
                                                setImagePreview('');
                                                setModalError(
                                                    'Unable to preview the selected image.'
                                                );
                                            }}
                                        />
                                    ) : (
                                        <div className="my-recipes-image-placeholder">
                                            <Icon name="upload" size={28} />
                                            <span>No image selected</span>
                                        </div>
                                    )}

                                    <div className="my-recipes-image-controls">

                                        <label
                                            className="my-recipes-upload-btn"
                                            htmlFor="my-recipes-edit-image"
                                        >
                                            <Icon name="upload" size={17} />
                                            Choose Image

                                            <input
                                                id="my-recipes-edit-image"
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp,image/*"
                                                onChange={handleImageChange}
                                            />
                                        </label>

                                        <button
                                            type="button"
                                            className="my-recipes-remove-image"
                                            onClick={removeImage}
                                        >
                                            Remove Image
                                        </button>

                                    </div>
                                </div>
                            </div>

                            {/* Ingredients */}
                            <div className="my-recipes-form-section">

                                <div className="my-recipes-section-title">
                                    <h3>Ingredients</h3>

                                    <button
                                        type="button"
                                        className="my-recipes-add-item"
                                        onClick={() =>
                                            addListItem('ingredients')
                                        }
                                    >
                                        <Icon name="plus" size={15} />
                                        Add Ingredient
                                    </button>
                                </div>

                                <div className="my-recipes-edit-list">

                                    {editingRecipe.ingredients.map(
                                        (ingredient, index) => (
                                            <div
                                                className="my-recipes-edit-list-row"
                                                key={`ingredient-${index}`}
                                            >
                                                <span className="my-recipes-item-number">
                                                    {index + 1}
                                                </span>

                                                <input
                                                    type="text"
                                                    value={
                                                        typeof ingredient === 'string'
                                                            ? ingredient
                                                            : ingredient?.ingredient_name || ''
                                                    }
                                                    onChange={(event) =>
                                                        updateListItem(
                                                            'ingredients',
                                                            index,
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder="Enter ingredient"
                                                />

                                                <button
                                                    type="button"
                                                    title="Move up"
                                                    onClick={() =>
                                                        moveListItem(
                                                            'ingredients',
                                                            index,
                                                            -1
                                                        )
                                                    }
                                                    disabled={index === 0}
                                                >
                                                    ↑
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Move down"
                                                    onClick={() =>
                                                        moveListItem(
                                                            'ingredients',
                                                            index,
                                                            1
                                                        )
                                                    }
                                                    disabled={
                                                        index ===
                                                        editingRecipe.ingredients.length - 1
                                                    }
                                                >
                                                    ↓
                                                </button>

                                                <button
                                                    type="button"
                                                    className="remove-item"
                                                    title="Remove ingredient"
                                                    onClick={() =>
                                                        removeListItem(
                                                            'ingredients',
                                                            index
                                                        )
                                                    }
                                                >
                                                    <Icon
                                                        name="trash"
                                                        size={16}
                                                    />
                                                </button>
                                            </div>
                                        )
                                    )}

                                </div>
                            </div>

                            {/* Cooking Instructions */}
                            <div className="my-recipes-form-section">

                                <div className="my-recipes-section-title">
                                    <h3>Cooking Instructions</h3>

                                    <button
                                        type="button"
                                        className="my-recipes-add-item"
                                        onClick={() =>
                                            addListItem('steps')
                                        }
                                    >
                                        <Icon name="plus" size={15} />
                                        Add Step
                                    </button>
                                </div>

                                <div className="my-recipes-edit-list">

                                    {editingRecipe.steps.map(
                                        (step, index) => (
                                            <div
                                                className="my-recipes-edit-list-row instruction-row"
                                                key={`step-${index}`}
                                            >
                                                <span className="my-recipes-item-number">
                                                    {index + 1}
                                                </span>

                                                <textarea
                                                    rows="2"
                                                    value={step}
                                                    onChange={(event) =>
                                                        updateListItem(
                                                            'steps',
                                                            index,
                                                            event.target.value
                                                        )
                                                    }
                                                    placeholder="Describe this cooking step"
                                                />

                                                <button
                                                    type="button"
                                                    title="Move up"
                                                    onClick={() =>
                                                        moveListItem(
                                                            'steps',
                                                            index,
                                                            -1
                                                        )
                                                    }
                                                    disabled={index === 0}
                                                >
                                                    ↑
                                                </button>

                                                <button
                                                    type="button"
                                                    title="Move down"
                                                    onClick={() =>
                                                        moveListItem(
                                                            'steps',
                                                            index,
                                                            1
                                                        )
                                                    }
                                                    disabled={
                                                        index ===
                                                        editingRecipe.steps.length - 1
                                                    }
                                                >
                                                    ↓
                                                </button>

                                                <button
                                                    type="button"
                                                    className="remove-item"
                                                    title="Remove step"
                                                    onClick={() =>
                                                        removeListItem(
                                                            'steps',
                                                            index
                                                        )
                                                    }
                                                >
                                                    <Icon
                                                        name="trash"
                                                        size={16}
                                                    />
                                                </button>
                                            </div>
                                        )
                                    )}

                                </div>
                            </div>

                            {/* Dietary Preferences */}
                            <div className="my-recipes-form-section">
                                <h3>Dietary Preferences</h3>

                                <div className="my-recipes-option-grid">

                                    {dietaryOptions.map((option) => (
                                        <label
                                            key={option}
                                            className="my-recipes-check-option"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={
                                                    (
                                                        editingRecipe.dietary_preferences ||
                                                        []
                                                    ).includes(option)
                                                }
                                                onChange={() =>
                                                    toggleArrayValue(
                                                        'dietary_preferences',
                                                        option
                                                    )
                                                }
                                            />

                                            <span>{option}</span>
                                        </label>
                                    ))}

                                </div>
                            </div>

                            {/* Allergens */}
                            <div className="my-recipes-form-section">
                                <h3>Allergens</h3>

                                <div className="my-recipes-option-grid">

                                    {allergenOptions.map((option) => (
                                        <label
                                            key={option}
                                            className="my-recipes-check-option"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={
                                                    (
                                                        editingRecipe.allergens ||
                                                        []
                                                    ).includes(option)
                                                }
                                                onChange={() =>
                                                    toggleArrayValue(
                                                        'allergens',
                                                        option
                                                    )
                                                }
                                            />

                                            <span>{option}</span>
                                        </label>
                                    ))}

                                </div>
                            </div>

                            {/* Modal Actions */}
                            <div className="my-recipes-modal-actions">

                                <button
                                    type="button"
                                    className="my-recipes-cancel-btn"
                                    onClick={closeEdit}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="my-recipes-save-btn"
                                    disabled={saving || uploading}
                                >
                                    {saving || uploading
                                        ? 'Saving...'
                                        : 'Save Changes'}
                                </button>

                            </div>

                        </form>
                    </section>
                </div>
            )}

            {/* Duplicate Recipe Warning Modal */}
            {duplicateModal && (
                <div className="my-recipes-modal-backdrop">

                    <section
                        className="duplicate-recipe-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="duplicate-recipe-title"
                    >

                        <div className="duplicate-recipe-header">
                            <div>
                                <span className="my-recipes-eyebrow">
                                    Submission Check
                                </span>

                                <h2 id="duplicate-recipe-title">
                                    Possible Duplicate Recipe
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setDuplicateModal(null)
                                }
                                aria-label="Close duplicate warning"
                            >
                                <Icon name="close" size={20} />
                            </button>
                        </div>

                        <p className="duplicate-recipe-message">
                            {duplicateModal.message}
                        </p>

                        <h3>Existing matching recipes</h3>

                        {duplicateModal.matches.length > 0 ? (

                            <div className="duplicate-recipe-list">

                                {duplicateModal.matches.map((match) => (
                                    <div
                                        className="duplicate-recipe-item"
                                        key={match.id}
                                    >
                                        <div>
                                            <strong>
                                                {match.title}
                                            </strong>

                                            <span>
                                                Status: {getStatus(match.status)}
                                            </span>
                                        </div>

                                        <Link
                                            to={`/recipes/${match.id}`}
                                            onClick={() =>
                                                setDuplicateModal(null)
                                            }
                                        >
                                            View Recipe
                                        </Link>
                                    </div>
                                ))}

                            </div>

                        ) : (
                            <p>
                                No matching recipe details are available.
                            </p>
                        )}

                        <div className="duplicate-recipe-actions">

                            <button
                                type="button"
                                className="duplicate-cancel-btn"
                                onClick={() =>
                                    setDuplicateModal(null)
                                }
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="duplicate-continue-btn"
                                onClick={continueWithDuplicate}
                            >
                                Continue Anyway
                            </button>

                        </div>

                    </section>
                </div>
            )}

        </main>
    );
}
