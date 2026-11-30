
import './TagManagement.css';
import { useEffect, useState } from 'react';

import {
    getTags,
    createTag,
    updateTag,
    deleteTag
} from '../services/portalApi';

import tagHeroImage from '../assets/tag-hero.jpg';

function TagManagement() {
    const [tags, setTags] = useState([]);

    const [tagName, setTagName] = useState('');
    const [tagDescription, setTagDescription] = useState('');
    const [editingId, setEditingId] = useState(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const dietaryNames = [
        'vegan',
        'vegetarian',
        'non-vegetarian',
        'gluten-free',
        'dairy-free',
        'healthy'
    ];

    const allergenNames = [
        'milk',
        'eggs',
        'fish',
        'shellfish',
        'soy',
        'peanuts',
        'tree nuts',
        'wheat'
    ];

    const loadTags = async () => {
        try {
            setLoading(true);

            const response = await getTags();

            const responseTags = Array.isArray(response)
                ? response
                : Array.isArray(response?.data)
                    ? response.data
                    : Array.isArray(response?.data?.tags)
                        ? response.data.tags
                        : Array.isArray(response?.tags)
                            ? response.tags
                            : [];

            setTags(responseTags);
            setError('');
        } catch (err) {
            console.error('Error loading tags:', err);
            setError('Unable to load tags. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTags();
    }, []);

    const normalizedName = (tag) =>
        String(tag.name || '').trim().toLowerCase();

    const dietaryTags = tags.filter((tag) =>
        dietaryNames.includes(normalizedName(tag))
    );

    const allergenTags = tags.filter((tag) =>
        allergenNames.includes(normalizedName(tag))
    );

    const otherTags = tags.filter(
        (tag) =>
            !dietaryNames.includes(normalizedName(tag)) &&
            !allergenNames.includes(normalizedName(tag))
    );

    const resetForm = () => {
        setTagName('');
        setTagDescription('');
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError('');
        setMessage('');

        const trimmedName = tagName.trim();
        const trimmedDescription = tagDescription.trim();

        if (!trimmedName || !trimmedDescription) {
            setError('Please fill in both fields.');
            return;
        }

        const duplicate = tags.find(
            (tag) =>
                normalizedName(tag) === trimmedName.toLowerCase() &&
                String(tag.id) !== String(editingId)
        );

        if (duplicate) {
            setError('This tag already exists.');
            return;
        }

        const tagData = {
            name: trimmedName,
            description: trimmedDescription
        };

        try {
            setSaving(true);

            if (editingId !== null) {
                await updateTag(editingId, tagData);
                resetForm();
                setMessage('Tag updated successfully.');
            } else {
                await createTag(tagData);
                resetForm();
                setMessage('New tag created successfully.');
            }

            await loadTags();
        } catch (err) {
            console.error('Tag save error:', err);

            setError(
                err?.response?.data?.detail ||
                'Something went wrong. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (tag) => {
        setTagName(tag.name || '');
        setTagDescription(tag.description || '');
        setEditingId(tag.id);

        setError('');
        setMessage('');

        document
            .querySelector('.tag-create-panel')
            ?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
    };

    const handleDelete = async (tag) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${tag.name}"?`
        );

        if (!confirmed) return;

        try {
            await deleteTag(tag.id);

            if (String(editingId) === String(tag.id)) {
                resetForm();
            }

            await loadTags();

            setMessage('Tag deleted successfully.');
            setError('');
        } catch (err) {
            console.error('Tag delete error:', err);

            setError(
                err?.response?.data?.detail ||
                'Unable to delete this tag.'
            );
        }
    };

    const renderTagGroup = (groupTags, groupType) => {
        if (groupTags.length === 0) {
            return (
                <div className="tag-empty-message">
                    No tags available in this section.
                </div>
            );
        }

        return (
            <div className="tag-chip-list">
                {groupTags.map((tag) => (
                    <article
                        className={`tag-chip-card ${groupType}-chip-card`}
                        key={tag.id}
                    >
                        <div className="tag-chip-information">
                            <span className={`tag-chip-indicator ${groupType}-indicator`}></span>

                            <div className="tag-chip-text">
                                <h4>{tag.name}</h4>
                                <p title={tag.description || ''}>
                                    {tag.description || 'No description available.'}
                                </p>
                            </div>
                        </div>

                        <div className="tag-chip-actions">
                            <button
                                type="button"
                                className="tag-chip-edit"
                                onClick={() => handleEdit(tag)}
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                className="tag-chip-delete"
                                onClick={() => handleDelete(tag)}
                            >
                                Delete
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        );
    };

    return (
        <div className="tag-management-page">

            {/* HERO BANNER */}

            <section className="tag-premium-hero">
                <img
                    src={tagHeroImage}
                    alt="Fresh ingredients and recipe preparation"
                    className="tag-premium-hero-image"
                />

                <div className="tag-premium-hero-overlay"></div>

                <div className="tag-premium-hero-content">
                    <span className="tag-premium-eyebrow">
                        THE RECIPE COLLECTION
                    </span>

                    <h1>Organize every flavour.</h1>

                    <p>
                        Thoughtfully created labels that help every recipe
                        find its place.
                    </p>

                    <a href="#tag-workspace" className="tag-hero-link">
                        Explore tag collection
                        <span>→</span>
                    </a>
                </div>

                <div className="tag-hero-side-text">
                    RECIPE PORTAL / CLASSIFICATION
                </div>
            </section>

            <main className="tag-workspace" id="tag-workspace">

                {/* SUMMARY CARDS */}

                <section className="tag-stat-strip">

                    <article className="tag-stat-box tag-stat-total">
                        <div className="tag-stat-icon">◇</div>

                        <div className="tag-stat-information">
                            <strong>{tags.length}</strong>
                            <span className="tag-stat-label">TOTAL LABELS</span>
                            <span className="tag-stat-foot">
                                All available tags
                            </span>
                        </div>

                        <span className="tag-stat-arrow">→</span>
                    </article>

                    <article className="tag-stat-box tag-stat-dietary">
                        <div className="tag-stat-icon">✳</div>

                        <div className="tag-stat-information">
                            <strong>{dietaryTags.length}</strong>
                            <span className="tag-stat-label">DIETARY</span>
                            <span className="tag-stat-foot">
                                Food preferences
                            </span>
                        </div>

                        <span className="tag-stat-arrow">→</span>
                    </article>

                    <article className="tag-stat-box tag-stat-allergen">
                        <div className="tag-stat-icon">△</div>

                        <div className="tag-stat-information">
                            <strong>{allergenTags.length}</strong>
                            <span className="tag-stat-label">ALLERGENS</span>
                            <span className="tag-stat-foot">
                                Ingredient alerts
                            </span>
                        </div>

                        <span className="tag-stat-arrow">→</span>
                    </article>

                </section>

                {/* FEEDBACK */}

                {message && (
                    <div className="tag-feedback tag-feedback-success">
                        <span>{message}</span>

                        <button
                            type="button"
                            onClick={() => setMessage('')}
                            aria-label="Close message"
                        >
                            ×
                        </button>
                    </div>
                )}

                {error && (
                    <div className="tag-feedback tag-feedback-error">
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={() => setError('')}
                            aria-label="Close error"
                        >
                            ×
                        </button>
                    </div>
                )}

                {/* CREATE TAG AND LIVE PREVIEW */}

                <section className="tag-create-panel">

                    <div className="tag-preview-panel">
                        <span className="tag-preview-kicker">
                            LABEL PREVIEW
                        </span>

                        <div className="tag-preview-card">
                            <div className="tag-preview-mark">
                                TP
                            </div>

                            <span className="tag-preview-small">
                                RECIPE CATEGORY
                            </span>

                            <h3>
                                {tagName.trim() || 'Your new tag'}
                            </h3>

                            <p>
                                {tagDescription.trim() ||
                                    'Your tag description will appear here as you type.'}
                            </p>

                            <div className="tag-preview-line"></div>
                        </div>

                        <p className="tag-preview-note">
                            A clear label makes it easier to discover the
                            right recipe.
                        </p>
                    </div>

                    <div className="tag-form-panel">

                        <div className="tag-form-heading">
                            <span className="tag-form-kicker">
                                {editingId !== null
                                    ? 'EDIT EXISTING LABEL'
                                    : 'ADD A NEW LABEL'}
                            </span>

                            <h3>
                                {editingId !== null
                                    ? 'Update your tag'
                                    : 'Create a tag'}
                            </h3>

                            <p>
                                Give your tag a name and a short description.
                            </p>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="tag-create-form"
                        >
                            <div className="tag-form-grid">

                                <div className="tag-form-field">
                                    <label htmlFor="tagName">
                                        Tag name
                                    </label>

                                    <input
                                        id="tagName"
                                        type="text"
                                        placeholder="e.g. Mediterranean"
                                        value={tagName}
                                        onChange={(event) =>
                                            setTagName(event.target.value)
                                        }
                                        required
                                    />

                                    <span className="tag-field-hint">
                                        Choose a short, easy-to-recognize name.
                                    </span>
                                </div>

                                <div className="tag-form-field">
                                    <label htmlFor="tagDescription">
                                        Description
                                    </label>

                                    <textarea
                                        id="tagDescription"
                                        placeholder="Describe what recipes belong under this tag..."
                                        rows="3"
                                        value={tagDescription}
                                        onChange={(event) =>
                                            setTagDescription(event.target.value)
                                        }
                                        required
                                    />

                                    <span className="tag-field-hint">
                                        Help users understand this label.
                                    </span>
                                </div>

                            </div>

                            <div className="tag-form-actions">
                                <button
                                    type="submit"
                                    className="tag-save-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingId !== null
                                            ? 'Save Changes'
                                            : 'Create Tag'}

                                    <span>→</span>
                                </button>

                                {editingId !== null && (
                                    <button
                                        type="button"
                                        className="tag-cancel-button"
                                        onClick={resetForm}
                                    >
                                        Cancel
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                </section>

                {/* TAG COLLECTION */}

                <section className="tag-collection-section">

                    <div className="tag-collection-heading">
                        <div>
                            <span className="tag-collection-kicker">
                                YOUR LABEL LIBRARY
                            </span>

                            <h2>Browse the collection</h2>

                            <p>
                                All tags, neatly arranged by purpose.
                            </p>
                        </div>

                        <div className="tag-collection-count">
                            <strong>{tags.length}</strong>
                            <span>Labels</span>
                        </div>
                    </div>

                    {loading ? (
                        <div className="tag-loading-state">
                            Loading your tags...
                        </div>
                    ) : (
                        <div className="tag-collection-groups">

                            {/* DIETARY */}

                            <section className="tag-collection-group dietary-group">
                                <div className="tag-group-heading">
                                    <div className="tag-group-heading-left">
                                        <span className="tag-group-number">
                                            01
                                        </span>

                                        <div>
                                            <span className="tag-group-label">
                                                FOOD & LIFESTYLE
                                            </span>

                                            <h3>Dietary preferences</h3>
                                        </div>
                                    </div>

                                    <span className="tag-group-count">
                                        {dietaryTags.length} tags
                                    </span>
                                </div>

                                {renderTagGroup(dietaryTags, 'dietary')}
                            </section>

                            {/* ALLERGENS */}

                            <section className="tag-collection-group allergen-group">
                                <div className="tag-group-heading">
                                    <div className="tag-group-heading-left">
                                        <span className="tag-group-number">
                                            02
                                        </span>

                                        <div>
                                            <span className="tag-group-label">
                                                INGREDIENT AWARENESS
                                            </span>

                                            <h3>Allergen information</h3>
                                        </div>
                                    </div>

                                    <span className="tag-group-count">
                                        {allergenTags.length} tags
                                    </span>
                                </div>

                                {renderTagGroup(allergenTags, 'allergen')}
                            </section>

                            {/* OTHER TAGS */}

                            <section className="tag-collection-group general-group">
                                <div className="tag-group-heading">
                                    <div className="tag-group-heading-left">
                                        <span className="tag-group-number">
                                            03
                                        </span>

                                        <div>
                                            <span className="tag-group-label">
                                                CUSTOM CLASSIFICATION
                                            </span>

                                            <h3>Other tags</h3>
                                        </div>
                                    </div>

                                    <span className="tag-group-count">
                                        {otherTags.length} tags
                                    </span>
                                </div>

                                {renderTagGroup(otherTags, 'general')}
                            </section>

                        </div>
                    )}

                </section>

                {/* BOTTOM NOTE */}

                <div className="tag-bottom-note">
                    <span className="tag-bottom-mark">TP</span>

                    <p>
                        A well-organized collection makes every recipe
                        easier to discover.
                    </p>

                    <span className="tag-bottom-number">
                        TAG LIBRARY / 2026
                    </span>
                </div>

            </main>
        </div>
    );
}

export default TagManagement;
