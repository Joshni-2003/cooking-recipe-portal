
import './FeaturedRecipes.css';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

import {
    getAdminFeaturedRecipes,
    getCategories,
    setRecipeFeatured
} from '../services/portalApi';

import featuredHero from '../assets/featured-hero.jpg';
import vegetableBiryani from '../assets/vegetable-biryani.jpg';
import masalaDosa from '../assets/masala-dosa.jpg';
import chocolateCake from '../assets/chocolate-cake.jpg';
import paneerButterMasala from '../assets/paneer-butter-masala.jpg';
import fruitSalad from '../assets/fruit-salad.jpg';

function FeaturedRecipes() {

    // DEFAULT STATIC RECIPES
    const defaultStaticRecipes = [
        {
            id: 1,
            name: 'Vegetable Biryani',
            category: 'Indian',
            description: 'A delicious and flavorful vegetable biryani.',
            image: vegetableBiryani,
            featured: true,
            source: 'static'
        },
        {
            id: 2,
            name: 'Masala Dosa',
            category: 'Indian',
            description: 'Crispy dosa served with chutney and sambar.',
            image: masalaDosa,
            featured: false,
            source: 'static'
        },
        {
            id: 3,
            name: 'Chocolate Cake',
            category: 'Dessert',
            description: 'A soft and rich chocolate cake.',
            image: chocolateCake,
            featured: true,
            source: 'static'
        },
        {
            id: 4,
            name: 'Paneer Butter Masala',
            category: 'Indian',
            description: 'Creamy paneer cooked in a rich tomato gravy.',
            image: paneerButterMasala,
            featured: false,
            source: 'static'
        },
        {
            id: 5,
            name: 'Fruit Salad',
            category: 'Healthy',
            description: 'A refreshing mix of fresh fruits.',
            image: fruitSalad,
            featured: false,
            source: 'static'
        }
    ];

    // STATIC RECIPE STATE
    const [staticRecipes, setStaticRecipes] = useState(() => {
        try {
            const savedRecipes = localStorage.getItem(
                'featuredStaticRecipes'
            );

            if (savedRecipes) {
                const parsedRecipes = JSON.parse(savedRecipes);

                if (Array.isArray(parsedRecipes)) {
                    return parsedRecipes;
                }
            }
        } catch (error) {
            console.error('Unable to load saved recipes:', error);
        }

        return defaultStaticRecipes;
    });

    // PAGE STATES
    const [backendRecipes, setBackendRecipes] = useState([]);
    const [categories, setCategories] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState('All');
    const [message, setMessage] = useState('');
    const [showInfo, setShowInfo] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [updatingRecipe, setUpdatingRecipe] = useState(null);

    // SAVE STATIC RECIPES
    useEffect(() => {
        try {
            localStorage.setItem(
                'featuredStaticRecipes',
                JSON.stringify(staticRecipes)
            );
        } catch (error) {
            console.error('Unable to save featured recipes:', error);
        }
    }, [staticRecipes]);

    // LOAD BACKEND RECIPES
    useEffect(() => {
        loadBackendRecipes();
    }, []);

    async function loadBackendRecipes() {
        try {
            setIsLoading(true);

            const [recipeResponse, categoryResponse] =
                await Promise.all([
                    getAdminFeaturedRecipes(),
                    getCategories()
                ]);

            const recipeData = Array.isArray(recipeResponse)
                ? recipeResponse
                : recipeResponse?.items || [];

            const categoryData = Array.isArray(categoryResponse)
                ? categoryResponse
                : categoryResponse?.items || [];

            setCategories(categoryData);

            const formattedRecipes = recipeData.map((recipe) => {
                const category = categoryData.find(
                    (item) =>
                        Number(item.id) === Number(recipe.category_id)
                );

                return {
                    id: recipe.id,
                    name: recipe.title,
                    category: category?.name || 'Recipe',
                    description: recipe.description || '',
                    image: recipe.image_url || '',
                    featured: recipe.is_featured === true,
                    source: 'backend'
                };
            });

            setBackendRecipes(formattedRecipes);

        } catch (error) {
            setMessage(
                error.message ||
                'Unable to load recipes. Please check your admin login.'
            );
            setShowInfo(true);

        } finally {
            setIsLoading(false);
        }
    }

    // COMBINE STATIC AND BACKEND RECIPES
    const recipes = [
        ...staticRecipes,
        ...backendRecipes
    ];

    // STATISTICS
    const featuredCount = recipes.filter(
        (recipe) => recipe.featured
    ).length;

    const totalCount = recipes.length;

    // CATEGORY OPTIONS
    const categoryOptions = [
        ...new Set([
            ...staticRecipes.map((recipe) => recipe.category),
            ...categories.map((category) => category.name)
        ])
    ].filter(Boolean);

    // SEARCH AND CATEGORY FILTER
    const filteredRecipes = recipes.filter((recipe) => {
        const matchesSearch = (recipe.name || '')
            .toLowerCase()
            .includes(searchTerm.toLowerCase());

        const matchesCategory =
            filter === 'All' || recipe.category === filter;

        return matchesSearch && matchesCategory;
    });

    // TOGGLE FEATURED STATUS
    async function toggleFeatured(recipe) {
        const newFeaturedStatus = !recipe.featured;

        setMessage('');
        setShowInfo(true);

        // STATIC RECIPE
        if (recipe.source === 'static') {
            setStaticRecipes((previousRecipes) =>
                previousRecipes.map((item) =>
                    item.id === recipe.id
                        ? {
                            ...item,
                            featured: newFeaturedStatus
                        }
                        : item
                )
            );

            setMessage(
                newFeaturedStatus
                    ? 'Recipe added to featured collection successfully.'
                    : 'Recipe removed from featured collection.'
            );

            return;
        }

        // BACKEND RECIPE
        try {
            setUpdatingRecipe(recipe.id);

            const response = await setRecipeFeatured(
                recipe.id,
                newFeaturedStatus
            );

            if (
                response &&
                response.is_featured !== undefined &&
                response.is_featured !== newFeaturedStatus
            ) {
                throw new Error(
                    'The server did not save the featured status.'
                );
            }

            const recipeResponse = await getAdminFeaturedRecipes();

            const recipeData = Array.isArray(recipeResponse)
                ? recipeResponse
                : recipeResponse?.items || [];

            const updatedRecipe = recipeData.find(
                (item) => Number(item.id) === Number(recipe.id)
            );

            if (!updatedRecipe) {
                throw new Error(
                    'Recipe was not found after updating.'
                );
            }

            setBackendRecipes((previousRecipes) =>
                previousRecipes.map((item) =>
                    Number(item.id) === Number(recipe.id)
                        ? {
                            ...item,
                            featured:
                                updatedRecipe.is_featured === true
                        }
                        : item
                )
            );

            setMessage(
                updatedRecipe.is_featured === true
                    ? 'Recipe added to Featured successfully.'
                    : 'Recipe removed from Featured successfully.'
            );

        } catch (error) {
            setMessage(
                error.message ||
                'Unable to update featured status. Please try again.'
            );

            await loadBackendRecipes();

        } finally {
            setUpdatingRecipe(null);
        }
    }

    return (
        <div className="featured-recipes-page">

            {/* =================================
                HERO BANNER
            ================================= */}

            <section className="featured-hero">

                <div className="featured-hero-image">
                    <img
                        src={featuredHero}
                        alt="Delicious featured recipes"
                    />
                </div>

                <div className="featured-hero-overlay"></div>

                <div className="featured-hero-content">

                    <span className="featured-eyebrow">
                        FEATURED RECIPES
                    </span>

                    <h1>Discover Our Best Recipes</h1>

                    <p>
                        Handpicked recipes that everyone will love.
                    </p>

                    <div className="featured-hero-line"></div>

                </div>

            </section>

            {/* =================================
                STATISTICS
            ================================= */}

            <section className="featured-stats">

                {/* FEATURED COUNT */}

                <article className="featured-stat-card">

                    <div className="featured-stat-icon">
                        <svg viewBox="0 0 64 64" aria-hidden="true">
                            <path d="M32 5 L40.3 21.8 L59 24.5 L45.5 37.6 L48.7 56.2 L32 47.4 L15.3 56.2 L18.5 37.6 L5 24.5 L23.7 21.8 Z" />
                        </svg>
                    </div>

                    <div className="featured-stat-information">

                        <h2>{featuredCount}</h2>

                        <p>Featured Recipes</p>

                        <span>Currently featured</span>

                    </div>

                </article>

                {/* TOTAL COUNT */}

                <article className="featured-stat-card">

                    <div className="featured-stat-icon">
                        <svg viewBox="0 0 64 64" aria-hidden="true">
                            <path d="M13 5 V22 M21 5 V22 M29 5 V22 M13 15 H29 M21 22 V59" />
                            <path d="M45 5 C37 5 33 15 33 27 C33 36 37 41 42 42 V59 H49 V42 C54 41 58 36 58 27 C58 15 53 5 45 5 Z" />
                        </svg>
                    </div>

                    <div className="featured-stat-information">

                        <h2>{totalCount}</h2>

                        <p>Total Recipes</p>

                        <span>In our collection</span>

                    </div>

                </article>

            </section>

            {/* =================================
                INFORMATION MESSAGE
            ================================= */}

            {showInfo && (
                <div className="featured-message">

                    <div className="featured-message-content">

                        <span className="featured-info-icon">
                            i
                        </span>

                        <span>
                            {message ||
                                'Mark your favourite recipes as featured for better visibility.'}
                        </span>

                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setShowInfo(false);
                            setMessage('');
                        }}
                        aria-label="Close notification"
                    >
                        ×
                    </button>

                </div>
            )}

            {/* =================================
                SEARCH AND FILTER
            ================================= */}

            <section className="featured-toolbar">

                <div className="featured-search">

                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="10.8" cy="10.8" r="7" />
                        <path d="M16 16 L21 21" />
                    </svg>

                    <input
                        type="text"
                        placeholder="Search recipes..."
                        value={searchTerm}
                        onChange={(event) =>
                            setSearchTerm(event.target.value)
                        }
                    />

                </div>

                <div className="featured-select-wrapper">

                    <select
                        value={filter}
                        onChange={(event) =>
                            setFilter(event.target.value)
                        }
                        aria-label="Filter recipes by category"
                    >

                        <option value="All">All Categories</option>

                        {categoryOptions.map((category) => (
                            <option
                                key={category}
                                value={category}
                            >
                                {category}
                            </option>
                        ))}

                    </select>

                </div>

            </section>

            {/* =================================
                COLLECTION HEADING
            ================================= */}

            <section className="featured-section-heading">

                <div>

                    <span className="featured-section-label">
                        FEATURED RECIPES
                    </span>

                    <h2>Our Featured Collection</h2>

                    <p>
                        Explore our handpicked recipe selection.
                    </p>

                </div>

                <span className="featured-result-count">
                    Total Featured: <strong>{featuredCount}</strong>
                </span>

            </section>

            {/* =================================
                RECIPE COLLECTION
            ================================= */}

            <section className="featured-recipes-list">

                {isLoading ? (

                    <div className="no-featured-recipes">

                        <h2>Loading Recipes...</h2>

                        <p>
                            Fetching recipes from the database.
                        </p>

                    </div>

                ) : filteredRecipes.length === 0 ? (

                    <div className="no-featured-recipes">

                        <h2>No Recipes Found</h2>

                        <p>
                            Try another search or choose a different category.
                        </p>

                    </div>

                ) : (

                    filteredRecipes.map((recipe) => (

                        <article
                            className="featured-recipe-card"
                            key={`${recipe.source}-${recipe.id}`}
                        >

                            {/* RECIPE IMAGE */}

                            <div className="featured-card-image">

                                {recipe.image ? (

                                    <img
                                        src={recipe.image}
                                        alt={recipe.name}
                                        loading="lazy"
                                    />

                                ) : (

                                    <div className="featured-image-placeholder">
                                        No image available
                                    </div>

                                )}

                                <span
                                    className={`featured-image-badge ${
                                        recipe.featured
                                            ? 'active'
                                            : 'inactive'
                                    }`}
                                >
                                    {recipe.featured
                                        ? 'Featured'
                                        : 'Not Featured'}
                                </span>

                            </div>

                            {/* RECIPE INFORMATION */}

                            <div className="featured-recipe-info">

                                <span className="featured-category">
                                    {recipe.category}
                                </span>

                                <h2>{recipe.name}</h2>

                                <p>
                                    {recipe.description ||
                                        'Discover this delicious recipe from our collection.'}
                                </p>

                                {/* CARD BUTTONS */}

                                <div className="featured-card-footer">

                                    <button
                                        type="button"
                                        className={
                                            recipe.featured
                                                ? 'remove-featured-btn'
                                                : 'make-featured-btn'
                                        }
                                        onClick={() =>
                                            toggleFeatured(recipe)
                                        }
                                        disabled={
                                            updatingRecipe === recipe.id
                                        }
                                    >

                                        {updatingRecipe === recipe.id
                                            ? 'Updating...'
                                            : recipe.featured
                                                ? 'Remove Featured'
                                                : 'Make Featured'}

                                    </button>

                                    <Link
                                        to={`/recipes/${recipe.id}`}
                                        className="featured-details-btn"
                                    >
                                        View Details
                                    </Link>

                                </div>

                            </div>

                        </article>

                    ))

                )}

            </section>

            {/* =================================
                BOTTOM FOOTER
            ================================= */}

            <footer className="featured-bottom">

                <span className="featured-bottom-line"></span>

                <p>Premium recipes. Better living.</p>

                <span className="featured-bottom-line"></span>

                <strong>RECIPE PORTAL / 2026</strong>

            </footer>

        </div>
    );
}

export default FeaturedRecipes;
