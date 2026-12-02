
import { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loadNotifications } from '../utils/notificationUtils';
import { getUnreadNotificationCount } from '../services/portalApi';
import './Navbar.css';

function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [unreadCount, setUnreadCount] = useState(0);
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        let isMounted = true;

        async function updateUnreadCount() {
            const email = user?.email?.trim().toLowerCase();

            if (!user || !email) {
                if (isMounted) setUnreadCount(0);
                return;
            }

            const localNotifications = loadNotifications();

            const localUnreadCount = localNotifications.filter(
                (notification) =>
                    notification.recipientEmail?.trim().toLowerCase() === email &&
                    !notification.isRead
            ).length;

            try {
                const response = await getUnreadNotificationCount();

                const backendUnreadCount = Number(
                    response?.unread_count ?? 0
                );

                if (isMounted) {
                    setUnreadCount(backendUnreadCount + localUnreadCount);
                }
            } catch (error) {
                console.error(
                    'Unable to load backend notification count:',
                    error
                );

                if (isMounted) {
                    setUnreadCount(localUnreadCount);
                }
            }
        }

        updateUnreadCount();

        window.addEventListener('notifications-updated', updateUnreadCount);
        window.addEventListener('storage', updateUnreadCount);

        return () => {
            isMounted = false;
            window.removeEventListener('notifications-updated', updateUnreadCount);
            window.removeEventListener('storage', updateUnreadCount);
        };
    }, [user?.email, user?.id]);

    function handleLogout() {
        setMenuOpen(false);
        logout();
        alert('You have logged out successfully!');
        navigate('/');
    }

    const navClass = ({ isActive }) =>
        `premium-nav-link${isActive ? ' active' : ''}`;

    function closeMenu() {
        setMenuOpen(false);
    }

    return (
        <header className="premium-navbar">
            <div className="premium-navbar-inner">

                <Link
                    to="/"
                    className="premium-brand"
                    onClick={closeMenu}
                    aria-label="Recipe Portal home"
                >
                    <span className="premium-brand-icon">
                        <svg
                            viewBox="0 0 48 48"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                        >
                            <path
                                d="M17 17C13 13 19 11 17 7"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                            />
                            <path
                                d="M25 16C21 12 27 10 25 6"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                            />
                            <path
                                d="M10 23H38L35 36H13L10 23Z"
                                fill="currentColor"
                                fillOpacity="0.16"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M10 26H6V32H12"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M38 26H42V32H36"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M9 22H39"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                            />
                            <path
                                d="M21 19H27"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                            />
                            <path
                                d="M14 40H34"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                            />
                        </svg>
                    </span>

                    <span className="premium-brand-text">
                        <strong>Recipe</strong>
                        <span>PORTAL</span>
                    </span>
                </Link>

                <button
                    type="button"
                    className={`premium-menu-toggle${menuOpen ? ' is-open' : ''}`}
                    onClick={() => setMenuOpen((previous) => !previous)}
                    aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                    aria-expanded={menuOpen}
                    aria-controls="premium-navigation"
                >
                    <span className="premium-menu-icon" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                    </span>
                </button>

                <div
                    id="premium-navigation"
                    className={`premium-navigation${menuOpen ? ' menu-open' : ''}`}
                >
                    <nav className="premium-nav-links" aria-label="Main navigation">

                        <NavLink
                            to="/"
                            end
                            className={navClass}
                            onClick={closeMenu}
                        >
                            Home
                        </NavLink>

                        <NavLink
                            to="/recipes"
                            className={navClass}
                            onClick={closeMenu}
                        >
                            Explore Recipes
                        </NavLink>

                        {!user && (
                            <>
                                <NavLink
                                    to="/login"
                                    className={navClass}
                                    onClick={closeMenu}
                                >
                                    Login
                                </NavLink>

                                <NavLink
                                    to="/register"
                                    className={navClass}
                                    onClick={closeMenu}
                                >
                                    Register
                                </NavLink>
                            </>
                        )}

                        {user?.role === 'user' && (
                            <>
                                <NavLink to="/dashboard" end className={navClass} onClick={closeMenu}>
                                    Dashboard
                                </NavLink>

                                <NavLink to="/profile" className={navClass} onClick={closeMenu}>
                                    My Profile
                                </NavLink>

                                <NavLink to="/my-recipes" className={navClass} onClick={closeMenu}>
                                    My Recipes
                                </NavLink>

                                <NavLink to="/my-drafts" className={navClass} onClick={closeMenu}>
                                    My Drafts
                                </NavLink>

                                <NavLink to="/my-reviews" className={navClass} onClick={closeMenu}>
                                    My Reviews
                                </NavLink>

                                <NavLink to="/favorites" className={navClass} onClick={closeMenu}>
                                    Favorites
                                </NavLink>

                                <NavLink to="/create-recipe" className={navClass} onClick={closeMenu}>
                                    Create Recipe
                                </NavLink>
                            </>
                        )}

                        {user?.role === 'moderator' && (
                            <>
                                <NavLink
                                    to="/moderator-dashboard"
                                    end
                                    className={navClass}
                                    onClick={closeMenu}
                                >
                                    Dashboard
                                </NavLink>

                                <NavLink
                                    to="/moderator/review-reports"
                                    className={navClass}
                                    onClick={closeMenu}
                                >
                                    Review Reports
                                </NavLink>
                            </>
                        )}

                        {user?.role === 'admin' && (
                            <>
                                <NavLink
                                    to="/admin-dashboard"
                                    end
                                    className={navClass}
                                    onClick={closeMenu}
                                >
                                    Dashboard
                                </NavLink>

                                <NavLink to="/category-management" className={navClass} onClick={closeMenu}>
                                    Categories
                                </NavLink>

                                <NavLink to="/tag-management" className={navClass} onClick={closeMenu}>
                                    Tag Management
                                </NavLink>

                                <NavLink to="/featured-recipes" className={navClass} onClick={closeMenu}>
                                    Featured
                                </NavLink>

                                <NavLink to="/reports" className={navClass} onClick={closeMenu}>
                                    Reports
                                </NavLink>

                                <NavLink
                                    to="/moderator/review-reports"
                                    className={navClass}
                                    onClick={closeMenu}
                                >
                                    Review Reports
                                </NavLink>

                                <NavLink to="/admin-settings" className={navClass} onClick={closeMenu}>
                                    Settings
                                </NavLink>
                            </>
                        )}

                        {user && (
                            <NavLink
                                to="/notifications"
                                end
                                className={({ isActive }) =>
                                    `premium-nav-link premium-notification-link${isActive ? ' active' : ''}`
                                }
                                onClick={closeMenu}
                            >
                                <span>Notifications</span>

                                {unreadCount > 0 && (
                                    <span className="premium-notification-badge">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </NavLink>
                        )}
                    </nav>

                    {user && (
                        <div className="premium-user-area">
                            <div className="premium-user-avatar" aria-hidden="true">
                                {user.email?.charAt(0).toUpperCase() || 'U'}
                            </div>

                            <div className="premium-user-info">
                                <strong title={user.email}>{user.email}</strong>
                                <span>{user.role}</span>
                            </div>

                            <button
                                type="button"
                                className="premium-logout-btn"
                                onClick={handleLogout}
                            >
                                <span>Logout</span>
                                <svg
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M8 4H4.8C4.36 4 4 4.36 4 4.8V15.2C4 15.64 4.36 16 4.8 16H8"
                                        stroke="currentColor"
                                        strokeWidth="1.6"
                                        strokeLinecap="round"
                                    />
                                    <path
                                        d="M11 6L15 10L11 14M15 10H7"
                                        stroke="currentColor"
                                        strokeWidth="1.6"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}

export default Navbar;
