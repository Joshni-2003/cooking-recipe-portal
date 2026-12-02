
import { Link } from 'react-router-dom';
import './Footer.css';

function Footer() {
    return (
        <footer className="premium-footer">
            <div className="footer-main">

                {/* BRAND SECTION */}
                <div className="footer-brand">
                    <Link to="/" className="footer-logo">
                        <span className="footer-logo-icon">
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
                                    d="M14 40H34"
                                    stroke="currentColor"
                                    strokeWidth="2.8"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </span>

                        <span className="footer-logo-text">
                            <strong>Recipe Portal</strong>
                            <small>COOK • SHARE • ENJOY</small>
                        </span>
                    </Link>

                    <p>
                        Discover delicious recipes, explore new flavours
                        and bring happiness to your kitchen.
                    </p>

                    <div className="footer-socials">
                        <span>Made with care and passion</span>
                        <span>Created for food lovers</span>
                    </div>
                </div>

                {/* EXPLORE LINKS */}
                <div className="footer-links">
                    <h3>Explore</h3>

                    <Link to="/">Home</Link>
                    <Link to="/recipes">Explore Recipes</Link>
                    <Link to="/favorites">Favorites</Link>
                    <Link to="/create-recipe">Share a Recipe</Link>
                </div>

                {/* USER LINKS */}
                <div className="footer-links">
                    <h3>Your Kitchen</h3>

                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/profile">My Profile</Link>
                    <Link to="/my-recipes">My Recipes</Link>
                    <Link to="/my-reviews">My Reviews</Link>
                </div>

                {/* CALL TO ACTION */}
                <div className="footer-message">
                    <span className="footer-message-icon">
                        <svg
                            viewBox="0 0 48 48"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                        >
                            <path
                                d="M8 15H40L36 37H12L8 15Z"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M8 20H40"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                            />
                            <path
                                d="M18 11C15 8 20 6 18 3"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                            />
                            <path
                                d="M29 11C26 8 31 6 29 3"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                            />
                        </svg>
                    </span>

                    <h3>Good food brings people together.</h3>

                    <p>
                        Find your next favourite recipe and make
                        every meal a special moment.
                    </p>

                    <Link to="/recipes" className="footer-explore-btn">
                        Explore Recipes

                        <svg
                            viewBox="0 0 20 20"
                            fill="none"
                            aria-hidden="true"
                        >
                            <path
                                d="M4 10H16M10 4L16 10L10 16"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </Link>
                </div>

            </div>

            {/* COPYRIGHT */}
            <div className="footer-bottom">
                <p>© 2026 Recipe Portal. All rights reserved.</p>
                <p>Cook with passion. Share with love.</p>
            </div>
        </footer>
    );
}

export default Footer;
