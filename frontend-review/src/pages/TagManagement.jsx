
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

    const normalizedName = (tag) =>
        String(tag.name || '').trim().toLowerCase();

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
                setMessage('Tag updated successfully.');
            } else {
                await createTag(tagData);
                setMessage('New tag created successfully.');
            }

            resetForm();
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
                    <article className="tag-chip-card" key={tag.id}>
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

    const renderGroupHeading = (number, label, heading, count) => (
        <div className="tag-group-heading">
            <div className="tag-group-heading-left">
                <span className="tag-group-number">{number}</span>

                <div>
                    <span className="tag-group-label">{label}</span>
                    <h3>{heading}</h3>
                </div>
            </div>

            <span className="tag-group-count">{count} tags</span>
        </div>
    );

    return (
        <div className="tag-management-page">

            <section className="tag-premium-hero">
                <img
                    src={tagHeroImage}
                    alt="Recipe ingredients arranged for cooking"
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
            </section>

            <main className="tag-workspace" id="tag-workspace">

                <section className="tag-stat-strip">
                    <article className="tag-stat-box">
                        <div className="tag-stat-icon tag-icon-total">TAG</div>

                        <div className="tag-stat-information">
                            <strong>{tags.length}</strong>
                            <span className="tag-stat-label">TOTAL TAGS</span>
                            <span className="tag-stat-foot">All available tags</span>
                        </div>
                    </article>

                    <article className="tag-stat-box">
                        <div className="tag-stat-icon tag-icon-dietary">DIET</div>

                        <div className="tag-stat-information">
                            <strong>{dietaryTags.length}</strong>
                            <span className="tag-stat-label">DIETARY</span>
                            <span className="tag-stat-foot">Food preferences</span>
                        </div>
                    </article>

                    <article className="tag-stat-box">
                        <div className="tag-stat-icon tag-icon-allergen">INFO</div>

                        <div className="tag-stat-information">
                            <strong>{allergenTags.length}</strong>
                            <span className="tag-stat-label">ALLERGENS</span>
                            <span className="tag-stat-foot">Ingredient alerts</span>
                        </div>
                    </article>
                </section>

                {(message || error) && (
                    <div className={`tag-feedback ${error ? 'tag-feedback-error' : 'tag-feedback-success'}`}>
                        <span>{error || message}</span>

                        <button
                            type="button"
                            onClick={() => {
                                setMessage('');
                                setError('');
                            }}
                            aria-label="Close message"
                        >
                            ×
                        </button>
                    </div>
                )}

                <section className="tag-create-panel">

                    <div className="tag-preview-panel">
                        <span className="tag-preview-kicker">
                            TAG PREVIEW
                        </span>

                        <div className="tag-preview-card">
                            <div className="tag-preview-mark">TP</div>

                            <div className="tag-preview-content">
                                <span className="tag-preview-small">
                                    RECIPE CATEGORY
                                </span>

                                <h3>{tagName.trim() || 'Your new tag'}</h3>

                                <p>
                                    {tagDescription.trim() ||
                                        'Your tag description will appear here as you type.'}
                                </p>

                                <div className="tag-preview-line"></div>
                            </div>
                        </div>

                        <p className="tag-preview-note">
                            A clear label makes it easier to discover the
                            right recipe.
                        </p>
                    </div>

                    <div className="tag-form-panel">
                        <div className="tag-form-heading">
                            <div>
                                <span className="tag-form-kicker">
                                    {editingId !== null
                                        ? 'EDIT EXISTING LABEL'
                                        : 'ADD / EDIT TAG'}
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

                            {editingId !== null && (
                                <button
                                    type="button"
                                    className="tag-close-edit"
                                    onClick={resetForm}
                                >
                                    Close ×
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleSubmit} className="tag-create-form">
                            <div className="tag-form-field">
                                <label htmlFor="tagName">Tag name</label>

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
                                <label htmlFor="tagDescription">Description</label>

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

                            <div className="tag-form-actions">
                                {editingId !== null && (
                                    <button
                                        type="button"
                                        className="tag-cancel-button"
                                        onClick={resetForm}
                                    >
                                        Cancel
                                    </button>
                                )}

                                <button
                                    type="submit"
                                    className="tag-save-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingId !== null
                                            ? 'Save Changes'
                                            : 'Save Tag'}
                                    <span>→</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </section>

                <section className="tag-collection-section">
                    <div className="tag-collection-heading">
                        <div>
                            <span className="tag-collection-kicker">
                                YOUR LABEL LIBRARY
                            </span>

                            <h2>Browse the collection</h2>

                            <p>All tags, neatly arranged by purpose.</p>
                        </div>

                        <div className="tag-collection-count">
                            <span>Total Labels</span>
                            <strong>{tags.length}</strong>
                        </div>
                    </div>

                    {loading ? (
                        <div className="tag-loading-state">
                            Loading your tags...
                        </div>
                    ) : (
                        <div className="tag-collection-groups">

                            <section className="tag-collection-group">
                                {renderGroupHeading(
                                    '01',
                                    'FOOD & LIFESTYLE',
                                    'Dietary preferences',
                                    dietaryTags.length
                                )}

                                {renderTagGroup(dietaryTags, 'dietary')}
                            </section>

                            <section className="tag-collection-group">
                                {renderGroupHeading(
                                    '02',
                                    'INGREDIENT AWARENESS',
                                    'Allergen information',
                                    allergenTags.length
                                )}

                                {renderTagGroup(allergenTags, 'allergen')}
                            </section>

                            <section className="tag-collection-group">
                                {renderGroupHeading(
                                    '03',
                                    'CUSTOM CLASSIFICATION',
                                    'Other tags',
                                    otherTags.length
                                )}

                                {renderTagGroup(otherTags, 'general')}
                            </section>

                        </div>
                    )}
                </section>

                <div className="tag-bottom-note">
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
