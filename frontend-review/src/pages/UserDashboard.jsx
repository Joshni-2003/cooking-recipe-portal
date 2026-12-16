
import './UserDashboard.css';

import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { recipes as staticRecipes } from '../data/recipes';

import {
    getRecipes,
    getCategories
} from '../services/portalApi';

import userProfileImage from '../assets/UserProfileFood.jpg';
import myDraftsImage from '../assets/MyDraftsFood.jpg';
import favoritesImage from '../assets/FavoritesFood.jpg';
import myReviewsImage from '../assets/MyReviewsFood.jpg';
import exploreImage from '../assets/ExploreFood.jpg';
import dashboardInspirationImage from '../assets/DashboardInspiration.jpg';
import loginFoodImage from '../assets/LoginFood.jpg';


// Get a unique key for each favorite.
function getFavoriteKey(favorite) {
    if (favorite === null || favorite === undefined) {
        return null;
    }

    if (typeof favorite === 'object') {
        const id =
            favorite.id ??
            favorite._id ??
            favorite.recipeId;

        if (id === undefined || id === null) {
            return null;
        }

        return `db-${id}`;
    }

    return String(favorite);
}


// Handle different API response formats.
function getCollection(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.items)) {
        return response.items;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    if (Array.isArray(response?.data?.items)) {
        return response.data.items;
    }

    return [];
}


// Normalize recipe names for duplicate checking.
function normalizeRecipeName(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
}


// Count recipe preparation steps.
function getRecipeSteps(recipe) {
    if (Array.isArray(recipe?.steps)) {
        return recipe.steps.length;
    }

    if (Array.isArray(recipe?.instructions)) {
        return recipe.instructions.length;
    }

    return 0;
}


