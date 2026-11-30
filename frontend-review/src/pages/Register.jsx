
import './Register.css';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { registerUser } from '../services/portalApi';
import registerFoodImage from '../assets/RegisterFood.jpg';

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [errors, setErrors] = useState({});
    const [success, setSuccess] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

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

        setSuccess('');
    }

    function validateForm() {
        const newErrors = {};
        const name = formData.name.trim();
        const email = formData.email.trim();

        if (!name) {
            newErrors.name = 'Full name is required';
        } else if (name.length < 2) {
            newErrors.name = 'Name must contain at least 2 characters';
        }

        if (!email) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = 'Enter a valid email address';
        }

        if (!formData.password) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 8) {
            newErrors.password = 'Password must contain at least 8 characters';
        }

        if (!formData.confirmPassword) {
            newErrors.confirmPassword = 'Please confirm your password';
        } else if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }

        return newErrors;
    }

    async function handleSubmit(e) {
        e.preventDefault();

        const newErrors = validateForm();
        setErrors(newErrors);
        setSuccess('');

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        setIsLoading(true);

        try {
            const response = await registerUser({
                name: formData.name.trim(),
                email: formData.email.trim(),
                password: formData.password
            });

            setSuccess(
                response?.message ||
                'Account created successfully! Please log in.'
            );

            setFormData({
                name: '',
                email: '',
                password: '',
                confirmPassword: ''
            });

            setShowPassword(false);
            setShowConfirmPassword(false);

            setTimeout(() => {
                navigate('/login');
            }, 1500);

        } catch (error) {
            setSuccess(
                error.message || 'Registration failed. Please try again.'
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <main className="register-page">

            <div className="register-decoration register-decoration-one"></div>
            <div className="register-decoration register-decoration-two"></div>

            <div className="register-container">

                {/* LEFT IMAGE AND INTRODUCTION */}

                <section className="register-left">

                    <Link to="/" className="register-brand">
                        <span className="register-brand-mark">R</span>

                        <span className="register-brand-name">
                            Cooking
                            <strong>Recipe Portal</strong>
                        </span>
                    </Link>

                    <div className="register-left-content">

                        <span className="register-eyebrow">
                            A COMMUNITY MADE FOR FOOD LOVERS
                        </span>

                        <h1>
                            Your Kitchen.
                            <span>Your Creativity.</span>
                            Your Story.
                        </h1>

                        <p className="register-description">
                            Discover wonderful recipes, save the dishes you
                            love and share your own cooking creations with
                            a community that celebrates good food.
                        </p>

                        <div className="register-features">

                            <div className="register-feature">
                                <span className="register-feature-number">01</span>
                                <div>
                                    <strong>Discover</strong>
                                    <span>Explore recipes</span>
                                </div>
                            </div>

                            <div className="register-feature">
                                <span className="register-feature-number">02</span>
                                <div>
                                    <strong>Collect</strong>
                                    <span>Save favourites</span>
                                </div>
                            </div>

                            <div className="register-feature">
                                <span className="register-feature-number">03</span>
                                <div>
                                    <strong>Share</strong>
                                    <span>Inspire others</span>
                                </div>
                            </div>

                        </div>

                    </div>

                    <div className="register-food-image">

                        <img
                            src={registerFoodImage}
                            alt="Fresh and colorful food served beautifully"
                            className="register-food-photo"
                        />

                        <div className="register-image-caption">
                            <span>THE JOY OF COOKING</span>
                            <h3>Every great dish begins with inspiration.</h3>
                        </div>

                    </div>

                    <p className="register-left-footer">
                        Every recipe has a story. Make yours part of ours.
                    </p>

                </section>

                {/* RIGHT REGISTRATION FORM */}

                <section className="register-right">

                    <div className="register-top-text">
                        <Link to="/">Home</Link>
                        <span className="register-top-divider">/</span>
                        <span>Create Account</span>
                    </div>

                    <div className="register-card">

                        <div className="register-card-heading">

                            <span className="register-card-eyebrow">
                                YOUR FOOD JOURNEY STARTS HERE
                            </span>

                            <h2>
                                Create Your
                                <span>Account</span>
                            </h2>

                            <p>
                                Join our community and bring your
                                favourite recipes to life.
                            </p>

                        </div>

                        <form onSubmit={handleSubmit} noValidate>

                            {/* FULL NAME */}

                            <div className="register-field">

                                <label htmlFor="register-name">
                                    Full Name
                                </label>

                                <div className={`register-input-wrapper ${errors.name ? 'input-error' : ''}`}>

                                    <span className="register-input-icon">A</span>

                                    <input
                                        id="register-name"
                                        type="text"
                                        name="name"
                                        placeholder="Enter your full name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        autoComplete="name"
                                        aria-invalid={Boolean(errors.name)}
                                        aria-describedby={errors.name ? 'register-name-error' : undefined}
                                    />

                                </div>

                                {errors.name && (
                                    <span
                                        className="register-error"
                                        id="register-name-error"
                                        role="alert"
                                    >
                                        {errors.name}
                                    </span>
                                )}

                            </div>

                            {/* EMAIL */}

                            <div className="register-field">

                                <label htmlFor="register-email">
                                    Email Address
                                </label>

                                <div className={`register-input-wrapper ${errors.email ? 'input-error' : ''}`}>

                                    <span className="register-input-icon">@</span>

                                    <input
                                        id="register-email"
                                        type="email"
                                        name="email"
                                        placeholder="Enter your email address"
                                        value={formData.email}
                                        onChange={handleChange}
                                        autoComplete="email"
                                        aria-invalid={Boolean(errors.email)}
                                        aria-describedby={errors.email ? 'register-email-error' : undefined}
                                    />

                                </div>

                                {errors.email && (
                                    <span
                                        className="register-error"
                                        id="register-email-error"
                                        role="alert"
                                    >
                                        {errors.email}
                                    </span>
                                )}

                            </div>

                            {/* PASSWORD */}

                            <div className="register-field">

                                <label htmlFor="register-password">
                                    Password
                                </label>

                                <div className={`register-input-wrapper ${errors.password ? 'input-error' : ''}`}>

                                    <span className="register-input-icon">P</span>

                                    <input
                                        id="register-password"
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        placeholder="Create a password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        aria-invalid={Boolean(errors.password)}
                                        aria-describedby={errors.password ? 'register-password-error' : undefined}
                                    />

                                    <button
                                        type="button"
                                        className="register-password-toggle"
                                        onClick={() => setShowPassword(prev => !prev)}
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? 'Hide' : 'Show'}
                                    </button>

                                </div>

                                {errors.password && (
                                    <span
                                        className="register-error"
                                        id="register-password-error"
                                        role="alert"
                                    >
                                        {errors.password}
                                    </span>
                                )}

                            </div>

                            {/* CONFIRM PASSWORD */}

                            <div className="register-field">

                                <label htmlFor="confirm-password">
                                    Confirm Password
                                </label>

                                <div className={`register-input-wrapper ${errors.confirmPassword ? 'input-error' : ''}`}>

                                    <span className="register-input-icon">P</span>

                                    <input
                                        id="confirm-password"
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        name="confirmPassword"
                                        placeholder="Enter your password again"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        aria-invalid={Boolean(errors.confirmPassword)}
                                        aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
                                    />

                                    <button
                                        type="button"
                                        className="register-password-toggle"
                                        onClick={() => setShowConfirmPassword(prev => !prev)}
                                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                    >
                                        {showConfirmPassword ? 'Hide' : 'Show'}
                                    </button>

                                </div>

                                {errors.confirmPassword && (
                                    <span
                                        className="register-error"
                                        id="register-confirm-error"
                                        role="alert"
                                    >
                                        {errors.confirmPassword}
                                    </span>
                                )}

                            </div>

                            {/* PASSWORD VISIBILITY */}

                            <div className="register-password-options">

                                <label>
                                    <input
                                        type="checkbox"
                                        checked={showPassword}
                                        onChange={e => setShowPassword(e.target.checked)}
                                    />
                                    Show Password
                                </label>

                                <label>
                                    <input
                                        type="checkbox"
                                        checked={showConfirmPassword}
                                        onChange={e => setShowConfirmPassword(e.target.checked)}
                                    />
                                    Show Confirm Password
                                </label>

                            </div>

                            {/* SUBMIT BUTTON */}

                            <button
                                type="submit"
                                className="register-submit-btn"
                                disabled={isLoading}
                            >
                                {isLoading
                                    ? 'Creating Account...'
                                    : 'Create My Account'}
                                <span aria-hidden="true">→</span>
                            </button>

                            {success && (
                                <p
                                    className="register-success"
                                    role="status"
                                >
                                    {success}
                                </p>
                            )}

                        </form>

                        <div className="register-divider">
                            <span></span>
                            <p>WELCOME TO OUR KITCHEN</p>
                            <span></span>
                        </div>

                        <div className="register-login-link">
                            <p>Already have an account?</p>
                            <Link to="/login">Sign In</Link>
                        </div>

                        <p className="register-bottom-text">
                            © 2026 Cooking Recipe Portal
                        </p>

                    </div>

                </section>

            </div>

        </main>
    );
}

export default Register;
