
import './Profile.css';

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { recipes as staticRecipes } from '../data/recipes';
import { useFavorites } from '../context/FavoritesContext';

import {
    getMyProfile,
    updateMyProfile,
    getRecipes
} from '../services/portalApi';

import { getImageUrl } from '../api';

import loginFoodImage from '../assets/LoginFood.jpg';
import biryaniImage from '../assets/Biryani.png';
import chocolateCakeImage from '../assets/ChocolateCake.jpg';
import paneerImage from '../assets/PaneerButterMasala.jpg';
import dosaImage from '../assets/MasalaDosa.jpg';

const defaultProfile = {
    name: '',
    email: '',
    bio: '',
    location: '',
    image: ''
};

const favoriteRecipes = [
    {
        id: 1,
        name: 'Vegetable Biryani',
        rating: '4.8',
        image: biryaniImage
    },
    {
        id: 3,
        name: 'Chocolate Cake',
        rating: '4.9',
        image: chocolateCakeImage
    },
    {
        id: 8,
        name: 'Paneer Butter Masala',
        rating: '4.8',
        image: paneerImage
    },
    {
        id: 10,
        name: 'Masala Dosa',
        rating: '4.7',
        image: dosaImage
    }
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function normalizeRecipeName(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
}

function getDatabaseRecipe(recipe, databaseRecipes) {
    const recipeName = normalizeRecipeName(recipe.name);

    // First match by recipe name to avoid ID conflicts.
    const matchedByName = databaseRecipes.find(item => {
        const databaseName = normalizeRecipeName(
            item.title || item.name
        );

        return databaseName === recipeName;
    });

    if (matchedByName) {
        return matchedByName;
    }

    // If no name match is found, try matching by ID.
    return databaseRecipes.find(
        item => String(item.id) === String(recipe.id)
    );
}

function getRecipeImage(recipe, databaseRecipes) {
    const databaseRecipe = getDatabaseRecipe(
        recipe,
        databaseRecipes
    );

    const databaseImage =
        databaseRecipe?.image_url ||
        databaseRecipe?.imageUrl ||
        databaseRecipe?.image ||
        '';

    if (databaseImage) {
        return getImageUrl(databaseImage);
    }

    // Use the local asset only when the database image is missing.
    return recipe.image;
}

// ==========================================
// CUSTOM SVG ICONS
// ==========================================

function ProfileIcon({ name, size = 22 }) {
    const commonProps = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true
    };

    const paths = {
        user: (
            <>
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
            </>
        ),
        mail: (
            <>
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
            </>
        ),
        location: (
            <>
                <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
            </>
        ),
        edit: (
            <>
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
            </>
        ),
        cooking: (
            <>
                <path d="M4 11h16l-1 9H5l-1-9Z" />
                <path d="M3 11h18" />
                <path d="M8 7c-2-2 2-3 0-5" />
                <path d="M12 7c-2-2 2-3 0-5" />
                <path d="M16 7c-2-2 2-3 0-5" />
            </>
        ),
        heart: (
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
        ),
        chef: (
            <>
                <path d="M6 11a4 4 0 1 1 2-7 5 5 0 0 1 8 0 4 4 0 1 1 2 7v9H6Z" />
                <path d="M6 15h12" />
                <path d="M9 20v2h6v-2" />
            </>
        ),
        star: (
            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
        ),
        arrow: (
            <>
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
            </>
        ),
        close: (
            <>
                <path d="m18 6-12 12" />
                <path d="m6 6 12 12" />
            </>
        )
    };

    return <svg {...commonProps}>{paths[name] || paths.user}</svg>;
}

// ==========================================
// PROFILE COMPONENT
// ==========================================

