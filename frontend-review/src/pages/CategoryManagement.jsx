
import './CategoryManagement.css';
import { useEffect, useMemo, useState } from 'react';

import biryaniImage from '../assets/biryani-category.jpg';
import southIndianImage from '../assets/south-indian-category.jpg';
import startersImage from '../assets/starters-category.jpg';

import chineseImage from '../assets/chinese.jpg';
import italianImage from '../assets/italian.jpg';
import dessertsImage from '../assets/desserts.jpg';
import mainCourseImage from '../assets/main-course.jpg';
import categoryHeroImage from '../assets/category-hero.jpg';

import {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory as deleteCategoryApi
} from '../services/portalApi';

const defaultCategories = [
    {
        id: 1,
        name: 'Indian',
        description: 'Traditional Indian recipes',
        isStatic: true
    },
    {
        id: 2,
        name: 'Chinese',
        description: 'Chinese food recipes',
        isStatic: true
    },
    {
        id: 3,
        name: 'Italian',
        description: 'Italian food recipes',
        isStatic: true
    },
    {
        id: 4,
        name: 'Desserts',
        description: 'Sweet dishes and desserts',
        isStatic: true
    }
];

// DIFFERENT IMAGE FOR EACH CATEGORY
const getCategoryImage = (name = '') => {
    const category = name.trim().toLowerCase();

    if (category.includes('biryani')) return biryaniImage;
    if (category.includes('south indian')) return southIndianImage;
    if (category.includes('starter')) return startersImage;
    if (category.includes('chinese')) return chineseImage;
    if (category.includes('italian')) return italianImage;

    if (
        category.includes('dessert') ||
        category.includes('sweet')
    ) {
        return dessertsImage;
    }

    if (category.includes('main course')) return mainCourseImage;
    if (category.includes('indian')) return southIndianImage;

    return mainCourseImage;
};

const loadSavedData = (key, fallback) => {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch {
        return fallback;
    }
};

const getResponseData = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;

    if (Array.isArray(response?.data?.categories)) {
        return response.data.categories;
    }

    if (Array.isArray(response?.categories)) {
        return response.categories;
    }

    return [];
};

const mergeRecords = (staticRecords, databaseRecords) => {
    const databaseNames = databaseRecords.map((item) =>
        String(item.name || '').trim().toLowerCase()
    );

    const savedDefaults = staticRecords.filter(
        (item) =>
            !databaseNames.includes(
                String(item.name || '').trim().toLowerCase()
            )
    );

    return [
        ...databaseRecords.map((item) => ({
            ...item,
            isStatic: false
        })),
        ...savedDefaults.map((item) => ({
            ...item,
            isStatic: true
        }))
    ];
};

