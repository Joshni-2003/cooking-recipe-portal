
import './RecipeCard.css';
import { Link } from 'react-router-dom';
import { useFavorites } from '../context/FavoritesContext';

function RecipeCard({ recipe }) {
    const { toggleFavorite, isFavorite } = useFavorites();

    // Identify database recipes consistently.
    const isDatabaseRecipe =
        recipe.isDatabaseRecipe === true ||
        recipe.source === 'database' ||
        recipe.source === 'backend' ||
        String(recipe.routeId || '').startsWith('db-') ||
        String(recipe.routeId || '').startsWith('database-');

    // Database recipes use db-ID.
    // Static recipes keep their original IDs.
    const favoriteIdentity = isDatabaseRecipe
        ? (recipe.routeId || `db-${recipe.id}`)
        : recipe.id;

    const favorite = isFavorite(favoriteIdentity);

    // API base URL
    const apiBaseUrl = (
        import.meta.env.VITE_API_BASE_URL ||
        'http://127.0.0.1:8000'
    ).replace(/\/+$/, '');

    // Vite base path for GitHub Pages
    const basePath = import.meta.env.BASE_URL;

    // Get image from recipe data
    const rawImage = recipe.image || recipe.image_url || '';

    // Resolve image URL
    let imageSource = '';

    if (typeof rawImage === 'string' && rawImage.trim()) {
        const image = rawImage.trim();

        // Already complete image URL
        if (
            image.startsWith('data:image/') ||
            image.startsWith('http://') ||
            image.startsWith('https://') ||
            image.startsWith('blob:')
        ) {
            imageSource = image;
        }

        // Already contains Vite base path
        else if (image.startsWith(basePath)) {
            imageSource = image;
        }

        // Static assets from Vite / GitHub Pages
        else if (
            image.startsWith('/assets/') ||
            image.startsWith('/cooking-recipe-portal/assets/')
        ) {
            imageSource = `${basePath}${image.replace(/^\/+/, '') .replace(/^cooking-recipe-portal\//, '')}`;
        }

        // Backend uploaded images
        else if (image.startsWith('/uploads/')) {
            imageSource = `${apiBaseUrl}${image}`;
        }

        // Other backend absolute paths
        else if (image.startsWith('/')) {
            imageSource = `${apiBaseUrl}${image}`;
        }

        // Relative image paths
        else {
            imageSource = image;
        }
    } else if (rawImage && typeof rawImage !== 'string') {
        imageSource = rawImage;
    }

    const recipeName = recipe.name || recipe.title || 'Recipe';

    const categoryName =
        recipe.category?.name ||
        recipe.category ||
        'Other';

    const cookingTime =
        recipe.cookingTime ??
        recipe.cook_time_minutes ??
        recipe.time ??
        'Not specified';

    const recipeUrl = `/recipes/${recipe.routeId || recipe.id}`;

    // Favorite handler
    const handleFavorite = async () => {
        try {
            await toggleFavorite(favoriteIdentity);
        } catch (error) {
            console.error('Unable to update favorite:', error);

            window.alert(
                error.message ||
                'Unable to update favorite. Please try again.'
            );
        }
    };

    return (
        <article className="recipe-card">
            <div className="recipe-image-container">

                {imageSource && (
                    <img
                        src={imageSource}
                        alt={recipeName}
                        className="recipe-image"
                        loading="lazy"
                        onError={(event) => {
                            console.error(
                                'Recipe image failed to load:',
                                imageSource
                            );

                            event.currentTarget.style.display = 'none';

                            const fallback =
                                event.currentTarget.nextElementSibling;

                            if (fallback) {
                                fallback.style.display = 'grid';
                            }
                        }}
                    />
                )}

                <div
                    className="recipe-image-fallback"
                    style={{
                        display: imageSource ? 'none' : 'grid'
                    }}
                    aria-label="Recipe image unavailable"
                >
                    <svg
                        viewBox="0 0 64 64"
                        width="58"
                        height="58"
                        fill="none"
                        aria-hidden="true"
                    >
                        <path
                            d="M12 29h40l-4 17a8 8 0 0 1-8 6H24a8 8 0 0 1-8-6l-4-17Z"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                        />

                        <path
                            d="M9 29h46M20 20c-3-4 3-6 0-10M32 20c-3-4 3-6 0-10M44 20c-3-4 3-6 0-10"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        />
                    </svg>

                    <span>Recipe image unavailable</span>
                </div>

                <button
                    type="button"
                    className={`favorite-btn ${favorite ? 'is-favorite' : ''}`}
                    onClick={handleFavorite}
                    aria-label={
                        favorite
                            ? 'Remove from favorites'
                            : 'Add to favorites'
                    }
                    aria-pressed={favorite}
                    title={
                        favorite
                            ? 'Remove from favorites'
                            : 'Add to favorites'
                    }
                >
                    <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill={favorite ? 'currentColor' : 'none'}
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
                    </svg>
                </button>

            </div>

            <div className="recipe-card-content">

                <h3>{recipeName}</h3>

                <div className="recipe-card-meta">

                    <p>
                        <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M3 11h18M5 11l1.5 8h11L19 11M8 7a4 4 0 0 1 8 0M12 3v1" />
                        </svg>

                        <span>{categoryName}</span>
                    </p>

                    <p>
                        <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                        </svg>

                        <span>
                            {typeof cookingTime === 'number'
                                ? `${cookingTime} min`
                                : cookingTime}
                        </span>
                    </p>

                </div>

                <Link
                    to={recipeUrl}
                    className="view-recipe-btn"
                >
                    View Recipe

                    <svg
                        viewBox="0 0 24 24"
                        width="17"
                        height="17"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                </Link>

            </div>
        </article>
    );
}

export default RecipeCard;