function UserDashboard() {
    const { user } = useAuth();

    const {
        favorites = [],
        favoritesLoading
    } = useFavorites();

    const [allRecipes, setAllRecipes] = useState([]);
    const [categoryCount, setCategoryCount] = useState(0);
    const [instructionCount, setInstructionCount] = useState(0);
    const [dashboardLoading, setDashboardLoading] = useState(true);

    // Calculate favorites using FavoritesContext.
    const favoriteCount = useMemo(() => {
        if (!Array.isArray(favorites)) {
            return 0;
        }

        const favoriteKeys = new Set(
            favorites
                .map(getFavoriteKey)
                .filter(Boolean)
        );

        return favoriteKeys.size;
    }, [favorites]);


    // Load dashboard recipe and category statistics.
    useEffect(() => {
        let isMounted = true;

        async function loadDashboardData() {
            setDashboardLoading(true);

            const results = await Promise.allSettled([
                getRecipes({
                    page: 1,
                    page_size: 100,
                    sort_by: 'created_at',
                    order: 'desc'
                }),
                getCategories()
            ]);

            if (!isMounted) return;

            let databaseRecipes = [];
            let backendCategories = [];

            // Get published database recipes.
            if (results[0].status === 'fulfilled') {
                const recipeResponse = results[0].value;

                const backendItems = getCollection(recipeResponse);

                databaseRecipes = backendItems.filter(
                    recipe =>
                        String(recipe.status || '').toLowerCase() ===
                        'published'
                );
            } else {
                console.error(
                    'Unable to load published recipes:',
                    results[0].reason
                );
            }

            // Get categories.
            if (results[1].status === 'fulfilled') {
                backendCategories = getCollection(results[1].value);
            } else {
                console.error(
                    'Unable to load categories:',
                    results[1].reason
                );
            }

            // Category mapping.
            const categoryMap = new Map(
                backendCategories.map(category => [
                    Number(category.id),
                    category.name
                ])
            );

            // Normalize database recipes.
            const normalizedDatabaseRecipes = databaseRecipes.map(recipe => ({
                ...recipe,
                name: recipe.title || recipe.name,
                category:
                    categoryMap.get(Number(recipe.category_id)) ||
                    recipe.category ||
                    'Other',
                instructions: Array.isArray(recipe.steps)
                    ? recipe.steps
                        .slice()
                        .sort((a, b) => a.step_number - b.step_number)
                        .map(step => step.instruction)
                    : Array.isArray(recipe.instructions)
                        ? recipe.instructions
                        : []
            }));

            // Combine static and database recipes.
            const combinedRecipes = [
                ...staticRecipes,
                ...normalizedDatabaseRecipes
            ];

            // Remove duplicate recipes by name.
            // Database recipes replace matching static recipes.
            const uniqueRecipesMap = new Map();

            combinedRecipes.forEach(recipe => {
                const recipeName = normalizeRecipeName(
                    recipe.name || recipe.title
                );

                if (recipeName) {
                    uniqueRecipesMap.set(recipeName, recipe);
                }
            });

            const uniqueRecipes = Array.from(
                uniqueRecipesMap.values()
            );

            if (!isMounted) return;

            setAllRecipes(uniqueRecipes);

            // Count unique categories.
            const uniqueCategories = new Set(
                uniqueRecipes
                    .map(recipe => recipe.category)
                    .filter(Boolean)
            );

            setCategoryCount(uniqueCategories.size);

            // Count total cooking steps.
            const totalInstructions = uniqueRecipes.reduce(
                (total, recipe) => total + getRecipeSteps(recipe),
                0
            );

            setInstructionCount(totalInstructions);

            setDashboardLoading(false);
        }

        loadDashboardData().catch(error => {
            console.error('Unable to load dashboard data:', error);

            if (isMounted) {
                setDashboardLoading(false);
            }
        });

        return () => {
            isMounted = false;
        };
    }, []);


    const displayName =
        user?.name ||
        user?.display_name ||
        user?.full_name ||
        user?.email?.split('@')[0] ||
        'Food Lover';


    // Dashboard statistics.
    const stats = [
        {
            icon: '🍲',
            count: dashboardLoading ? '...' : allRecipes.length,
            label: 'Available Recipes',
            color: 'orange',
            description: 'Discover delicious dishes'
        },
        {
            icon: '❤️',
            count:
                dashboardLoading || favoritesLoading
                    ? '...'
                    : favoriteCount,
            label: 'My Favorites',
            color: 'pink',
            description: 'Your saved dishes'
        },
        {
            icon: '📂',
            count: dashboardLoading ? '...' : categoryCount,
            label: 'Recipe Categories',
            color: 'yellow',
            description: 'Explore food collections'
        },
        {
            icon: '👨‍🍳',
            count: dashboardLoading ? '...' : instructionCount,
            label: 'Cooking Steps',
            color: 'green',
            description: 'Steps across published recipes'
        }
    ];


    // Quick access links.
    const quickLinks = [
        {
            title: 'My Profile',
            description: 'View and update your profile',
            icon: '👤',
            image: userProfileImage,
            path: '/profile',
            label: 'PERSONAL SPACE'
        },
        {
            title: 'My Recipes',
            description: 'Manage your created recipes',
            image: loginFoodImage,
            icon: '🍲',
            path: '/my-recipes',
            label: 'MY CREATIONS'
        },
        {
            title: 'My Drafts',
            description: 'Continue editing your drafts',
            image: myDraftsImage,
            icon: '📝',
            path: '/my-drafts',
            label: 'IN PROGRESS'
        },
        {
            title: 'Favorites',
            description: 'Your saved favourite dishes',
            image: favoritesImage,
            icon: '❤️',
            path: '/favorites',
            label: 'SAVED FOR LATER'
        },
        {
            title: 'My Reviews',
            description: 'View your recipe reviews',
            image: myReviewsImage,
            icon: '⭐',
            path: '/my-reviews',
            label: 'YOUR OPINIONS'
        },
        {
            title: 'Explore Recipes',
            description: 'Discover something delicious',
            image: exploreImage,
            icon: '🔍',
            path: '/recipes',
            label: 'FIND INSPIRATION'
        }
    ];


    // User-specific recent activity API is not available yet.
    const activities = [];

    const heroRecipe = Array.isArray(staticRecipes)
        ? staticRecipes.find(recipe => recipe.image)
        : null;


    return (
        <main className="user-dashboard">

            {/* HERO SECTION */}
            <section className="dashboard-hero">

                <div className="dashboard-hero-content">

                    <div className="dashboard-welcome-label">
                        <span className="welcome-sparkle">✦</span>
                        YOUR PERSONAL RECIPE SPACE
                    </div>

                    <h1>
                        Welcome Back,
                        <span>{displayName}! 👋</span>
                    </h1>

                    <p>
                        Discover delicious ideas, manage your recipes
                        and share your love for cooking with the world.
                    </p>

                    <div className="dashboard-hero-actions">

                        <Link
                            to="/create-recipe"
                            className="dashboard-create-btn"
                        >
                            <span>＋</span>
                            Create Recipe
                            <span className="button-arrow">→</span>
                        </Link>

                        <Link
                            to="/recipes"
                            className="dashboard-explore-btn"
                        >
                            Explore Recipes
                        </Link>

                    </div>

                    <div className="dashboard-hero-note">
                        <span>✦</span>
                        Cook it. Share it. Inspire someone.
                    </div>

                </div>

                <div className="dashboard-hero-image">

                    <img
                        src={
                            heroRecipe?.image ||
                            dashboardInspirationImage
                        }
                        alt="Delicious food prepared with love"
                        onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.src =
                                dashboardInspirationImage;
                        }}
                    />

                    <div className="dashboard-image-shade"></div>

                    <div className="dashboard-image-tag">
                        <span>🍃</span>
                        Made with love
                    </div>

                    <div className="dashboard-image-caption">
                        <span>GOOD FOOD, GOOD MOOD</span>
                        <strong>Every recipe tells a story.</strong>
                    </div>

                </div>

            </section>


            {/* STATISTICS */}
            <section className="dashboard-section dashboard-statistics">

                <div className="dashboard-section-heading">

                    <div>
                        <span className="dashboard-small-label">
                            AT A GLANCE
                        </span>

                        <h2>My Statistics</h2>
                    </div>

                    <p>Your cooking journey in numbers</p>

                </div>

                <div className="dashboard-stats-grid">

                    {stats.map((item, index) => (
                        <article
                            className={`dashboard-stat-card ${item.color}`}
                            key={item.label}
                        >

                            <div className="dashboard-stat-top">

                                <div className="dashboard-stat-icon">
                                    {item.icon}
                                </div>

                                <span className="dashboard-stat-number">
                                    0{index + 1}
                                </span>

                            </div>

                            <div className="dashboard-stat-details">

                                <h3>{item.count}</h3>

                                <p>{item.label}</p>

                                <span className="dashboard-stat-description">
                                    {item.description}
                                </span>

                            </div>

                            <span className="dashboard-stat-decoration">
                                ✦
                            </span>

                        </article>
                    ))}

                </div>

            </section>


            {/* QUICK ACCESS */}
            <section className="dashboard-section dashboard-quick-access">

                <div className="dashboard-section-heading">

                    <div>
                        <span className="dashboard-small-label">
                            YOUR SPACE
                        </span>

                        <h2>Quick Access</h2>
                    </div>

                    <p>Everything you need, just one click away</p>

                </div>

                <div className="dashboard-quick-grid">

                    {quickLinks.map((item) => (
                        <Link
                            to={item.path}
                            className="dashboard-quick-card"
                            key={item.title}
                        >

                            <div className="dashboard-quick-image">

                                <img
                                    src={item.image}
                                    alt={item.title}
                                    loading="lazy"
                                    onError={(event) => {
                                        event.currentTarget.style.display = 'none';
                                    }}
                                />

                                <div className="dashboard-quick-image-overlay"></div>

                                <span className="dashboard-quick-label">
                                    {item.label}
                                </span>

                                <span className="dashboard-quick-icon">
                                    {item.icon}
                                </span>

                            </div>

                            <div className="dashboard-quick-info">

                                <div>
                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                </div>

                                <span className="dashboard-quick-arrow">
                                    →
                                </span>

                            </div>

                        </Link>
                    ))}

                </div>

            </section>


            {/* RECENT ACTIVITY AND INSPIRATION */}
            <section className="dashboard-bottom-grid">

                <div className="dashboard-activity-panel">

                    <div className="dashboard-panel-heading">

                        <div>
                            <span className="dashboard-small-label">
                                YOUR LATEST UPDATES
                            </span>

                            <h2>Recent Activity</h2>
                        </div>

                        <span className="dashboard-activity-badge">
                            {activities.length} Activities
                        </span>

                    </div>

                    {activities.length === 0 ? (

                        <div className="dashboard-empty">

                            <div className="dashboard-empty-icon">
                                🍽️
                            </div>

                            <h3>No Recent Activity</h3>

                            <p>
                                Your cooking activities will appear here.
                                Start creating and exploring recipes!
                            </p>

                            <Link to="/create-recipe">
                                Create Your First Recipe →
                            </Link>

                        </div>

                    ) : (

                        <div className="dashboard-activity-list">

                            {activities.map((item) => (
                                <article
                                    className="dashboard-activity-item"
                                    key={item.id}
                                >

                                    <img
                                        src={item.image}
                                        alt=""
                                        loading="lazy"
                                    />

                                    <div className="dashboard-activity-text">
                                        <h3>{item.activity}</h3>
                                        <p>{item.date}</p>
                                    </div>

                                    <span className="dashboard-activity-check">
                                        ✓
                                    </span>

                                </article>
                            ))}

                        </div>

                    )}

                </div>


                <aside className="dashboard-inspiration-panel">

                    <img
                        src={dashboardInspirationImage}
                        alt="Healthy fresh food ingredients"
                        loading="lazy"
                        onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.style.display = 'none';
                        }}
                    />

                    <div className="dashboard-inspiration-overlay">

                        <span className="inspiration-eyebrow">
                            ✦ A LITTLE INSPIRATION
                        </span>

                        <h2>
                            Good food brings people together.
                        </h2>

                        <p>
                            Every dish has a story. Create yours and
                            share it with our food-loving community.
                        </p>

                        <Link to="/create-recipe">
                            Share Your Recipe →
                        </Link>

                    </div>

                </aside>

            </section>


            {/* FOOTER */}
            <footer className="dashboard-footer">

                <div className="dashboard-footer-brand">
                    <span>🍲</span>
                    <strong>RecipePORTAL</strong>
                </div>

                <p>Made with ❤️ for food lovers</p>

                <span>
                    Cooking Recipe Portal © 2026
                </span>

            </footer>

        </main>
    );
}

export default UserDashboard;
