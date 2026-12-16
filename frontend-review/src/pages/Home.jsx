
import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import RecipeCard from '../components/RecipeCard';
import { recipes } from '../data/recipes';

import {
    getRecipes,
    getFeaturedRecipes,
    getCategories
} from '../services/portalApi';

import { getImageUrl } from '../api';

import './Home.css';

const defaultStaticRecipes = [
    {
        id: 1,
        name: 'Vegetable Biryani',
        category: 'Indian',
        description: 'A delicious and flavorful vegetable biryani.',
        featured: true
    },
    {
        id: 2,
        name: 'Masala Dosa',
        category: 'Indian',
        description: 'Crispy dosa served with chutney and sambar.',
        featured: false
    },
    {
        id: 3,
        name: 'Chocolate Cake',
        category: 'Dessert',
        description: 'A soft and rich chocolate cake.',
        featured: true
    },
    {
        id: 4,
        name: 'Paneer Butter Masala',
        category: 'Indian',
        description: 'Creamy paneer cooked in a rich tomato gravy.',
        featured: false
    },
    {
        id: 5,
        name: 'Fruit Salad',
        category: 'Healthy',
        description: 'A refreshing mix of fresh fruits.',
        featured: false
    }
];

const categories = [
    { name: 'Biryani', icon: '🍛', description: 'Aromatic rice favourites' },
    { name: 'Starters', icon: '🍢', description: 'Small bites, big flavours' },
    { name: 'Main Course', icon: '🍲', description: 'Delicious everyday meals' },
    { name: 'South Indian', icon: '🥞', description: 'Traditional South Indian dishes' },
    { name: 'Chinese', icon: '🍜', description: 'Your favourite Asian flavours' },
    { name: 'Dessert', icon: '🍰', description: 'Something sweet to finish' }
];

function getSavedStaticRecipes() {
    try {
        const savedRecipes = localStorage.getItem('featuredStaticRecipes');

        if (!savedRecipes) {
            return defaultStaticRecipes;
        }

        const parsedRecipes = JSON.parse(savedRecipes);

        return Array.isArray(parsedRecipes)
            ? parsedRecipes
            : defaultStaticRecipes;
    } catch (error) {
        console.error('Unable to read saved featured recipes:', error);
        return defaultStaticRecipes;
    }
}

function normalizeRecipeName(recipe) {
    return String(recipe?.title || recipe?.name || '')
        .trim()
        .toLowerCase();
}

// Find the actual recipe from the local recipes data using its name.
function getLocalRecipe(recipe) {
    const recipeName = normalizeRecipeName(recipe);

    return recipes.find(
        (staticRecipe) =>
            normalizeRecipeName(staticRecipe) === recipeName
    ) || null;
}

function getLocalRecipeImage(recipe) {
    const matchingRecipe = getLocalRecipe(recipe);

    return matchingRecipe?.image || matchingRecipe?.image_url || null;
}

function getDatabaseRecipeImage(recipe) {
    if (!recipe?.image_url) {
        return null;
    }

    return getImageUrl(recipe.image_url);
}