function CategoryManagement() {
    const [categories, setCategories] = useState(() =>
        loadSavedData('recipe-categories', defaultCategories)
    );

    const [categoryName, setCategoryName] = useState('');
    const [categoryDescription, setCategoryDescription] = useState('');
    const [editingCategoryId, setEditingCategoryId] = useState(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');

    const [message, setMessage] = useState('');
    const [messageType, setMessageType] = useState('success');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);

    // LOAD CATEGORIES
    useEffect(() => {
        const loadCategories = async () => {
            try {
                const response = await getCategories();
                const databaseCategories = getResponseData(response);

                const savedDefaults = loadSavedData(
                    'recipe-categories',
                    defaultCategories
                );

                setCategories(
                    mergeRecords(savedDefaults, databaseCategories)
                );
            } catch (error) {
                console.error('Error loading categories:', error);

                setCategories(
                    loadSavedData('recipe-categories', defaultCategories)
                );
            } finally {
                setLoading(false);
            }
        };

        loadCategories();
    }, []);

    // SAVE STATIC CATEGORIES
    useEffect(() => {
        const staticCategories = categories
            .filter((category) => category.isStatic)
            .map(({ id, name, description }) => ({
                id,
                name,
                description,
                isStatic: true
            }));

        localStorage.setItem(
            'recipe-categories',
            JSON.stringify(staticCategories)
        );
    }, [categories]);

    // SEARCH AND FILTER
    const filteredCategories = useMemo(() => {
        return categories.filter((category) => {
            const matchesSearch =
                category.name
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase()) ||
                category.description
                    ?.toLowerCase()
                    .includes(searchTerm.toLowerCase());

            const matchesFilter =
                activeFilter === 'all' ||
                (activeFilter === 'custom' && !category.isStatic) ||
                (activeFilter === 'default' && category.isStatic);

            return matchesSearch && matchesFilter;
        });
    }, [categories, searchTerm, activeFilter]);

    // RESET FORM
    const resetForm = () => {
        setCategoryName('');
        setCategoryDescription('');
        setEditingCategoryId(null);
        setShowForm(false);
    };

    // FEEDBACK
    const showFeedback = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
    };

    // SCROLL TO EDITOR
    const scrollToEditor = () => {
        setTimeout(() => {
            document.getElementById('category-editor')?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }, 100);
    };

    // ADD / UPDATE CATEGORY
    const handleCategorySubmit = async (event) => {
        event.preventDefault();

        const trimmedName = categoryName.trim();
        const trimmedDescription = categoryDescription.trim();

        if (!trimmedName || !trimmedDescription) {
            showFeedback(
                'Please enter both category name and description.',
                'error'
            );
            return;
        }

        const duplicateCategory = categories.find(
            (category) =>
                category.name.toLowerCase() === trimmedName.toLowerCase() &&
                String(category.id) !== String(editingCategoryId)
        );

        if (duplicateCategory) {
            showFeedback('This category already exists.', 'error');
            return;
        }

        const categoryData = {
            name: trimmedName,
            description: trimmedDescription
        };

        setSaving(true);
        setMessage('');

        try {
            if (editingCategoryId !== null) {
                await updateCategory(editingCategoryId, categoryData);

                setCategories((previous) =>
                    previous.map((category) =>
                        String(category.id) === String(editingCategoryId)
                            ? {
                                ...category,
                                ...categoryData,
                                isStatic: false
                            }
                            : category
                    )
                );

                showFeedback('Category updated successfully.');
            } else {
                const response = await createCategory(categoryData);

                const createdCategory =
                    response?.data?.category ||
                    response?.category ||
                    response?.data ||
                    response;

                const newCategory = {
                    ...categoryData,
                    ...(createdCategory &&
                    typeof createdCategory === 'object'
                        ? createdCategory
                        : {}),
                    isStatic: false
                };

                setCategories((previous) => [
                    ...previous,
                    newCategory
                ]);

                showFeedback('Category added successfully.');
            }

            resetForm();
        } catch (error) {
            console.error('Category save error:', error);

            showFeedback(
                error?.response?.data?.detail ||
                error?.message ||
                'Unable to save category. Please try again.',
                'error'
            );
        } finally {
            setSaving(false);
        }
    };

    // EDIT CATEGORY
    const editCategory = (category) => {
        if (category.isStatic) {
            showFeedback(
                'Default categories cannot be edited.',
                'error'
            );
            return;
        }

        setEditingCategoryId(category.id);
        setCategoryName(category.name || '');
        setCategoryDescription(category.description || '');
        setShowForm(true);
        setMessage('');

        scrollToEditor();
    };

    // DELETE CATEGORY
    const handleDeleteCategory = async (category) => {
        if (category.isStatic) {
            showFeedback(
                'Default categories cannot be deleted.',
                'error'
            );
            return;
        }

        const confirmed = window.confirm(
            `Are you sure you want to delete "${category.name}"?`
        );

        if (!confirmed) return;

        try {
            await deleteCategoryApi(category.id);

            setCategories((previous) =>
                previous.filter(
                    (item) => String(item.id) !== String(category.id)
                )
            );

            if (String(editingCategoryId) === String(category.id)) {
                resetForm();
            }

            showFeedback('Category deleted successfully.');
        } catch (error) {
            console.error('Category delete error:', error);

            showFeedback(
                error?.response?.data?.detail ||
                error?.message ||
                'Unable to delete category. Please try again.',
                'error'
            );
        }
    };

    // OPEN ADD FORM
    const openAddForm = () => {
        resetForm();
        setShowForm(true);
        setMessage('');
        scrollToEditor();
    };

    return (
        <div className="category-management-page">

            {/* HERO SECTION */}

            <section
                className="category-hero"
                style={{
                    backgroundImage: `linear-gradient(
                        90deg,
                        rgba(112, 39, 5, 0.97) 0%,
                        rgba(165, 57, 5, 0.88) 42%,
                        rgba(190, 76, 10, 0.28) 100%
                    ), url(${categoryHeroImage})`
                }}
            >
                <div className="category-hero-content">

                    <span className="category-breadcrumb">
                        ADMIN DASHBOARD / CATEGORIES
                    </span>

                    <h1>Discover Your Categories</h1>

                    <p>
                        Bring your recipes together. Organize your collections
                        and manage every delicious category in one place.
                    </p>

                    <div className="category-hero-line"></div>

                </div>
            </section>

            {/* MAIN CATEGORY AREA */}

            <section className="category-section">

                <div className="category-section-heading">

                    <div className="category-heading-content">

                        <span className="category-eyebrow">
                            YOUR COLLECTIONS
                        </span>

                        <h2>All Categories</h2>

                        <p>
                            Explore, organize and manage your recipe
                            categories with ease.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="category-add-button"
                        onClick={openAddForm}
                    >
                        Add New Category
                        <span>+</span>
                    </button>

                </div>

                <div className="category-management-layout">

                    {/* LEFT CONTENT */}

                    <div className="category-main-content">

                        {/* SEARCH AND FILTERS */}

                        <div className="category-toolbar">

                            <div className="category-search">

                                <span className="category-search-icon">
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="m16 16 5 5" />
                                    </svg>
                                </span>

                                <input
                                    type="text"
                                    placeholder="Search your categories..."
                                    value={searchTerm}
                                    onChange={(event) =>
                                        setSearchTerm(event.target.value)
                                    }
                                />

                                {searchTerm && (
                                    <button
                                        type="button"
                                        className="category-clear-search"
                                        onClick={() => setSearchTerm('')}
                                    >
                                        Clear
                                    </button>
                                )}

                            </div>

                            <div className="category-filters">

                                <button
                                    type="button"
                                    className={
                                        activeFilter === 'all' ? 'active' : ''
                                    }
                                    onClick={() => setActiveFilter('all')}
                                >
                                    All
                                </button>

                                <button
                                    type="button"
                                    className={
                                        activeFilter === 'custom' ? 'active' : ''
                                    }
                                    onClick={() => setActiveFilter('custom')}
                                >
                                    Created
                                </button>

                                <button
                                    type="button"
                                    className={
                                        activeFilter === 'default' ? 'active' : ''
                                    }
                                    onClick={() => setActiveFilter('default')}
                                >
                                    Default
                                </button>

                            </div>

                        </div>

                        {/* FEEDBACK */}

                        {message && (
                            <div
                                className={`category-message ${messageType}`}
                                role="status"
                            >
                                <span>{message}</span>

                                <button
                                    type="button"
                                    onClick={() => setMessage('')}
                                >
                                    Close
                                </button>
                            </div>
                        )}

                        {/* CATEGORY CARDS */}

                        {loading ? (
                            <div className="category-empty-state">
                                Loading categories...
                            </div>
                        ) : filteredCategories.length > 0 ? (

                            <div className="category-grid">

                                {filteredCategories.map((category) => (

                                    <article
                                        className="category-card"
                                        key={category.id ?? category.name}
                                    >

                                        <div className="category-card-image">

                                            <img
                                                src={getCategoryImage(category.name)}
                                                alt={category.name}
                                            />

                                            {category.isStatic && (
                                                <span className="category-default-label">
                                                    DEFAULT
                                                </span>
                                            )}

                                        </div>

                                        <div className="category-card-content">

                                            <h3>{category.name}</h3>

                                            <p>
                                                {category.description ||
                                                    'Explore delicious recipes'}
                                            </p>

                                            <div className="category-card-actions">

                                                <button
                                                    type="button"
                                                    className="category-edit-button"
                                                    disabled={category.isStatic}
                                                    onClick={() =>
                                                        editCategory(category)
                                                    }
                                                >
                                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                                        <path d="m14 6 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15z" />
                                                    </svg>
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="category-delete-button"
                                                    disabled={category.isStatic}
                                                    onClick={() =>
                                                        handleDeleteCategory(category)
                                                    }
                                                >
                                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                                        <path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
                                                    </svg>
                                                    Delete
                                                </button>

                                            </div>

                                        </div>

                                    </article>

                                ))}

                            </div>

                        ) : (

                            <div className="category-empty-state">
                                <h3>No categories found</h3>
                                <p>
                                    Try another search or add a new category.
                                </p>
                            </div>

                        )}

                    </div>

                    {/* RIGHT SIDEBAR */}

                    <aside className="category-tips-panel">

                        <div className="category-tips-heading">
                            <span className="category-tips-info">i</span>
                            <h3>Category Tips</h3>
                        </div>

                        <p className="category-tips-description">
                            Keep your categories organized for a better
                            recipe browsing experience.
                        </p>

                        <div className="category-tips-divider"></div>

                        <div className="category-tips-illustration">

                            <div className="category-chef-circle">

                                <svg viewBox="0 0 180 180" aria-hidden="true">
                                    <path d="M48 70c-18 0-28-12-28-27 0-14 11-25 25-25 5-13 17-20 31-18 9-12 28-12 37 0 15-2 27 8 29 22 14 3 22 14 22 27 0 14-12 24-28 24H48Z" />
                                    <path d="M58 73v47c0 14 13 24 32 24s32-10 32-24V73M58 95c19 12 45 12 64 0M78 82c-4 8-4 16 0 21M102 82c4 8 4 16 0 21" />
                                    <path d="m42 84-18 42 12 6 21-38M138 84l18 42-12 6-21-38" />
                                    <path d="m23 122-8 5m18-2-6 9m128-12 8 5m-18-2 6 9" />
                                    <path d="M65 148c13 10 37 10 50 0" />
                                </svg>

                            </div>

                            <div className="category-tips-decoration">
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>

                            <strong>Organize with care</strong>

                        </div>

                        <div className="category-tips-bottom">
                            <p>
                                Clear categories make it easier for everyone
                                to discover their favourite dishes.
                            </p>
                        </div>

                    </aside>

                </div>

            </section>

            {/* ADD / EDIT FORM */}

            {showForm && (

                <section
                    className="category-editor"
                    id="category-editor"
                >

                    <div className="category-editor-heading">

                        <div>

                            <span className="category-eyebrow">
                                CATEGORY DETAILS
                            </span>

                            <h2>
                                {editingCategoryId !== null
                                    ? 'Edit Category'
                                    : 'Create a New Category'}
                            </h2>

                            <p>
                                Add the details to organize your recipe collection.
                            </p>

                        </div>

                        <button
                            type="button"
                            className="category-close-button"
                            onClick={resetForm}
                        >
                            Close
                        </button>

                    </div>

                    <form onSubmit={handleCategorySubmit}>

                        <div className="category-form-grid">

                            <div className="category-form-field">

                                <label htmlFor="categoryName">
                                    Category Name
                                </label>

                                <input
                                    id="categoryName"
                                    type="text"
                                    placeholder="Enter category name"
                                    value={categoryName}
                                    onChange={(event) =>
                                        setCategoryName(event.target.value)
                                    }
                                    required
                                />

                            </div>

                            <div className="category-form-field">

                                <label htmlFor="categoryDescription">
                                    Category Description
                                </label>

                                <input
                                    id="categoryDescription"
                                    type="text"
                                    placeholder="Enter category description"
                                    value={categoryDescription}
                                    onChange={(event) =>
                                        setCategoryDescription(event.target.value)
                                    }
                                    required
                                />

                            </div>

                        </div>

                        <div className="category-form-actions">

                            <button
                                type="button"
                                className="category-cancel-button"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="category-save-button"
                                disabled={saving}
                            >
                                {saving
                                    ? 'Saving...'
                                    : editingCategoryId !== null
                                        ? 'Update Category'
                                        : 'Save Category'}
                            </button>

                        </div>

                    </form>

                </section>

            )}

        </div>
    );
}

export default CategoryManagement;
