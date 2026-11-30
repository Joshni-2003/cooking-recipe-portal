
import { useState, useEffect } from 'react';
import IngredientEditor from '../components/IngredientEditor';
import InstructionEditor from '../components/InstructionEditor';

import {
    getCategories,
    getTags,
    assignRecipeTag,
    createRecipe as createBackendRecipe,
    uploadRecipeImage
} from '../services/portalApi';

import { getImageUrl } from '../api';
import './CreateRecipe.css';

const dietaryOptions = [
    'Vegetarian',
    'Vegan',
    'Gluten-Free',
    'Dairy-Free',
    'Healthy'
];

const allergenOptions = [
    'Milk',
    'Eggs',
    'Fish',
    'Shellfish',
    'Soy',
    'Peanuts',
    'Tree Nuts',
    'Wheat'
];

function CreateRecipe() {
    const [categories, setCategories] = useState([]);
    const [tags, setTags] = useState([]);

    const [recipeName, setRecipeName] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');
    const [prepTime, setPrepTime] = useState('');
    const [cookTime, setCookTime] = useState('');
    const [servings, setServings] = useState('');
    const [difficulty, setDifficulty] = useState('Easy');

    const [ingredients, setIngredients] = useState([]);
    const [instructions, setInstructions] = useState([]);

    const [dietary, setDietary] = useState([]);
    const [allergens, setAllergens] = useState([]);
    const [selectedTags, setSelectedTags] = useState([]);

    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState('');

    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(true);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [submissionEnabled, setSubmissionEnabled] = useState(true);

    useEffect(() => {
        loadFormData();
        loadSubmissionSettings();
    }, []);

    async function loadFormData() {
        try {
            const categoryResponse = await getCategories();
            const tagResponse = await getTags();

            setCategories(
                Array.isArray(categoryResponse)
                    ? categoryResponse
                    : categoryResponse?.categories || []
            );

            setTags(
                Array.isArray(tagResponse)
                    ? tagResponse
                    : tagResponse?.tags || []
            );
        } catch (err) {
            console.error('Error loading recipe form data:', err);
            setError('Unable to load categories and tags.');
        } finally {
            setPageLoading(false);
        }
    }

    function loadSubmissionSettings() {
        try {
            const savedSettings = localStorage.getItem(
                'recipe-admin-settings'
            );

            if (savedSettings) {
                const settings = JSON.parse(savedSettings);

                setSubmissionEnabled(
                    settings.recipeSubmissions !== false
                );
            }
        } catch (err) {
            console.error('Error reading recipe settings:', err);
        }
    }

    function handleDietaryChange(value) {
        setDietary(prev =>
            prev.includes(value)
                ? prev.filter(item => item !== value)
                : [...prev, value]
        );
    }

    function handleAllergenChange(value) {
        setAllergens(prev =>
            prev.includes(value)
                ? prev.filter(item => item !== value)
                : [...prev, value]
        );
    }

    function handleTagChange(tagId) {
        setSelectedTags(prev =>
            prev.includes(tagId)
                ? prev.filter(id => id !== tagId)
                : [...prev, tagId]
        );
    }

    function handleImageChange(event) {
        const selectedFile = event.target.files?.[0];

        if (!selectedFile) return;

        setError('');
        setSuccess('');

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(selectedFile.type)) {
            setError('Please select a JPG, PNG or WEBP image.');
            event.target.value = '';
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5 MB.');
            event.target.value = '';
            return;
        }

        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        setImage(selectedFile);
        setImagePreview(URL.createObjectURL(selectedFile));
    }

    function removeImage() {
        if (imagePreview && imagePreview.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        setImage(null);
        setImagePreview('');

        const imageInput = document.getElementById('cr-image-input');

        if (imageInput) {
            imageInput.value = '';
        }
    }

    function validateForm() {
        if (!recipeName.trim()) {
            return 'Please enter a recipe name.';
        }

        if (recipeName.trim().length < 3) {
            return 'Recipe name must contain at least 3 characters.';
        }

        if (!description.trim()) {
            return 'Please enter a recipe description.';
        }

        if (!category) {
            return 'Please select a recipe category.';
        }

        if (prepTime === '' || Number(prepTime) < 0) {
            return 'Please enter a valid preparation time.';
        }

        if (cookTime === '' || Number(cookTime) < 0) {
            return 'Please enter a valid cooking time.';
        }

        if (!servings || Number(servings) < 1) {
            return 'Please enter the number of servings.';
        }

        if (!ingredients.length) {
            return 'Please add at least one ingredient.';
        }

        const invalidIngredient = ingredients.some(
            item =>
                !item.name?.trim() ||
                item.quantity === '' ||
                Number(item.quantity) <= 0
        );

        if (invalidIngredient) {
            return 'Please enter a name and valid quantity for every ingredient.';
        }

        if (!instructions.length) {
            return 'Please add at least one instruction.';
        }

        const invalidInstruction = instructions.some(
            item => !item.trim()
        );

        if (invalidInstruction) {
            return 'Please complete every cooking instruction.';
        }

        return '';
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        setSuccess('');

        if (!submissionEnabled) {
            setError(
                'Recipe submissions are disabled by the administrator.'
            );
            return;
        }

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setLoading(true);

        try {
            let uploadedImage = null;

            // Upload the image if the user selected one.
            if (image) {
                const uploadResponse = await uploadRecipeImage(image);

                const imagePath =
                    uploadResponse?.image_url ||
                    uploadResponse?.url ||
                    uploadResponse?.filename ||
                    '';

                if (imagePath) {
                    uploadedImage = getImageUrl(imagePath);
                }
            }

            // Convert frontend ingredient objects
            // into the backend IngredientCreate format.
            const formattedIngredients = ingredients.map(item => ({
                ingredient_name: item.name.trim(),
                quantity: String(item.quantity),
                unit: item.unit || null
            }));

            // Convert frontend instruction strings
            // into the backend StepCreate format.
            const formattedSteps = instructions.map(
                (instruction, index) => ({
                    step_number: index + 1,
                    instruction: instruction.trim()
                })
            );

            // Send only fields supported by RecipeCreate.
            const recipeData = {
                title: recipeName.trim(),
                description: description.trim(),
                category_id: Number(category),
                image_url: uploadedImage,
                prep_time_minutes: Number(prepTime),
                cook_time_minutes: Number(cookTime),
                servings: Number(servings),
                difficulty: difficulty.toLowerCase(),
                ingredients: formattedIngredients,
                steps: formattedSteps
            };

            console.log('Recipe data being sent:', recipeData);

            const createdRecipe = await createBackendRecipe(recipeData);

            const recipeId =
                createdRecipe?.id ||
                createdRecipe?.recipe_id ||
                createdRecipe?.recipe?.id;

            // Assign selected tags after recipe creation.
            if (recipeId && selectedTags.length > 0) {
                await Promise.all(
                    selectedTags.map(tagId =>
                        assignRecipeTag(recipeId, tagId)
                    )
                );
            }

            setSuccess(
                'Your recipe has been saved successfully as a draft.'
            );

            setRecipeName('');
            setDescription('');
            setCategory('');
            setPrepTime('');
            setCookTime('');
            setServings('');
            setDifficulty('Easy');

            setIngredients([]);
            setInstructions([]);
            setDietary([]);
            setAllergens([]);
            setSelectedTags([]);

            removeImage();

            window.scrollTo({ top: 0, behavior: 'smooth' });

        } catch (err) {
            console.error('Recipe creation error:', err);

            const detail = err?.response?.data?.detail;

            if (Array.isArray(detail)) {
                setError(
                    detail.map(item => {
                        const field = item.loc?.slice(1).join('.');
                        return `${field || 'Field'}: ${item.msg}`;
                    }).join(' | ')
                );
            } else {
                setError(
                    detail ||
                    err?.message ||
                    'Unable to save your recipe. Please try again.'
                );
            }
        } finally {
            setLoading(false);
        }
    }

    if (pageLoading) {
        return (
            <div className="cr-page">
                <div className="cr-loading">
                    <p>Loading recipe form...</p>
                </div>
            </div>
        );
    }

    return (
        <main className="cr-page">
            <div className="cr-container">

                {/* Hero */}
                <header className="cr-hero">
                    <p className="cr-eyebrow">RECIPE PORTAL</p>

                    <h1>Create Your Recipe</h1>

                    <p className="cr-hero-description">
                        Share your favorite flavors, ingredients and cooking
                        methods with the community.
                    </p>
                </header>

                {/* Intro */}
                <section className="cr-intro">
                    <div className="cr-intro-card">
                        <div className="cr-intro-content">
                            <span className="cr-intro-label">
                                YOUR RECIPE STUDIO
                            </span>

                            <h2>Bring your recipe to life</h2>

                            <p>
                                Add the details, ingredients and instructions
                                to make your recipe easy for everyone to follow.
                            </p>
                        </div>

                        <div className="cr-intro-badge">
                            <span>Recipe Creation</span>
                            <strong>01</strong>
                        </div>
                    </div>
                </section>

                {/* Alerts */}
                {error && (
                    <div className="cr-alert cr-alert-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="cr-alert cr-alert-success">
                        {success}
                    </div>
                )}

                {!submissionEnabled && (
                    <div className="cr-alert cr-alert-warning">
                        Recipe submissions are currently disabled by the administrator.
                    </div>
                )}

                {/* Main form */}
                <form
                    className="cr-form"
                    onSubmit={handleSubmit}
                >

                    {/* Basic information */}
                    <section className="cr-section">
                        <div className="cr-section-heading">
                            <span className="cr-section-number">01</span>

                            <div>
                                <h2>Recipe Details</h2>
                                <p>
                                    Start with the basic information about your dish.
                                </p>
                            </div>
                        </div>

                        <div className="cr-fields">

                            <div className="cr-field">
                                <label htmlFor="cr-recipe-name">
                                    Recipe Name
                                </label>

                                <input
                                    id="cr-recipe-name"
                                    type="text"
                                    placeholder="Enter your recipe name"
                                    value={recipeName}
                                    onChange={e => setRecipeName(e.target.value)}
                                    maxLength={200}
                                />
                            </div>

                            <div className="cr-field">
                                <label htmlFor="cr-description">
                                    Description
                                </label>

                                <textarea
                                    id="cr-description"
                                    placeholder="Describe your recipe, flavors and what makes it special..."
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    rows={4}
                                    maxLength={2000}
                                />
                            </div>

                            <div className="cr-field">
                                <label htmlFor="cr-category">
                                    Category
                                </label>

                                <select
                                    id="cr-category"
                                    value={category}
                                    onChange={e => setCategory(e.target.value)}
                                >
                                    <option value="">
                                        Select a category
                                    </option>

                                    {categories.map((item, index) => (
                                        <option
                                            key={item.id ?? index}
                                            value={item.id}
                                        >
                                            {item.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                        </div>
                    </section>

                    {/* Recipe time */}
                    <section className="cr-section">
                        <div className="cr-section-heading">
                            <span className="cr-section-number">02</span>

                            <div>
                                <h2>Cooking Information</h2>
                                <p>
                                    Let readers know how much time they need.
                                </p>
                            </div>
                        </div>

                        <div className="cr-fields cr-fields-four">

                            <div className="cr-field">
                                <label htmlFor="cr-prep-time">
                                    Preparation Time
                                </label>

                                <input
                                    id="cr-prep-time"
                                    type="number"
                                    min="0"
                                    step="1"
                                    placeholder="Minutes"
                                    value={prepTime}
                                    onChange={e => setPrepTime(e.target.value)}
                                />
                            </div>

                            <div className="cr-field">
                                <label htmlFor="cr-cook-time">
                                    Cooking Time
                                </label>

                                <input
                                    id="cr-cook-time"
                                    type="number"
                                    min="0"
                                    step="1"
                                    placeholder="Minutes"
                                    value={cookTime}
                                    onChange={e => setCookTime(e.target.value)}
                                />
                            </div>

                            <div className="cr-field">
                                <label htmlFor="cr-servings">
                                    Servings
                                </label>

                                <input
                                    id="cr-servings"
                                    type="number"
                                    min="1"
                                    step="1"
                                    placeholder="People"
                                    value={servings}
                                    onChange={e => setServings(e.target.value)}
                                />
                            </div>

                            <div className="cr-field">
                                <label htmlFor="cr-difficulty">
                                    Difficulty
                                </label>

                                <select
                                    id="cr-difficulty"
                                    value={difficulty}
                                    onChange={e => setDifficulty(e.target.value)}
                                >
                                    <option value="Easy">Easy</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Hard">Hard</option>
                                </select>
                            </div>

                        </div>
                    </section>

                    {/* Recipe Image */}
                    <section className="cr-section">
                        <div className="cr-section-heading">
                            <span className="cr-section-number">03</span>

                            <div>
                                <h2>Recipe Photograph</h2>
                                <p>
                                    Add a photograph to make your recipe stand out.
                                </p>
                            </div>
                        </div>

                        <div className="cr-image-upload">
                            {imagePreview ? (
                                <div className="cr-image-preview">
                                    <img
                                        src={imagePreview}
                                        alt="Recipe preview"
                                    />

                                    <div className="cr-image-actions">
                                        <label
                                            className="cr-change-image"
                                            htmlFor="cr-image-input"
                                        >
                                            Change Image
                                        </label>

                                        <button
                                            type="button"
                                            className="cr-remove-image"
                                            onClick={removeImage}
                                        >
                                            Remove Image
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <label
                                    className="cr-upload-box"
                                    htmlFor="cr-image-input"
                                >
                                    <span className="cr-upload-mark">+</span>

                                    <strong>Upload Recipe Image</strong>

                                    <span>
                                        JPG, PNG or WEBP · Maximum 5 MB
                                    </span>

                                    <span className="cr-upload-button">
                                        Choose Image
                                    </span>
                                </label>
                            )}

                            <input
                                id="cr-image-input"
                                className="cr-file-input"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleImageChange}
                            />
                        </div>
                    </section>

                    {/* Ingredients */}
                    <section className="cr-section">
                        <div className="cr-section-heading">
                            <span className="cr-section-number">04</span>

                            <div>
                                <h2>Ingredients</h2>
                                <p>
                                    Add the ingredients and quantities needed.
                                </p>
                            </div>
                        </div>

                        <div className="cr-editor-wrapper">
                            <IngredientEditor
                                ingredients={ingredients}
                                setIngredients={setIngredients}
                            />
                        </div>
                    </section>

                    {/* Instructions */}
                    <section className="cr-section">
                        <div className="cr-section-heading">
                            <span className="cr-section-number">05</span>

                            <div>
                                <h2>Cooking Instructions</h2>
                                <p>
                                    Explain the cooking process step by step.
                                </p>
                            </div>
                        </div>

                        <div className="cr-editor-wrapper">
                            <InstructionEditor
                                instructions={instructions}
                                setInstructions={setInstructions}
                            />
                        </div>
                    </section>

                    {/* Dietary */}
                    <section className="cr-section">
                        <div className="cr-section-heading">
                            <span className="cr-section-number">06</span>

                            <div>
                                <h2>Dietary Information</h2>
                                <p>
                                    Select the dietary preferences that apply.
                                </p>
                            </div>
                        </div>

                        <div className="cr-choice-group">
                            <h3>Dietary Preferences</h3>

                            <div className="cr-choice-list">
                                {dietaryOptions.map(item => (
                                    <label
                                        key={item}
                                        className={`cr-choice ${
                                            dietary.includes(item)
                                                ? 'cr-choice-active'
                                                : ''
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={dietary.includes(item)}
                                            onChange={() => handleDietaryChange(item)}
                                        />

                                        <span>{item}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="cr-choice-group">
                            <h3>Allergens</h3>

                            <div className="cr-choice-list">
                                {allergenOptions.map(item => (
                                    <label
                                        key={item}
                                        className={`cr-choice ${
                                            allergens.includes(item)
                                                ? 'cr-choice-active'
                                                : ''
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={allergens.includes(item)}
                                            onChange={() => handleAllergenChange(item)}
                                        />

                                        <span>{item}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Tags */}
                    <section className="cr-section">
                        <div className="cr-section-heading">
                            <span className="cr-section-number">07</span>

                            <div>
                                <h2>Recipe Tags</h2>
                                <p>
                                    Add tags to help people discover your recipe.
                                </p>
                            </div>
                        </div>

                        <div className="cr-choice-group">
                            <h3>Available Tags</h3>

                            {tags.length > 0 ? (
                                <div className="cr-choice-list">
                                    {tags.map((tag, index) => {
                                        const tagId = Number(
                                            tag.id ?? tag.tag_id
                                        );

                                        return (
                                            <label
                                                key={tagId || index}
                                                className={`cr-choice ${
                                                    selectedTags.includes(tagId)
                                                        ? 'cr-choice-active'
                                                        : ''
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedTags.includes(tagId)}
                                                    onChange={() => handleTagChange(tagId)}
                                                />

                                                <span>
                                                    {tag.name || tag.tag_name}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="cr-empty-tags">
                                    No tags are currently available.
                                </p>
                            )}
                        </div>
                    </section>

                    {/* Submit */}
                    <div className="cr-submit-area">
                        <p>
                            Review your details before saving your recipe.
                        </p>

                        <button
                            type="submit"
                            className="cr-submit-button"
                            disabled={loading || !submissionEnabled}
                        >
                            {loading
                                ? 'Saving Recipe...'
                                : 'Save Recipe as Draft'}
                        </button>

                        <span className="cr-submit-note">
                            Your recipe will be saved as a draft.
                        </span>
                    </div>

                </form>
            </div>
        </main>
    );
}

export default CreateRecipe;