function Home() {
    const navigate = useNavigate();

    const [search, setSearch] = useState('');
    const [backendRecipes, setBackendRecipes] = useState([]);
    const [allDatabaseRecipes, setAllDatabaseRecipes] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');

    const [staticRecipes] = useState(getSavedStaticRecipes);

    useEffect(() => {
        let isMounted = true;

        async function loadFeaturedRecipes() {
            try {
                setIsLoading(true);
                setErrorMessage('');

                const [
                    featuredResponse,
                    allRecipesResponse,
                    categoryResponse
                ] = await Promise.all([
                    getFeaturedRecipes(),
                    getRecipes({
                        page: 1,
                        page_size: 100
                    }),
                    getCategories()
                ]);

                const featuredData = Array.isArray(featuredResponse)
                    ? featuredResponse
                    : featuredResponse?.items || [];

                const allRecipeData = Array.isArray(allRecipesResponse)
                    ? allRecipesResponse
                    : allRecipesResponse?.items || [];

                const categoryData = Array.isArray(categoryResponse)
                    ? categoryResponse
                    : categoryResponse?.items || [];

                const formatRecipe = (recipe) => {
                    const category = categoryData.find(
                        (item) =>
                            Number(item.id) === Number(recipe.category_id)
                    );

                    const databaseImage = getDatabaseRecipeImage(recipe);
                    const localImage = getLocalRecipeImage(recipe);

                    return {
                        ...recipe,

                        id: recipe.id,

                        routeId: `db-${recipe.id}`,

                        title: recipe.title || recipe.name,
                        name: recipe.title || recipe.name,

                        category: {
                            name: category?.name || 'Recipe'
                        },

                        image: databaseImage || localImage,
                        image_url: recipe.image_url || null,

                        cook_time_minutes: recipe.cook_time_minutes,

                        source: 'database',
                        isDatabaseRecipe: true
                    };
                };

                const formattedAllRecipes = allRecipeData
                    .filter(
                        (recipe) =>
                            !recipe.status ||
                            String(recipe.status).toLowerCase() === 'published'
                    )
                    .map(formatRecipe);

                const formattedFeaturedRecipes = featuredData
                    .map(formatRecipe);

                if (isMounted) {
                    setAllDatabaseRecipes(formattedAllRecipes);
                    setBackendRecipes(formattedFeaturedRecipes);
                }
            } catch (error) {
                console.error('Unable to load featured recipes:', error);

                if (isMounted) {
                    setErrorMessage(
                        error.message ||
                        'Unable to load database recipes.'
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadFeaturedRecipes();

        window.addEventListener(
            'recipe-image-updated',
            loadFeaturedRecipes
        );

        window.addEventListener(
            'backend-recipes-updated',
            loadFeaturedRecipes
        );

        return () => {
            isMounted = false;

            window.removeEventListener(
                'recipe-image-updated',
                loadFeaturedRecipes
            );

            window.removeEventListener(
                'backend-recipes-updated',
                loadFeaturedRecipes
            );
        };
    }, []);

    // Replace matching static featured recipes with database recipes.
    const staticFeaturedRecipes = staticRecipes
        .filter((recipe) => recipe.featured === true)
        .map((staticRecipe) => {
            const matchingDatabaseRecipe = allDatabaseRecipes.find(
                (databaseRecipe) =>
                    normalizeRecipeName(databaseRecipe) ===
                    normalizeRecipeName(staticRecipe)
            );

            const matchingLocalRecipe = getLocalRecipe(staticRecipe);
            const localImage = getLocalRecipeImage(staticRecipe);

            if (matchingDatabaseRecipe) {
                return {
                    ...matchingDatabaseRecipe,

                    routeId: `db-${matchingDatabaseRecipe.id}`,
                    isDatabaseRecipe: true,

                    image:
                        matchingDatabaseRecipe.image ||
                        matchingDatabaseRecipe.image_url ||
                        localImage,

                    image_url: matchingDatabaseRecipe.image_url || null,

                    featured: true,
                    source: 'database'
                };
            }

            // Use the actual local recipe ID, not the placeholder ID.
            return {
                ...staticRecipe,

                id: matchingLocalRecipe?.id ?? staticRecipe.id,

                title: staticRecipe.name,
                name: staticRecipe.name,

                category: {
                    name: staticRecipe.category || 'Recipe'
                },

                image: localImage,
                image_url: null,

                source: 'static',
                isDatabaseRecipe: false
            };
        });

    // Avoid displaying the same recipe twice.
    const displayedRecipeNames = new Set(
        staticFeaturedRecipes.map(normalizeRecipeName)
    );

    const uniqueBackendRecipes = backendRecipes.filter(
        (recipe) =>
            !displayedRecipeNames.has(normalizeRecipeName(recipe))
    );

    const featuredRecipes = [
        ...staticFeaturedRecipes,
        ...uniqueBackendRecipes
    ].filter(
        (recipe, index, self) =>
            self.findIndex(
                (item) =>
                    String(item.routeId || item.id) ===
                    String(recipe.routeId || recipe.id)
            ) === index
    );

    // Count unique static and database recipes.
    const totalRecipeCount = useMemo(() => {
        const uniqueRecipes = new Set();

        recipes.forEach((recipe) => {
            uniqueRecipes.add(normalizeRecipeName(recipe));
        });

        allDatabaseRecipes.forEach((recipe) => {
            uniqueRecipes.add(normalizeRecipeName(recipe));
        });

        return uniqueRecipes.size;
    }, [allDatabaseRecipes]);

    const handleSearch = (event) => {
        event.preventDefault();

        const searchTerm = search.trim();

        navigate(
            searchTerm
                ? `/recipes?search=${encodeURIComponent(searchTerm)}`
                : '/recipes'
        );
    };

    // Keep the existing static hero image.
    const heroImage = recipes[0]?.image;

    return (
        <main className="home-page">

            {/* HERO SECTION */}
            <section className="home-hero">

                <div className="home-hero-overlay" />

                <div className="home-hero-content">

                    <span className="home-eyebrow">
                        <span>✦</span> GOOD FOOD, GOOD MOOD
                    </span>

                    <h1>
                        Discover the joy
                        <br />
                        of <span>homemade cooking.</span>
                    </h1>

                    <p>
                        Explore delicious recipes, discover new flavours
                        and bring happiness to your kitchen.
                    </p>

                    <form
                        className="home-search"
                        onSubmit={handleSearch}
                        role="search"
                    >

                        <span className="home-search-icon" aria-hidden="true">
                            ⌕
                        </span>

                        <input
                            type="search"
                            placeholder="Search your favourite recipes..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            aria-label="Search recipes"
                        />

                        <button type="submit">
                            Explore Now <span>→</span>
                        </button>

                    </form>

                    <div className="home-hero-note">
                        <span>🍽️</span>
                        <span>Made with love. Served with happiness.</span>
                    </div>

                </div>

                <div className="home-hero-image">
                    {heroImage ? (
                        <img
                            src={heroImage}
                            alt="Delicious freshly prepared food"
                            onError={(event) => {
                                event.currentTarget.style.display = 'none';
                            }}
                        />
                    ) : (
                        <div className="home-hero-image-fallback">
                            🍲
                        </div>
                    )}
                </div>

                <div className="home-hero-label">
                    <span>CHEF'S SPECIAL</span>
                    <strong>Delicious moments start here.</strong>
                </div>

            </section>

            {/* WELCOME SECTION */}
            <section className="home-welcome">

                <div className="home-welcome-content">
                    <span className="home-section-tag">
                        WELCOME TO OUR KITCHEN
                    </span>

                    <h2>
                        Cooking is an art. <span>Let's create!</span>
                    </h2>

                    <p>
                        From traditional favourites to exciting new dishes,
                        find something wonderful to cook today.
                    </p>
                </div>

                <div className="home-welcome-stats">

                    <div className="home-stat-item">
                        <strong>{totalRecipeCount}+</strong>
                        <span>Recipes</span>
                    </div>

                    <div className="home-stat-item">
                        <strong>{categories.length}</strong>
                        <span>Food Categories</span>
                    </div>

                </div>

            </section>

            {/* CATEGORIES SECTION */}
            <section className="home-categories">

                <div className="home-section-heading">

                    <div>
                        <span className="home-section-tag">
                            EXPLORE BY TASTE
                        </span>

                        <h2>What are you craving?</h2>

                        <p>
                            Find something delicious for every mood.
                        </p>
                    </div>

                    <Link to="/recipes" className="home-text-link">
                        View all recipes <span>→</span>
                    </Link>

                </div>

                <div className="home-category-list">

                    {categories.map((category) => (
                        <Link
                            to={`/recipes?category=${encodeURIComponent(category.name)}`}
                            className="home-category-item"
                            key={category.name}
                        >

                            <span className="home-category-icon">
                                {category.icon}
                            </span>

                            <strong>{category.name}</strong>

                            <small>{category.description}</small>

                            <span className="home-category-arrow">
                                Explore dishes →
                            </span>

                        </Link>
                    ))}

                </div>

            </section>

            {/* FEATURED RECIPES SECTION */}
            <section
                className="home-featured"
                id="recipes"
                aria-busy={isLoading}
            >

                <div className="home-section-heading">

                    <div>
                        <span className="home-section-tag">
                            HANDPICKED FOR YOU
                        </span>

                        <h2>Our delicious favourites</h2>

                        <p>
                            Recipes that make every meal special.
                        </p>
                    </div>

                    <Link to="/recipes" className="home-view-all">
                        Explore all recipes <span>→</span>
                    </Link>

                </div>

                {isLoading ? (

                    <div className="home-loading">
                        <span className="home-loading-icon">🍳</span>
                        <p>Preparing something delicious...</p>
                    </div>

                ) : featuredRecipes.length > 0 ? (

                    <div className="home-featured-grid">
                        {featuredRecipes.map((recipe) => (
                            <RecipeCard
                                key={recipe.routeId || recipe.id}
                                recipe={recipe}
                            />
                        ))}
                    </div>

                ) : (

                    <div className="home-empty">
                        <span>🍲</span>
                        <h3>No recipes available yet</h3>
                        <p>
                            Come back soon to discover delicious dishes.
                        </p>

                        <Link to="/recipes" className="home-text-link">
                            Browse all recipes →
                        </Link>
                    </div>

                )}

                {errorMessage && (
                    <p className="home-error-message" role="status">
                        {errorMessage}
                    </p>
                )}

            </section>

            {/* BOTTOM COOKING BANNER */}
            <section className="home-bottom-banner">

                <div className="home-banner-content">

                    <span>
                        ❤️ A LITTLE LOVE IN EVERY RECIPE
                    </span>

                    <h2>
                        Your next favourite meal is waiting.
                    </h2>

                    <p>
                        Discover something delicious and make today memorable.
                    </p>

                    <Link to="/recipes" className="home-banner-button">
                        Find Your Recipe <span>→</span>
                    </Link>

                </div>

                <div
                    className="home-banner-decoration"
                    aria-hidden="true"
                >
                    🍽️
                </div>

            </section>

        </main>
    );
}

export default Home;
