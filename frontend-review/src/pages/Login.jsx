
import './Login.css';

import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { loginUser, getMyProfile } from '../services/portalApi';
import { useAuth } from '../context/AuthContext';
import loginFoodImage from '../assets/LoginFood.jpg';

function Login() {
    const navigate = useNavigate();
    const { loginWithToken } = useAuth();

    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });

    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

        setErrors((prev) => ({
            ...prev,
            [name]: ''
        }));

        setMessage('');
    }

    function validateForm() {
        const newErrors = {};
        const email = formData.email.trim();
        const password = formData.password;

        if (!email) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = 'Please enter a valid email address';
        }

        if (!password.trim()) {
            newErrors.password = 'Password is required';
        } else if (password.length < 8) {
            newErrors.password = 'Password must contain at least 8 characters';
        }

        return newErrors;
    }

    async function handleSubmit(e) {
        e.preventDefault();

        const newErrors = validateForm();
        setErrors(newErrors);
        setMessage('');

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        setIsLoading(true);

        try {
            const response = await loginUser({
                email: formData.email.trim(),
                password: formData.password
            });

            if (!response || !response.access_token) {
                throw new Error('Access token was not received from the server.');
            }

            const token = response.access_token;

            localStorage.setItem('portalToken', token);

            const profile = await getMyProfile();

            loginWithToken(profile, token);

            setMessage('Login successful!');

            if (profile.role === 'admin') {
                navigate('/admin-dashboard', { replace: true });
            } else if (profile.role === 'moderator') {
                navigate('/moderator-dashboard', { replace: true });
            } else {
                navigate('/', { replace: true });
            }
        } catch (error) {
            localStorage.removeItem('portalToken');
            localStorage.removeItem('portalUser');

            setMessage(
                error.message || 'Login failed. Please check your credentials.'
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <main className="login-page">
            <div className="login-background-shape login-shape-one"></div>
            <div className="login-background-shape login-shape-two"></div>

            <div className="login-layout">

                {/* LEFT FOOD SHOWCASE */}
                <section className="login-showcase">

                    <img
                        className="login-showcase-image"
                        src={loginFoodImage}
                        alt="Freshly prepared delicious food"
                    />

                    <div className="login-showcase-overlay"></div>

                    <div className="login-showcase-content">

                        <Link to="/" className="login-brand">
                            <span className="login-brand-mark">R</span>

                            <span className="login-brand-text">
                                <strong>Recipe</strong>
                                <span>PORTAL</span>
                            </span>
                        </Link>

                        <div className="login-showcase-copy">

                            <span className="login-eyebrow">
                                A COMMUNITY BUILT AROUND FOOD
                            </span>

                            <h1>
                                Every recipe
                                <br />
                                has a <span>story.</span>
                            </h1>

                            <p>
                                Discover new flavours, share your favourite
                                dishes and find inspiration from a community
                                that loves cooking as much as you do.
                            </p>

                            <div className="login-showcase-features">

                                <div className="login-showcase-feature">
                                    <span className="feature-number">01</span>
                                    <span>Discover recipes</span>
                                </div>

                                <div className="login-showcase-feature">
                                    <span className="feature-number">02</span>
                                    <span>Save your favourites</span>
                                </div>

                                <div className="login-showcase-feature">
                                    <span className="feature-number">03</span>
                                    <span>Share your creations</span>
                                </div>

                            </div>

                        </div>

                        <div className="login-showcase-caption">
                            <span>THE JOY OF HOME COOKING</span>
                            <h2>Cook it. Share it. Inspire someone.</h2>
                        </div>

                        <div className="login-showcase-footer">
                            <span>Good food brings people together.</span>
                            <span>EST. 2026</span>
                        </div>

                    </div>
                </section>

                {/* RIGHT LOGIN SECTION */}
                <section className="login-form-section">

                    <div className="login-form-top">
                        <Link to="/" className="login-mobile-brand">
                            <span className="login-brand-mark">R</span>
                            <strong>RecipePORTAL</strong>
                        </Link>

                        <p>
                            New to RecipePORTAL?
                            <Link to="/register"> Create an account</Link>
                        </p>
                    </div>

                    <div className="login-form-content">

                        <div className="login-form-heading">
                            <span className="login-form-kicker">
                                YOUR KITCHEN IS WAITING
                            </span>

                            <h2>Welcome back.</h2>

                            <p>
                                Sign in to continue your cooking journey
                                and explore something delicious.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} noValidate>

                            {/* EMAIL FIELD */}
                            <div className="login-field">

                                <label htmlFor="login-email">
                                    Email address
                                </label>

                                <div
                                    className={`login-input-box ${
                                        errors.email ? 'has-error' : ''
                                    }`}
                                >
                                    <span className="login-input-symbol">
                                        @
                                    </span>

                                    <input
                                        id="login-email"
                                        type="email"
                                        name="email"
                                        placeholder="Enter your email address"
                                        value={formData.email}
                                        onChange={handleChange}
                                        autoComplete="email"
                                        aria-invalid={Boolean(errors.email)}
                                        aria-describedby={
                                            errors.email
                                                ? 'login-email-error'
                                                : undefined
                                        }
                                    />
                                </div>

                                {errors.email && (
                                    <span
                                        id="login-email-error"
                                        className="login-error"
                                        role="alert"
                                    >
                                        {errors.email}
                                    </span>
                                )}

                            </div>

                            {/* PASSWORD FIELD */}
                            <div className="login-field">

                                <label htmlFor="login-password">
                                    Password
                                </label>

                                <div
                                    className={`login-input-box ${
                                        errors.password ? 'has-error' : ''
                                    }`}
                                >
                                    <span className="login-input-symbol password-symbol">
                                        *
                                    </span>

                                    <input
                                        id="login-password"
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        placeholder="Enter your password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="current-password"
                                        aria-invalid={Boolean(errors.password)}
                                        aria-describedby={
                                            errors.password
                                                ? 'login-password-error'
                                                : undefined
                                        }
                                    />

                                    <button
                                        type="button"
                                        className="login-password-toggle"
                                        onClick={() =>
                                            setShowPassword((prev) => !prev)
                                        }
                                        aria-label={
                                            showPassword
                                                ? 'Hide password'
                                                : 'Show password'
                                        }
                                    >
                                        {showPassword ? 'Hide' : 'Show'}
                                    </button>
                                </div>

                                {errors.password && (
                                    <span
                                        id="login-password-error"
                                        className="login-error"
                                        role="alert"
                                    >
                                        {errors.password}
                                    </span>
                                )}

                            </div>

                            {/* SHOW PASSWORD */}
                            <div className="login-options">
                                <label className="login-show-password">
                                    <input
                                        type="checkbox"
                                        checked={showPassword}
                                        onChange={(e) =>
                                            setShowPassword(e.target.checked)
                                        }
                                    />
                                    <span>Show password</span>
                                </label>
                            </div>

                            {/* SUBMIT BUTTON */}
                            <button
                                type="submit"
                                className="login-submit"
                                disabled={isLoading}
                            >
                                <span>
                                    {isLoading ? 'Signing in...' : 'Sign in to your account'}
                                </span>

                                {!isLoading && (
                                    <span className="login-submit-arrow">→</span>
                                )}
                            </button>

                            {message && (
                                <p
                                    className={`login-message ${
                                        message === 'Login successful!'
                                            ? 'success'
                                            : 'failure'
                                    }`}
                                    role="status"
                                >
                                    {message}
                                </p>
                            )}

                        </form>

                        <div className="login-form-divider">
                            <span></span>
                            <p>WELCOME TO OUR KITCHEN</p>
                            <span></span>
                        </div>

                        <div className="login-register">
                            <p>Don't have an account yet?</p>
                            <Link to="/register">
                                Register now <span>→</span>
                            </Link>
                        </div>

                    </div>

                    <div className="login-form-footer">
                        <span>RecipePORTAL</span>
                        <span>Cooking is better when shared.</span>
                        <span>© 2026</span>
                    </div>

                </section>

            </div>
        </main>
    );
}

export default Login;
