
import './RecipeCard.css';
import { Link } from 'react-router-dom';
import { useFavorites } from '../context/FavoritesContext';

function RecipeCard({ recipe }) {
    const { toggleFavorite, isFavorite } = useFavorites();

    const isDatabaseRecipe =
        recipe.isDatabaseRecipe ||
        String(recipe.routeId || '').startsWith('db-') ||
        String(recipe.routeId || '').startsWith('database-');

    const favoriteIdentity = isDatabaseRecipe
        ? (recipe.routeId || `db-${recipe.id}`)
        : recipe.id;

    const favorite = isFavorite(favoriteIdentity);

    const apiBaseUrl = (
        import.meta.env.VITE_API_BASE_URL ||
        'http://127.0.0.1:8000'
    ).replace(/\/+$/, '');

    const rawImage = recipe.image || recipe.image_url || '';

    // Handle local images, external URLs, Base64 and backend images
    let imageSource = '';

    if (typeof rawImage === 'string') {
        if (
            rawImage.startsWith('data:image/') ||
            rawImage.startsWith('http://') ||
            rawImage.startsWith('https://')
        ) {
            imageSource = rawImage;
        } else if (
            rawImage.startsWith('/src/assets/') ||
            rawImage.startsWith('/assets/')
        ) {
            imageSource = rawImage;
        } else if (rawImage.startsWith('/')) {
            imageSource = `${apiBaseUrl}${rawImage}`;
        }
    } else if (rawImage) {
        imageSource = rawImage;
    }

    const recipeName = recipe.name || recipe.title || 'Recipe';

    const categoryName =
        recipe.category?.name ||
        recipe.category ||
        'Other';

    const cookingTime =
        recipe.cookingTime ||
        recipe.cook_time_minutes ||
        recipe.time ||
        'Not specified';

    const recipeUrl = `/recipes/${recipe.routeId || recipe.id}`;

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

            {/* RECIPE IMAGE */}
            <div className="recipe-image-container">

                {imageSource ? (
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
                ) : null}

                <div
                    className="recipe-image-fallback"
                    style={{
                        display: imageSource ? 'none' : 'grid'
                    }}
                    aria-label="Recipe image unavailable"
                >
                    🍲
                </div>

                {/* FAVORITE BUTTON */}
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
                    {favorite ? '❤️' : '🤍'}
                </button>

            </div>

            {/* RECIPE DETAILS */}
            <div className="recipe-card-content">

                <h3>{recipeName}</h3>

                <div className="recipe-card-meta">

                    <p>
                        <span>🍽️</span>
                        <span>{categoryName}</span>
                    </p>

                    <p>
                        <span>⏱️</span>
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
                    View Recipe <span>→</span>
                </Link>

            </div>

        </article>
    );
}

export default RecipeCard;
