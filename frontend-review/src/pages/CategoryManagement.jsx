
import './CategoryManagement.css';
import { useEffect, useMemo, useState } from 'react';

import indianImage from '../assets/indian.jpg';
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

const getCategoryImage = (name = '') => {
    const category = name.toLowerCase();

    if (
        category.includes('indian') ||
        category.includes('biryani') ||
        category.includes('starter') ||
        category.includes('south indian')
    ) {
        return indianImage;
    }

    if (category.includes('chinese')) {
        return chineseImage;
    }

    if (category.includes('italian')) {
        return italianImage;
    }

    if (
        category.includes('dessert') ||
        category.includes('sweet')
    ) {
        return dessertsImage;
    }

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

    const databaseCategoryCount = categories.filter(
        (category) => !category.isStatic
    ).length;

    const defaultCategoryCount = categories.filter(
        (category) => category.isStatic
    ).length;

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

    const resetForm = () => {
        setCategoryName('');
        setCategoryDescription('');
        setEditingCategoryId(null);
        setShowForm(false);
    };

    const showFeedback = (text, type = 'success') => {
        setMessage(text);
        setMessageType(type);
    };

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

        setTimeout(() => {
            document
                .getElementById('category-editor')
                ?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
        }, 100);
    };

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

            if (
                String(editingCategoryId) === String(category.id)
            ) {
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

    const openAddForm = () => {
        resetForm();
        setShowForm(true);
        setMessage('');

        setTimeout(() => {
            document
                .getElementById('category-editor')
                ?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
        }, 100);
    };

    return (
        <div className="category-management-page">

            {/* Hero Banner */}
            <section
                className="category-hero"
                style={{
                    backgroundImage: `linear-gradient(90deg, rgba(130, 42, 5, 0.96), rgba(190, 71, 12, 0.78), rgba(80, 35, 12, 0.12)), url(${categoryHeroImage})`
                }}
            >
                <div className="category-hero-content">
                    <span className="category-breadcrumb">
                        ADMIN DASHBOARD / CATEGORIES
                    </span>

                    <h1>Category Management</h1>

                    <p>
                        Organize your recipe collections and explore
                        delicious categories.
                    </p>

                    <span className="category-hero-line"></span>
                </div>
            </section>

            {/* Summary Cards */}
            <section className="category-summary">

                <div className="category-summary-card">
                    <div className="summary-icon">▦</div>

                    <div className="summary-information">
                        <h2>{categories.length}</h2>
                        <p>Total Categories</p>
                    </div>

                    <span className="summary-arrow">→</span>
                </div>

                <div className="category-summary-card">
                    <div className="summary-icon">✳</div>

                    <div className="summary-information">
                        <h2>{databaseCategoryCount}</h2>
                        <p>Created Categories</p>
                    </div>

                    <span className="summary-arrow">→</span>
                </div>

                <div className="category-summary-card">
                    <div className="summary-icon">♡</div>

                    <div className="summary-information">
                        <h2>{defaultCategoryCount}</h2>
                        <p>Default Categories</p>
                    </div>

                    <span className="summary-arrow">→</span>
                </div>

            </section>

            {/* Categories Heading */}
            <section className="category-section">

                <div className="category-section-heading">
                    <div>
                        <span className="category-eyebrow">
                            YOUR CATEGORIES
                        </span>

                        <h2>All Categories</h2>

                        <p>
                            View, edit and manage your recipe categories.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="category-add-button"
                        onClick={openAddForm}
                    >
                        <span>+</span> Add Category
                    </button>
                </div>

                {/* Search and Filters */}
                <div className="category-toolbar">

                    <div className="category-search">
                        <span className="category-search-icon">⌕</span>

                        <input
                            type="text"
                            placeholder="Search categories..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                        />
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

                {/* Feedback */}
                {message && (
                    <div
                        className={`category-message ${messageType}`}
                        role="status"
                    >
                        {message}
                        <button
                            type="button"
                            onClick={() => setMessage('')}
                            aria-label="Close message"
                        >
                            ×
                        </button>
                    </div>
                )}

                {/* Category Cards */}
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
                                            <span>✎</span> Edit
                                        </button>

                                        <button
                                            type="button"
                                            className="category-delete-button"
                                            disabled={category.isStatic}
                                            onClick={() =>
                                                handleDeleteCategory(category)
                                            }
                                        >
                                            <span>▤</span> Delete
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

            </section>

            {/* Add / Edit Category Form */}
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
                                    : 'Add New Category'}
                            </h2>

                            <p>
                                Enter the details for your recipe category.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="category-close-button"
                            onClick={resetForm}
                            aria-label="Close form"
                        >
                            ×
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
                                        setCategoryDescription(
                                            event.target.value
                                        )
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
