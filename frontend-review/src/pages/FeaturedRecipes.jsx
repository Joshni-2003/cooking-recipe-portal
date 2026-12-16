
import './FeaturedRecipes.css';

import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';

import {
    getAdminFeaturedRecipes,
    getCategories,
    setRecipeFeatured
} from '../services/portalApi';

import { getImageUrl } from '../api';

import featuredHero from '../assets/featured-hero.jpg';
import vegetableBiryani from '../assets/vegetable-biryani.jpg';
import masalaDosa from '../assets/masala-dosa.jpg';
import chocolateCake from '../assets/ChocolateCake.jpg';
import paneerButterMasala from '../assets/paneer-butter-masala.jpg';


function getRecipeDetailsPath(recipe) {
    if (recipe.source === 'backend') {
        return `/recipes/db-${recipe.id}`;
    }

    const staticRecipeIds = {
        'vegetable biryani': 1,
        'masala dosa': 19,
        'chocolate cake': 28,
        'paneer butter masala': 14
    };

    const recipeName = (recipe.name || '').trim().toLowerCase();
    const correctId = staticRecipeIds[recipeName];

    return correctId ? `/recipes/${correctId}` : null;
}


function FeaturedRecipes() {

    const defaultStaticRecipes = [
        {
            id: 1,
            name: 'Vegetable Biryani',
            category: 'Biryani',
            description:
                'Aromatic basmati rice cooked with fresh vegetables and traditional spices.',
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
        }
    ];

    const [staticRecipes, setStaticRecipes] = useState(() => {
        try {
            const savedRecipes = localStorage.getItem('featuredStaticRecipes');

            if (savedRecipes) {
                const parsedRecipes = JSON.parse(savedRecipes);

                if (Array.isArray(parsedRecipes)) {
                    return parsedRecipes
                        .filter(
                            recipe =>
                                recipe.name?.trim().toLowerCase() !==
                                'fruit salad'
                        )
                        .map(recipe =>
                            recipe.name?.trim().toLowerCase() ===
                            'chocolate cake'
                                ? { ...recipe, image: chocolateCake }
                                : recipe
                        );
                }
            }
        } catch (error) {
            console.error('Unable to load saved recipes:', error);
        }

        return defaultStaticRecipes;
    });

    const [backendRecipes, setBackendRecipes] = useState([]);
    const [categories, setCategories] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState('All');
    const [message, setMessage] = useState('');
    const [showInfo, setShowInfo] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [updatingRecipe, setUpdatingRecipe] = useState(null);


    // Save static recipes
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


    // Get recipe image
    function getRecipeImage(imagePath) {
        if (!imagePath || typeof imagePath !== 'string') {
            return '';
        }

        const image = imagePath.trim();

        if (!image || image.toLowerCase().includes('/src/assets/')) {
            return '';
        }

        if (
            image.startsWith('http://') ||
            image.startsWith('https://') ||
            image.startsWith('data:') ||
            image.startsWith('blob:')
        ) {
            return image;
        }

        return getImageUrl(image);
    }


    // Load backend recipes
    const loadBackendRecipes = useCallback(async () => {
        try {
            setIsLoading(true);

            const [recipeResponse, categoryResponse] = await Promise.all([
                getAdminFeaturedRecipes(),
                getCategories()
            ]);

            const recipeData = Array.isArray(recipeResponse)
                ? recipeResponse
                : recipeResponse?.items || recipeResponse?.recipes || [];

            const categoryData = Array.isArray(categoryResponse)
                ? categoryResponse
                : categoryResponse?.items || categoryResponse?.categories || [];

            setCategories(categoryData);

            const formattedRecipes = recipeData.map(recipe => {
                const category = categoryData.find(
                    item => Number(item.id) === Number(recipe.category_id)
                );

                return {
                    id: recipe.id,
                    name: recipe.title || recipe.name || 'Untitled Recipe',
                    category:
                        recipe.category_name || category?.name || 'Recipe',
                    description: recipe.description || '',
                    image: getRecipeImage(
                        recipe.image_url || recipe.image || recipe.imageUrl
                    ),
                    featured:
                        recipe.is_featured === true ||
                        recipe.is_featured === 1,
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
    }, []);


    // Initial loading and image update listener
    useEffect(() => {
        loadBackendRecipes();

        window.addEventListener(
            'recipe-image-updated',
            loadBackendRecipes
        );

        return () => {
            window.removeEventListener(
                'recipe-image-updated',
                loadBackendRecipes
            );
        };
    }, [loadBackendRecipes]);


    // Remove duplicate static recipes already available in backend
    const backendRecipeNames = new Set(
        backendRecipes.map(recipe =>
            (recipe.name || '').trim().toLowerCase()
        )
    );

    const uniqueStaticRecipes = staticRecipes.filter(
        recipe =>
            recipe.name?.trim().toLowerCase() !== 'fruit salad' &&
            !backendRecipeNames.has(
                (recipe.name || '').trim().toLowerCase()
            )
    );


    // Remove duplicate backend recipes
    const uniqueBackendRecipes = [];
    const seenRecipeNames = new Set();

    backendRecipes.forEach(recipe => {
        const normalizedName = (recipe.name || '').trim().toLowerCase();

        if (
            normalizedName === 'gulab jamun' &&
            Number(recipe.id) === 35
        ) {
            return;
        }

        if (
            normalizedName === 'gulab jamun' &&
            seenRecipeNames.has(normalizedName)
        ) {
            return;
        }

        if (normalizedName === 'gulab jamun') {
            seenRecipeNames.add(normalizedName);
        }

        uniqueBackendRecipes.push(recipe);
    });


    // Combined recipe collection
    const recipes = [
        ...uniqueStaticRecipes,
        ...uniqueBackendRecipes
    ];


    // Recipe statistics
    const featuredCount = recipes.filter(
        recipe => recipe.featured
    ).length;

    const totalCount = recipes.length;
    const regularCount = totalCount - featuredCount;


    // Category options
    const categoryOptions = [
        ...new Set([
            ...recipes.map(recipe => recipe.category),
            ...categories.map(category => category.name)
        ])
    ].filter(Boolean);


    // Search and category filtering
    const filteredRecipes = recipes.filter(recipe => {
        const matchesSearch = (
            `${recipe.name} ${recipe.description} ${recipe.category}`
        )
            .toLowerCase()
            .includes(searchTerm.toLowerCase());

        const matchesCategory =
            filter === 'All' || recipe.category === filter;

        return matchesSearch && matchesCategory;
    });


    // Toggle featured status
    async function toggleFeatured(recipe) {
        const newFeaturedStatus = !recipe.featured;

        setMessage('');
        setShowInfo(true);

        if (recipe.source === 'static') {
            setStaticRecipes(previousRecipes =>
                previousRecipes.map(item =>
                    item.id === recipe.id
                        ? { ...item, featured: newFeaturedStatus }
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

        try {
            setUpdatingRecipe(recipe.id);

            const response = await setRecipeFeatured(
                recipe.id,
                newFeaturedStatus
            );

            if (
                response &&
                response.is_featured !== undefined &&
                Boolean(response.is_featured) !== newFeaturedStatus
            ) {
                throw new Error(
                    'The server did not save the featured status.'
                );
            }

            await loadBackendRecipes();

            setMessage(
                newFeaturedStatus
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


    // JSX
    return (
        <main className="featured-recipes-page">

            {/* HERO */}
            <section
                className="featured-hero"
                style={{
                    backgroundImage: `linear-gradient(
                        90deg,
                        rgba(110, 38, 4, .96) 0%,
                        rgba(173, 64, 5, .82) 42%,
                        rgba(238, 94, 12, .08) 100%
                    ), url(${featuredHero})`
                }}
            >
                <div className="featured-hero-content">
                    <span className="featured-hero-label">
                        <span aria-hidden="true">★</span>
                        CURATED COLLECTION
                    </span>

                    <h1>Featured Recipes</h1>

                    <p>
                        Discover delicious recipes selected for your
                        special cooking collection.
                    </p>

                    <span className="featured-orange-line" />
                </div>
            </section>


            {/* MESSAGE */}
            {showInfo && message && (
                <div className="featured-message" role="status">
                    <span>{message}</span>

                    <button
                        type="button"
                        onClick={() => setShowInfo(false)}
                        aria-label="Close message"
                    >
                        ×
                    </button>
                </div>
            )}


            {/* OVERVIEW */}
            <section className="featured-overview">

                <div className="featured-section-heading">
                    <div>
                        <span className="featured-section-label">
                            COLLECTION OVERVIEW
                        </span>

                        <h2>Manage Featured Recipes</h2>

                        <p>
                            Choose the recipes you want to highlight
                            in your portal.
                        </p>
                    </div>

                    <div className="featured-overview-count">
                        <strong>{totalCount}</strong>
                        <span>Total Recipes</span>
                    </div>
                </div>


                {/* STATISTICS */}
                <div className="featured-stat-grid">

                    <article className="featured-stat-card">
                        <div className="featured-stat-icon">▣</div>

                        <div>
                            <strong>{totalCount}</strong>
                            <h4>Total Recipes</h4>
                            <p>Available collection</p>
                        </div>
                    </article>


                    <article className="featured-stat-card">
                        <div className="featured-stat-icon">★</div>

                        <div>
                            <strong>{featuredCount}</strong>
                            <h4>Featured Recipes</h4>
                            <p>Currently highlighted</p>
                        </div>
                    </article>


                    <article className="featured-stat-card">
                        <div className="featured-stat-icon">+</div>

                        <div>
                            <strong>{regularCount}</strong>
                            <h4>Not Featured</h4>
                            <p>Available to feature</p>
                        </div>
                    </article>

                </div>


                {/* RECIPE COLLECTION */}
                <div className="featured-collection">

                    <div className="featured-section-heading collection-heading">

                        <div>
                            <span className="featured-section-label">
                                RECIPE LIBRARY
                            </span>

                            <h2>Explore Your Recipes</h2>

                            <p>
                                Search, filter and manage your recipe collection.
                            </p>
                        </div>

                        <div className="featured-collection-count">
                            <strong>{filteredRecipes.length}</strong>
                            <span>Showing Recipes</span>
                        </div>

                    </div>


                    {/* SEARCH AND FILTER */}
                    <div className="featured-toolbar">

                        <div className="featured-search">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <circle cx="10.8" cy="10.8" r="7" />
                                <path d="M16 16 L21 21" />
                            </svg>

                            <input
                                type="text"
                                placeholder="Search recipes..."
                                value={searchTerm}
                                onChange={event =>
                                    setSearchTerm(event.target.value)
                                }
                            />
                        </div>


                        <div className="featured-select-wrapper">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <rect x="3" y="3" width="7" height="7" rx="1" />
                                <rect x="14" y="3" width="7" height="7" rx="1" />
                                <rect x="3" y="14" width="7" height="7" rx="1" />
                                <rect x="14" y="14" width="7" height="7" rx="1" />
                            </svg>

                            <select
                                value={filter}
                                onChange={event =>
                                    setFilter(event.target.value)
                                }
                                aria-label="Filter recipes by category"
                            >
                                <option value="All">All Categories</option>

                                {categoryOptions.map(category => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </div>


                        <div className="featured-toolbar-count">
                            <span className="featured-green-dot" />
                            <strong>{featuredCount}</strong>
                            Featured
                        </div>

                    </div>


                    {/* RECIPE GRID */}
                    <div className="featured-recipes-list">

                        {isLoading ? (

                            <div className="featured-empty">
                                <h2>Loading Recipes...</h2>
                                <p>Fetching recipes from the database.</p>
                            </div>

                        ) : filteredRecipes.length === 0 ? (

                            <div className="featured-empty">
                                <h2>No Recipes Found</h2>
                                <p>
                                    Try another search or select a different category.
                                </p>
                            </div>

                        ) : (

                            filteredRecipes.map((recipe, index) => (

                                <article
                                    className={`featured-recipe-card ${
                                        recipe.featured ? 'is-featured' : ''
                                    }`}
                                    key={`${recipe.source}-${recipe.id}`}
                                >

                                    {/* RECIPE IMAGE */}
                                    <div className="featured-card-image">

                                        {recipe.image && (
                                            <img
                                                key={recipe.image}
                                                src={recipe.image}
                                                alt={recipe.name}
                                                loading="lazy"
                                                onError={event => {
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
                                        )}

                                        <div
                                            className="featured-image-placeholder"
                                            style={{
                                                display: recipe.image
                                                    ? 'none'
                                                    : 'grid'
                                            }}
                                        >
                                            Image unavailable
                                        </div>


                                        <span className="featured-image-category">
                                            {recipe.category}
                                        </span>


                                        <span
                                            className={`featured-image-status ${
                                                recipe.featured
                                                    ? 'active'
                                                    : 'inactive'
                                            }`}
                                        >
                                            {recipe.featured
                                                ? '★ Featured'
                                                : 'Not Featured'}
                                        </span>

                                    </div>


                                    {/* RECIPE DETAILS */}
                                    <div className="featured-recipe-info">

                                        <div className="featured-card-top">
                                            <span>RECIPE COLLECTION</span>

                                            <span>
                                                #{String(index + 1).padStart(2, '0')}
                                            </span>
                                        </div>


                                        <h3>{recipe.name}</h3>

                                        <p>
                                            {recipe.description ||
                                                'Discover this delicious recipe from our collection.'}
                                        </p>


                                        {/* ACTION BUTTONS */}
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
                                                        : '★ Make Featured'}
                                            </button>


                                            {getRecipeDetailsPath(recipe) ? (

                                                <Link
                                                    to={getRecipeDetailsPath(recipe)}
                                                    state={{
                                                        recipeImage: recipe.image
                                                    }}
                                                    className="featured-details-btn"
                                                >
                                                    View Details
                                                </Link>

                                            ) : (

                                                <span className="featured-details-btn unavailable">
                                                    Details Unavailable
                                                </span>

                                            )}

                                        </div>

                                    </div>

                                </article>

                            ))

                        )}

                    </div>

                </div>

            </section>

        </main>
    );
}

export default FeaturedRecipes;
