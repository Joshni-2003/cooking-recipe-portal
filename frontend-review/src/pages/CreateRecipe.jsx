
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

const steps = [
    { number: '01', title: 'Recipe Details', subtitle: 'Basic information', target: 'recipe-details' },
    { number: '02', title: 'Ingredients', subtitle: 'What you need', target: 'recipe-ingredients' },
    { number: '03', title: 'Instructions', subtitle: 'Cooking steps', target: 'recipe-instructions' },
    { number: '04', title: 'Finish Up', subtitle: 'Image & preferences', target: 'recipe-finish' }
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
    const [activeStep, setActiveStep] = useState(1);

    useEffect(() => {
        loadFormData();
        loadSubmissionSettings();

        return () => {
            if (imagePreview?.startsWith('blob:')) {
                URL.revokeObjectURL(imagePreview);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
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
            const savedSettings = localStorage.getItem('recipe-admin-settings');

            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                setSubmissionEnabled(settings.recipeSubmissions !== false);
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

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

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

        if (imagePreview?.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        setImage(selectedFile);
        setImagePreview(URL.createObjectURL(selectedFile));
    }

    function removeImage() {
        if (imagePreview?.startsWith('blob:')) {
            URL.revokeObjectURL(imagePreview);
        }

        setImage(null);
        setImagePreview('');

        const imageInput = document.getElementById('cr-image-input');

        if (imageInput) {
            imageInput.value = '';
        }
    }

    function goToStep(stepNumber) {
        setActiveStep(stepNumber);

        const target = document.getElementById(
            steps[stepNumber - 1]?.target
        );

        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    }

    function validateForm() {
        if (!recipeName.trim()) return 'Please enter a recipe name.';

        if (recipeName.trim().length < 3) {
            return 'Recipe name must contain at least 3 characters.';
        }

        if (!description.trim()) return 'Please enter a recipe description.';
        if (!category) return 'Please select a recipe category.';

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

        if (instructions.some(item => !item.trim())) {
            return 'Please complete every cooking instruction.';
        }

        return '';
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        setSuccess('');

        if (!submissionEnabled) {
            setError('Recipe submissions are disabled by the administrator.');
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

            const formattedIngredients = ingredients.map(item => ({
                ingredient_name: item.name.trim(),
                quantity: String(item.quantity),
                unit: item.unit || null
            }));

            const formattedSteps = instructions.map((instruction, index) => ({
                step_number: index + 1,
                instruction: instruction.trim()
            }));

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

            const createdRecipe = await createBackendRecipe(recipeData);

            const recipeId =
                createdRecipe?.id ||
                createdRecipe?.recipe_id ||
                createdRecipe?.recipe?.id;

            if (recipeId && selectedTags.length > 0) {
                await Promise.all(
                    selectedTags.map(tagId =>
                        assignRecipeTag(recipeId, tagId)
                    )
                );
            }

            setSuccess('Your recipe has been saved successfully as a draft.');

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
            setActiveStep(1);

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
                    <div className="cr-loader"></div>
                    <p>Preparing your recipe studio...</p>
                </div>
            </div>
        );
    }

    return (
        <main className="cr-page">
            <div className="cr-container">

                {/* HERO */}
                <header className="cr-hero">
                    <div className="cr-hero-content">
                        <span className="cr-eyebrow">
                            <span className="cr-eyebrow-dot"></span>
                            YOUR KITCHEN, YOUR STORY
                        </span>

                        <h1>
                            Share a dish
                            <span> worth remembering</span>
                        </h1>

                        <p className="cr-hero-description">
                            Turn your cooking into something special.
                            Add your recipe, share your passion and inspire others!
                        </p>

                        <div className="cr-hero-features">
                            <span>♧ Easy to create</span>
                            <span>♥ Share with community</span>
                        </div>
                    </div>

                    <div className="cr-hero-visual">
                        <img
                            src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1200&auto=format&fit=crop&q=90"
                            alt="Fresh colorful homemade food"
                        />

                        <div className="cr-hero-floating-card">
                            <span>♡</span>
                            <div>
                                <strong>Made with love</strong>
                                <small>Shared with everyone</small>
                            </div>
                        </div>
                    </div>
                </header>

                {/* FOUR STEP PROGRESS */}
                <section className="cr-progress-card">
                    <div className="cr-progress-top">
                        <div>
                            <span className="cr-progress-label">
                                LET'S GET COOKING
                            </span>
                            <h2>Your recipe journey</h2>
                        </div>

                        <span className="cr-progress-count">
                            {activeStep} / 4
                        </span>
                    </div>

                    <div className="cr-progress-track">
                        <div
                            className="cr-progress-fill"
                            style={{ width: `${activeStep * 25}%` }}
                        />
                    </div>

                    <div className="cr-progress-steps">
                        {steps.map((step, index) => {
                            const stepNumber = index + 1;

                            return (
                                <button
                                    type="button"
                                    key={step.number}
                                    className={`cr-progress-step ${
                                        activeStep === stepNumber
                                            ? 'active'
                                            : activeStep > stepNumber
                                                ? 'completed'
                                                : ''
                                    }`}
                                    onClick={() => goToStep(stepNumber)}
                                >
                                    <span className="cr-step-circle">
                                        {activeStep > stepNumber
                                            ? '✓'
                                            : step.number}
                                    </span>

                                    <span className="cr-step-text">
                                        <strong>{step.title}</strong>
                                        <small>{step.subtitle}</small>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* INTRO */}
                <section className="cr-intro">
                    <div>
                        <span>YOUR RECIPE, YOUR STORY</span>
                        <h2>Let's make something unforgettable.</h2>
                        <p>
                            Fill in the details below. Your delicious
                            creation deserves to be shared.
                        </p>
                    </div>
                    <div className="cr-intro-badge">Made with love <strong>♡</strong></div>
                </section>

                {/* ALERTS */}
                {error && (
                    <div className="cr-alert cr-alert-error">
                        <span>⚠</span> {error}
                    </div>
                )}

                {success && (
                    <div className="cr-alert cr-alert-success">
                        <span>✓</span> {success}
                    </div>
                )}

                {!submissionEnabled && (
                    <div className="cr-alert cr-alert-warning">
                        Recipe submissions are currently disabled by the administrator.
                    </div>
                )}

                <form className="cr-form" onSubmit={handleSubmit}>

                    {/* DETAILS + IMAGE */}
                    <div className="cr-first-layout">

                        <section className="cr-section cr-details-section" id="recipe-details">
                            <div className="cr-section-heading">
                                <div className="cr-section-icon">♨</div>
                                <div>
                                    <span className="cr-section-kicker">THE FIRST IMPRESSION</span>
                                    <h2>Start with the essentials</h2>
                                    <p>Give your recipe a delicious title and some basic details.</p>
                                </div>
                            </div>

                            <div className="cr-fields">
                                <div className="cr-field">
                                    <label htmlFor="cr-recipe-name">
                                        Recipe name <span>*</span>
                                    </label>
                                    <input
                                        id="cr-recipe-name"
                                        type="text"
                                        placeholder="e.g. Creamy Tomato Pasta"
                                        value={recipeName}
                                        onChange={e => setRecipeName(e.target.value)}
                                        maxLength={200}
                                    />
                                </div>

                                <div className="cr-field">
                                    <label htmlFor="cr-category">
                                        Category <span>*</span>
                                    </label>
                                    <select
                                        id="cr-category"
                                        value={category}
                                        onChange={e => setCategory(e.target.value)}
                                    >
                                        <option value="">Select category</option>
                                        {categories.map((item, index) => (
                                            <option key={item.id ?? index} value={item.id}>
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="cr-field">
                                    <label htmlFor="cr-prep-time">
                                        Prep time (min) <span>*</span>
                                    </label>
                                    <div className="cr-input-with-icon">
                                        <span>◷</span>
                                        <input
                                            id="cr-prep-time"
                                            type="number"
                                            min="0"
                                            placeholder="e.g. 15"
                                            value={prepTime}
                                            onChange={e => setPrepTime(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="cr-field">
                                    <label htmlFor="cr-cook-time">
                                        Cook time (min) <span>*</span>
                                    </label>
                                    <div className="cr-input-with-icon">
                                        <span>◷</span>
                                        <input
                                            id="cr-cook-time"
                                            type="number"
                                            min="0"
                                            placeholder="e.g. 30"
                                            value={cookTime}
                                            onChange={e => setCookTime(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="cr-field">
                                    <label htmlFor="cr-servings">
                                        Servings <span>*</span>
                                    </label>
                                    <div className="cr-input-with-icon">
                                        <span>♧</span>
                                        <input
                                            id="cr-servings"
                                            type="number"
                                            min="1"
                                            placeholder="e.g. 4"
                                            value={servings}
                                            onChange={e => setServings(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="cr-field">
                                    <label htmlFor="cr-difficulty">Difficulty</label>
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

                                <div className="cr-field cr-description-field">
                                    <label htmlFor="cr-description">
                                        Description <span>*</span>
                                    </label>
                                    <textarea
                                        id="cr-description"
                                        placeholder="Tell us about your recipe, its flavors and what makes it special..."
                                        value={description}
                                        onChange={e => setDescription(e.target.value)}
                                        rows={3}
                                        maxLength={2000}
                                    />
                                    <small className="cr-field-hint">
                                        Share a little story behind your dish.
                                    </small>
                                </div>
                            </div>
                        </section>

                        <section className="cr-section cr-image-section" id="recipe-image">
                            <div className="cr-section-heading">
                                <div className="cr-section-icon">▧</div>
                                <div>
                                    <h2>Recipe Image</h2>
                                    <p>Add a beautiful photo of your dish.</p>
                                </div>
                            </div>

                            <div className="cr-image-upload">
                                {imagePreview ? (
                                    <div className="cr-image-preview">
                                        <img src={imagePreview} alt="Recipe preview" />
                                        <div className="cr-image-actions">
                                            <label className="cr-change-image" htmlFor="cr-image-input">
                                                Change Image
                                            </label>
                                            <button
                                                type="button"
                                                className="cr-remove-image"
                                                onClick={removeImage}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <label className="cr-upload-box" htmlFor="cr-image-input">
                                        <span className="cr-upload-mark">↑</span>
                                        <strong>Drag & drop your image here</strong>
                                        <span>or click to browse</span>
                                        <small>JPG, JPEG, PNG or WEBP · Max size: 5 MB</small>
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

                            <div className="cr-image-preview-decoration">
                                <img
                                    src="https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=700&auto=format&fit=crop&q=85"
                                    alt="Pasta food inspiration"
                                />
                            </div>

                            <div className="cr-image-tips">
                                <strong>✦ A little photo tip</strong>
                                <p>Use natural light and a clean background to make your dish look irresistible.</p>
                            </div>
                        </section>
                    </div>

                    {/* COOKING INFORMATION */}
                    <section className="cr-section" id="recipe-cooking">
                        <div className="cr-section-heading">
                            <div className="cr-section-icon">◷</div>
                            <div>
                                <span className="cr-section-kicker">PLAN YOUR COOKING</span>
                                <h2>Cooking Information</h2>
                                <p>Give readers an idea of the time and effort involved.</p>
                            </div>
                            <span className="cr-section-number">02</span>
                        </div>

                        <div className="cr-fields cr-fields-four">
                            <div className="cr-field">
                                <label>Preparation Time <span>*</span></label>
                                <input
                                    type="number"
                                    min="0"
                                    placeholder="Minutes"
                                    value={prepTime}
                                    onChange={e => setPrepTime(e.target.value)}
                                />
                            </div>
                            <div className="cr-field">
                                <label>Cooking Time <span>*</span></label>
                                <input
                                    type="number"
                                    min="0"
                                    placeholder="Minutes"
                                    value={cookTime}
                                    onChange={e => setCookTime(e.target.value)}
                                />
                            </div>
                            <div className="cr-field">
                                <label>Servings <span>*</span></label>
                                <input
                                    type="number"
                                    min="1"
                                    placeholder="People"
                                    value={servings}
                                    onChange={e => setServings(e.target.value)}
                                />
                            </div>
                            <div className="cr-field">
                                <label>Difficulty</label>
                                <select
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

                    {/* INGREDIENTS */}
                    <section className="cr-section" id="recipe-ingredients">
                        <div className="cr-section-heading">
                            <div className="cr-section-icon">♧</div>
                            <div>
                                <span className="cr-section-kicker">GATHER YOUR INGREDIENTS</span>
                                <h2>What's Going Into Your Dish?</h2>
                                <p>Add every ingredient with its quantity and measurement.</p>
                            </div>
                            <span className="cr-section-number">03</span>
                        </div>

                        <div className="cr-editor-wrapper">
                            <IngredientEditor
                                ingredients={ingredients}
                                setIngredients={setIngredients}
                            />
                        </div>
                    </section>

                    {/* INSTRUCTIONS */}
                    <section className="cr-section" id="recipe-instructions">
                        <div className="cr-section-heading">
                            <div className="cr-section-icon">☷</div>
                            <div>
                                <span className="cr-section-kicker">THE MAGIC HAPPENS HERE</span>
                                <h2>Cooking Instructions</h2>
                                <p>Walk everyone through your recipe one step at a time.</p>
                            </div>
                            <span className="cr-section-number">04</span>
                        </div>

                        <div className="cr-editor-wrapper">
                            <InstructionEditor
                                instructions={instructions}
                                setInstructions={setInstructions}
                            />
                        </div>
                    </section>

                    {/* FINISH UP */}
                    <section className="cr-section" id="recipe-finish">
                        <div className="cr-section-heading">
                            <div className="cr-section-icon">♡</div>
                            <div>
                                <span className="cr-section-kicker">MAKE YOUR RECIPE DISCOVERABLE</span>
                                <h2>Dietary Information</h2>
                                <p>Help readers understand your recipe at a glance.</p>
                            </div>
                            <span className="cr-section-number">05</span>
                        </div>

                        <div className="cr-choice-group">
                            <h3>Dietary Preferences</h3>
                            <div className="cr-choice-list">
                                {dietaryOptions.map(item => (
                                    <label
                                        key={item}
                                        className={`cr-choice ${dietary.includes(item) ? 'cr-choice-active' : ''}`}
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
                                        className={`cr-choice ${allergens.includes(item) ? 'cr-choice-active' : ''}`}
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

                        <div className="cr-choice-group">
                            <h3>Recipe Tags</h3>
                            {tags.length > 0 ? (
                                <div className="cr-choice-list">
                                    {tags.map((tag, index) => {
                                        const tagId = Number(tag.id ?? tag.tag_id);

                                        return (
                                            <label
                                                key={tagId || index}
                                                className={`cr-choice ${selectedTags.includes(tagId) ? 'cr-choice-active' : ''}`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedTags.includes(tagId)}
                                                    onChange={() => handleTagChange(tagId)}
                                                />
                                                <span>{tag.name || tag.tag_name}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="cr-empty-tags">No tags are currently available.</p>
                            )}
                        </div>
                    </section>

                    {/* SUBMIT */}
                    <section className="cr-submit-area">
                        <span className="cr-submit-kicker">ALMOST READY!</span>
                        <h2>Ready to share your delicious creation?</h2>
                        <p>Give everything one final check before saving your recipe.</p>

                        <button
                            type="submit"
                            className="cr-submit-button"
                            disabled={loading || !submissionEnabled}
                        >
                            {loading ? 'Saving Your Recipe...' : '♡  Save Recipe as Draft →'}
                        </button>

                        <span className="cr-submit-note">
                            Your recipe will be saved as a draft.
                        </span>
                    </section>
                </form>
            </div>
        </main>
    );
}

export default CreateRecipe;