function Profile() {
    const [profile, setProfile] = useState(defaultProfile);
    const [formData, setFormData] = useState(defaultProfile);

    const [isEditing, setIsEditing] = useState(false);
    const [message, setMessage] = useState('');
    const [errors, setErrors] = useState({});

    const [imageError, setImageError] = useState(false);

    const { favoriteIds = [] } = useFavorites();
    const favoriteCount = favoriteIds.length;

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [availableRecipeCount, setAvailableRecipeCount] = useState(0);

    // DATABASE RECIPES FOR FAVORITE CARD IMAGES
    const [databaseRecipes, setDatabaseRecipes] = useState([]);

    // ==========================================
    // LOAD PROFILE
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        async function loadProfile() {
            setIsLoading(true);

            try {
                const data = await getMyProfile();

                const userProfile = {
                    name: data.display_name || '',
                    email: data.email || '',
                    bio: data.bio || '',
                    location: data.location || '',
                    image: data.avatar_url || ''
                };

                if (isMounted) {
                    setProfile(userProfile);
                    setFormData(userProfile);
                }
            } catch (error) {
                console.error('Unable to load profile:', error);

                if (isMounted) {
                    setMessage(
                        error.message || 'Unable to load your profile.'
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            isMounted = false;
        };
    }, []);

    // ==========================================
    // LOAD DATABASE RECIPES
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        async function loadDatabaseRecipes() {
            try {
                const response = await getRecipes({
                    page: 1,
                    page_size: 100,
                    sort_by: 'created_at',
                    order: 'desc'
                });

                const recipes = Array.isArray(response)
                    ? response
                    : Array.isArray(response?.items)
                        ? response.items
                        : Array.isArray(response?.data)
                            ? response.data
                            : Array.isArray(response?.data?.items)
                                ? response.data.items
                                : [];

                if (isMounted) {
                    setDatabaseRecipes(recipes);
                }
            } catch (error) {
                console.error(
                    'Unable to load profile recipes:',
                    error
                );
            }
        }

        loadDatabaseRecipes();

        return () => {
            isMounted = false;
        };
    }, []);

    // ==========================================
    // LOAD AVAILABLE RECIPE COUNT
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        async function loadRecipeCount() {
            try {
                const response = await getRecipes({
                    page: 1,
                    page_size: 100,
                    sort_by: 'created_at',
                    order: 'desc'
                });

                const recipes = Array.isArray(response)
                    ? response
                    : Array.isArray(response?.items)
                        ? response.items
                        : Array.isArray(response?.data)
                            ? response.data
                            : Array.isArray(response?.data?.items)
                                ? response.data.items
                                : [];

                const publishedRecipes = recipes.filter(
                    recipe =>
                        String(recipe.status || '').toLowerCase() ===
                        'published'
                );

                const uniqueRecipes = new Map();

                [...staticRecipes, ...publishedRecipes].forEach(recipe => {
                    const name = normalizeRecipeName(
                        recipe.name || recipe.title
                    );

                    if (name) {
                        uniqueRecipes.set(name, recipe);
                    }
                });

                if (isMounted) {
                    setAvailableRecipeCount(uniqueRecipes.size);
                }
            } catch (error) {
                console.error(
                    'Unable to load available recipe count:',
                    error
                );
            }
        }

        loadRecipeCount();

        return () => {
            isMounted = false;
        };
    }, []);

    // ==========================================
    // HANDLE FORM CHANGES
    // ==========================================

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        setErrors(prev => ({
            ...prev,
            [name]: ''
        }));

        setMessage('');

        if (name === 'image') {
            setImageError(false);
        }
    }

    // ==========================================
    // SAVE PROFILE
    // ==========================================

    async function handleSubmit(e) {
        e.preventDefault();

        const updatedProfile = {
            name: formData.name.trim(),
            email: formData.email.trim(),
            location: formData.location.trim(),
            bio: formData.bio.trim(),
            image: formData.image.trim()
        };

        const newErrors = {};

        if (!updatedProfile.name) {
            newErrors.name = 'Please enter your name.';
        } else if (updatedProfile.name.length < 2) {
            newErrors.name = 'Name must contain at least 2 characters.';
        }

        if (!updatedProfile.email) {
            newErrors.email = 'Please enter your email.';
        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updatedProfile.email)
        ) {
            newErrors.email = 'Please enter a valid email address.';
        }

        if (updatedProfile.image) {
            try {
                const imageUrl = new URL(updatedProfile.image);

                if (
                    imageUrl.protocol !== 'http:' &&
                    imageUrl.protocol !== 'https:'
                ) {
                    newErrors.image = 'Please enter a valid image URL.';
                }
            } catch {
                newErrors.image = 'Please enter a valid image URL.';
            }
        }

        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        setIsSaving(true);
        setMessage('');

        try {
            const updatedData = await updateMyProfile({
                display_name: updatedProfile.name,
                email: updatedProfile.email,
                bio: updatedProfile.bio || null,
                location: updatedProfile.location || null,
                avatar_url: updatedProfile.image || null
            });

            const savedProfile = {
                name: updatedData.display_name || '',
                email: updatedData.email || '',
                bio: updatedData.bio || '',
                location: updatedData.location || '',
                image: updatedData.avatar_url || ''
            };

            setProfile(savedProfile);
            setFormData(savedProfile);

            setIsEditing(false);
            setImageError(false);

            setMessage('Your profile has been updated successfully!');
        } catch (error) {
            console.error('Unable to update profile:', error);

            setMessage(
                error.message || 'Unable to save your profile. Please try again.'
            );
        } finally {
            setIsSaving(false);
        }
    }

    // ==========================================
    // CANCEL EDITING
    // ==========================================

    function handleCancel() {
        setFormData(profile);
        setIsEditing(false);
        setErrors({});
        setMessage('');
        setImageError(false);
    }

    // ==========================================
    // PROFILE VALUES
    // ==========================================

    const profileInitial = profile.name?.charAt(0).toUpperCase() || 'U';
    const showProfileImage = profile.image && !imageError;

    // ==========================================
    // LOADING SCREEN
    // ==========================================

    if (isLoading) {
        return (
            <div className="profile-page">
                <div className="profile-loading">
                    <div className="profile-loader"></div>
                    <p>Loading your profile...</p>
                </div>
            </div>
        );
    }

    // ==========================================
    // MAIN PROFILE PAGE
    // ==========================================

    return (
        <div className="profile-page">

            {/* HERO BANNER */}
            <section className="profile-hero">
                <img
                    src={loginFoodImage}
                    alt="Delicious food"
                    className="profile-hero-image"
                />

                <div className="profile-hero-overlay"></div>

                <div className="profile-hero-content">
                    <span>Good Food</span>
                    <span>Good Mood</span>
                    <div className="profile-hero-underline"></div>
                </div>
            </section>

            {/* PROFILE MAIN CARD */}
            <section className="profile-main-card">
                <div className="profile-avatar-wrapper">
                    {showProfileImage ? (
                        <img
                            src={profile.image}
                            alt="Profile"
                            className="profile-avatar"
                            onError={() => setImageError(true)}
                        />
                    ) : (
                        <div className="profile-avatar profile-avatar-placeholder">
                            {profileInitial}
                        </div>
                    )}
                </div>

                <div className="profile-main-info">
                    <h1>{profile.name || 'User'}</h1>

                    <div className="profile-contact-info">
                        <span>
                            <ProfileIcon name="mail" size={16} />
                            {profile.email}
                        </span>

                        <span>
                            <ProfileIcon name="location" size={16} />
                            {profile.location || 'Location not added'}
                        </span>
                    </div>

                    <p>
                        {profile.bio || 'Welcome to my cooking profile!'}
                    </p>
                </div>

                <button
                    className="profile-edit-button"
                    onClick={() => {
                        setFormData(profile);
                        setIsEditing(true);
                        setMessage('');
                    }}
                >
                    <ProfileIcon name="edit" size={17} />
                    Edit Profile
                </button>
            </section>

            {/* SUCCESS / ERROR MESSAGE */}
            {message && (
                <div
                    className={
                        message.includes('successfully')
                            ? 'profile-message profile-success'
                            : 'profile-message profile-error'
                    }
                >
                    {message}
                </div>
            )}

            {/* STATISTICS */}
            <section className="profile-stats">
                <div className="profile-stat-card">
                    <div className="profile-stat-icon">
                        <ProfileIcon name="cooking" size={32} />
                    </div>

                    <h2>{availableRecipeCount}</h2>
                    <p>Available Recipes</p>
                </div>

                <div className="profile-stat-card">
                    <div className="profile-stat-icon profile-heart-icon">
                        <ProfileIcon name="heart" size={34} />
                    </div>

                    <h2>{favoriteCount}</h2>
                    <p>My Favorites</p>
                </div>

                <div className="profile-stat-card">
                    <div className="profile-stat-icon">
                        <ProfileIcon name="location" size={32} />
                    </div>

                    <h2 className="profile-stat-location">
                        {profile.location || 'Add Location'}
                    </h2>

                    <p>My Location</p>
                </div>

                <div className="profile-stat-card">
                    <div className="profile-stat-icon">
                        <ProfileIcon name="chef" size={32} />
                    </div>

                    <h2>Food Lover</h2>
                    <p>My Cooking Journey</p>
                </div>
            </section>

            {/* MAIN CONTENT */}
            <section className="profile-content-grid">

                {/* ABOUT ME CARD */}
                <div className="profile-about-card">
                    <div className="profile-section-heading">
                        <span className="profile-heading-icon">
                            <ProfileIcon name="user" size={28} />
                        </span>

                        <h2>About Me</h2>
                    </div>

                    <p className="profile-about-bio">
                        {profile.bio || 'Tell the community something about yourself.'}
                    </p>

                    <div className="profile-about-divider"></div>

                    <div className="profile-about-detail">
                        <span className="about-detail-icon">
                            <ProfileIcon name="location" size={23} />
                        </span>

                        <div>
                            <strong>Location</strong>
                            <p>{profile.location || 'Not provided'}</p>
                        </div>
                    </div>

                    <div className="profile-about-detail">
                        <span className="about-detail-icon">
                            <ProfileIcon name="mail" size={23} />
                        </span>

                        <div>
                            <strong>Email</strong>
                            <p>{profile.email || 'Not provided'}</p>
                        </div>
                    </div>

                    <div className="profile-about-divider"></div>

                    <div className="profile-interests">
                        <h3>
                            <ProfileIcon name="chef" size={21} />
                            Cooking Interests
                        </h3>

                        <div className="interest-tags">
                            <span>Indian Cuisine</span>
                            <span>Healthy Food</span>
                            <span>Desserts</span>
                            <span>Quick Meals</span>
                        </div>
                    </div>
                </div>

                {/* FAVORITE RECIPES CARD */}
                <div className="profile-favorites-card">
                    <div className="profile-favorites-heading">
                        <div className="profile-section-heading">
                            <span className="profile-heading-star">
                                <ProfileIcon name="star" size={29} />
                            </span>

                            <h2>My Favorite Recipes</h2>
                        </div>

                        <Link
                            to="/favorites"
                            className="profile-view-all"
                        >
                            View All
                            <ProfileIcon name="arrow" size={17} />
                        </Link>
                    </div>

                    <div className="profile-recipe-gallery">
                        {favoriteRecipes.map(recipe => {
                            const databaseRecipe = getDatabaseRecipe(
                                recipe,
                                databaseRecipes
                            );

                            const recipeImage = getRecipeImage(
                                recipe,
                                databaseRecipes
                            );

                            const recipeName =
                                databaseRecipe?.title ||
                                databaseRecipe?.name ||
                                recipe.name;

                            return (
                                <Link
                                    to={
                                        databaseRecipe
                                            ? `/recipes/db-${databaseRecipe.id}`
                                            : `/recipes/${recipe.id}`
                                    }
                                    className="profile-recipe-card"
                                    key={recipe.id}
                                >
                                    <div className="profile-recipe-image-wrapper">
                                        <img
                                            src={recipeImage}
                                            alt={recipeName}
                                            loading="lazy"
                                        />
                                    </div>

                                    <div className="profile-recipe-info">
                                        <h3>{recipeName}</h3>

                                        <div className="profile-recipe-rating">
                                            <ProfileIcon name="star" size={15} />
                                            <span>{recipe.rating}</span>
                                            <ProfileIcon name="heart" size={19} />
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* BOTTOM QUOTE */}
            <div className="profile-quote">
                <span className="profile-quote-icon">
                    <ProfileIcon name="cooking" size={35} />
                </span>

                <div className="profile-quote-line"></div>

                <p>“Cooking is love made visible.”</p>

                <div className="profile-quote-line"></div>

                <span className="profile-quote-heart">
                    <ProfileIcon name="heart" size={34} />
                </span>
            </div>

            {/* EDIT PROFILE MODAL */}
            {isEditing && (
                <div
                    className="profile-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !isSaving) {
                            handleCancel();
                        }
                    }}
                >
                    <div className="profile-edit-modal">
                        <div className="profile-modal-heading">
                            <div>
                                <span className="profile-modal-icon">
                                    <ProfileIcon name="edit" size={23} />
                                </span>

                                <h2>Edit Your Profile</h2>

                                <p>Update your personal information</p>
                            </div>

                            <button
                                type="button"
                                className="profile-modal-close"
                                onClick={handleCancel}
                                disabled={isSaving}
                                aria-label="Close edit form"
                            >
                                <ProfileIcon name="close" size={21} />
                            </button>
                        </div>

                        <form
                            className="profile-form"
                            onSubmit={handleSubmit}
                        >
                            <label htmlFor="name">Full Name</label>

                            <input
                                type="text"
                                id="name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter your name"
                            />

                            {errors.name && (
                                <span className="profile-field-error">
                                    {errors.name}
                                </span>
                            )}

                            <label htmlFor="email">Email Address</label>

                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter your email"
                            />

                            {errors.email && (
                                <span className="profile-field-error">
                                    {errors.email}
                                </span>
                            )}

                            <label htmlFor="location">Location</label>

                            <input
                                type="text"
                                id="location"
                                name="location"
                                value={formData.location}
                                onChange={handleChange}
                                placeholder="Enter your location"
                            />

                            <label htmlFor="bio">About Me</label>

                            <textarea
                                id="bio"
                                name="bio"
                                value={formData.bio}
                                onChange={handleChange}
                                placeholder="Tell us about yourself"
                                rows="3"
                            />

                            <label htmlFor="image">
                                Profile Image URL
                            </label>

                            <input
                                type="url"
                                id="image"
                                name="image"
                                value={formData.image}
                                onChange={handleChange}
                                placeholder="Paste your image URL"
                            />

                            {errors.image && (
                                <span className="profile-field-error">
                                    {errors.image}
                                </span>
                            )}

                            <div className="profile-form-actions">
                                <button
                                    type="submit"
                                    className="profile-save-button"
                                    disabled={isSaving}
                                >
                                    {isSaving ? 'Saving...' : 'Save Changes'}
                                </button>

                                <button
                                    type="button"
                                    className="profile-cancel-button"
                                    onClick={handleCancel}
                                    disabled={isSaving}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Profile;
