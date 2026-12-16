
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState
} from 'react';

import {
    addFavorite,
    getFavorites,
    removeFavorite
} from '../services/portalApi';

import { useAuth } from './AuthContext';

const FavoritesContext = createContext(null);

const STATIC_FAVORITES_KEY = 'portalStaticFavorites';

const loadStaticFavorites = () => {
    try {
        const saved = localStorage.getItem(STATIC_FAVORITES_KEY);
        const parsed = saved ? JSON.parse(saved) : [];

        return Array.isArray(parsed)
            ? parsed.map(String)
            : [];
    } catch {
        return [];
    }
};

const saveStaticFavorites = (ids) => {
    localStorage.setItem(
        STATIC_FAVORITES_KEY,
        JSON.stringify(ids)
    );
};

const getRecipeIdentity = (recipe) => {
    if (recipe === null || recipe === undefined) {
        return null;
    }

    if (typeof recipe !== 'object') {
        return String(recipe);
    }

    const routeId = String(recipe.routeId || '');

    const isDatabaseRecipe =
        recipe.isDatabaseRecipe === true ||
        recipe.source === 'database' ||
        recipe.source === 'backend' ||
        routeId.startsWith('db-') ||
        routeId.startsWith('database-');

    if (isDatabaseRecipe) {
        const id =
            recipe.id ??
            routeId.replace(/^(db-|database-)/, '');

        return id !== undefined && id !== null
            ? `db-${id}`
            : null;
    }

    return recipe.id !== undefined && recipe.id !== null
        ? String(recipe.id)
        : null;
};

const getDatabaseId = (identity) => {
    if (!identity) return null;

    const value = String(identity).replace(
        /^(db-|database-)/,
        ''
    );

    const id = Number(value);

    return Number.isInteger(id) && id > 0
        ? id
        : null;
};

const normalizeDatabaseFavorites = (data) => {
    if (!Array.isArray(data)) {
        return [];
    }

    return data
        .filter((recipe) =>
            recipe &&
            recipe.id !== undefined &&
            recipe.id !== null
        )
        .map((recipe) => ({
            ...recipe,
            id: Number(recipe.id),
            routeId: `db-${recipe.id}`,
            isDatabaseRecipe: true,
            source: 'database'
        }));
};

export function FavoritesProvider({ children }) {
    const { user, token } = useAuth();

    const [databaseFavorites, setDatabaseFavorites] = useState([]);
    const [staticFavoriteIds, setStaticFavoriteIds] = useState(
        loadStaticFavorites
    );
    const [favoritesLoading, setFavoritesLoading] = useState(false);

    const isAuthenticated = Boolean(token && user);

    const refreshStaticFavorites = useCallback(() => {
        setStaticFavoriteIds(loadStaticFavorites());
    }, []);

    const refreshFavorites = useCallback(async () => {
        if (!isAuthenticated) {
            setDatabaseFavorites([]);
            return;
        }

        setFavoritesLoading(true);

        try {
            const response = await getFavorites();

            setDatabaseFavorites(
                normalizeDatabaseFavorites(response)
            );
        } catch (error) {
            console.error('Failed to load favorites:', error);
            setDatabaseFavorites([]);
        } finally {
            setFavoritesLoading(false);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        refreshFavorites();
    }, [refreshFavorites]);

    useEffect(() => {
        const handleFavoritesUpdate = () => {
            refreshStaticFavorites();
            refreshFavorites();
        };

        const handleStorage = (event) => {
            if (
                event.key === STATIC_FAVORITES_KEY ||
                event.key === null
            ) {
                refreshStaticFavorites();
            }

            if (event.key === 'portalToken') {
                refreshFavorites();
            }
        };

        window.addEventListener(
            'favorites-updated',
            handleFavoritesUpdate
        );

        window.addEventListener('storage', handleStorage);

        return () => {
            window.removeEventListener(
                'favorites-updated',
                handleFavoritesUpdate
            );

            window.removeEventListener(
                'storage',
                handleStorage
            );
        };
    }, [refreshFavorites, refreshStaticFavorites]);

    const favoriteIds = useMemo(() => {
        return [
            ...staticFavoriteIds,
            ...databaseFavorites.map(
                (recipe) => `db-${recipe.id}`
            )
        ];
    }, [staticFavoriteIds, databaseFavorites]);

    const isFavorite = useCallback((recipe) => {
        const identity = getRecipeIdentity(recipe);

        if (!identity) return false;

        if (
            identity.startsWith('db-') ||
            identity.startsWith('database-')
        ) {
            const databaseId = getDatabaseId(identity);

            return databaseFavorites.some(
                (item) => Number(item.id) === databaseId
            );
        }

        return staticFavoriteIds.includes(identity);
    }, [databaseFavorites, staticFavoriteIds]);

    const toggleFavorite = useCallback(async (recipe) => {
        const identity = getRecipeIdentity(recipe);

        if (!identity) {
            throw new Error('Invalid recipe.');
        }

        const isDatabaseRecipe =
            identity.startsWith('db-') ||
            identity.startsWith('database-');

        if (isDatabaseRecipe) {
            if (!isAuthenticated) {
                throw new Error(
                    'Please log in to save database recipes.'
                );
            }

            const databaseId = getDatabaseId(identity);

            if (!databaseId) {
                throw new Error('Invalid database recipe ID.');
            }

            const alreadyFavorite = databaseFavorites.some(
                (item) => Number(item.id) === databaseId
            );

            if (alreadyFavorite) {
                await removeFavorite(databaseId);

                setDatabaseFavorites((previous) =>
                    previous.filter(
                        (item) => Number(item.id) !== databaseId
                    )
                );
            } else {
                await addFavorite(databaseId);
                await refreshFavorites();
            }
        } else {
            const alreadyFavorite =
                staticFavoriteIds.includes(identity);

            const updatedIds = alreadyFavorite
                ? staticFavoriteIds.filter(
                    (id) => id !== identity
                )
                : [...staticFavoriteIds, identity];

            setStaticFavoriteIds(updatedIds);
            saveStaticFavorites(updatedIds);
        }

        window.dispatchEvent(
            new Event('favorites-updated')
        );
    }, [
        isAuthenticated,
        databaseFavorites,
        staticFavoriteIds,
        refreshFavorites
    ]);

    const favorites = useMemo(() => {
        return [
            ...databaseFavorites,
            ...staticFavoriteIds
        ];
    }, [databaseFavorites, staticFavoriteIds]);

    const value = {
        favorites,
        favoriteIds,
        favoritesLoading,
        isFavorite,
        toggleFavorite,
        refreshFavorites
    };

    return (
        <FavoritesContext.Provider value={value}>
            {children}
        </FavoritesContext.Provider>
    );
}

export function useFavorites() {
    const context = useContext(FavoritesContext);

    if (!context) {
        throw new Error(
            'useFavorites must be used inside FavoritesProvider'
        );
    }

    return context;
}
