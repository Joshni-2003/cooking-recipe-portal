
import './AdminDashboard.css';
import { useEffect, useState, useCallback } from 'react';

import {
    getAllUsers,
    createModerator,
    updateUserStatus,
    deleteUser,
    getAdminAnalytics,
    getAllAdminRecipes,
    approveRecipe,
    rejectRecipe,
    deleteRecipe,
    getCategories,
    uploadRecipeImage
} from '../services/portalApi';

import { apiRequest, getImageUrl } from '../api';

import recipeHero from '../assets/admin-settings-hero.jpg';
import dashboardImage from '../assets/DashboardInspiration.jpg';

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

function readStorage(key, fallback) {
    try {
        return JSON.parse(
            localStorage.getItem(key) || JSON.stringify(fallback)
        ) ?? fallback;
    } catch {
        return fallback;
    }
}

function AdminDashboard() {
    const [users, setUsers] = useState([]);
    const [recipes, setRecipes] = useState([]);

    const [stats, setStats] = useState({
        total_users: 0,
        total_recipes: 0,
        pending_recipes: 0,
        approved_recipes: 0,
        rejected_recipes: 0
    });

    const [activeTab, setActiveTab] = useState('users');

    const [searchUser, setSearchUser] = useState('');
    const [roleFilter, setRoleFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');

    const [recipeSearch, setRecipeSearch] = useState('');
    const [recipeFilter, setRecipeFilter] = useState('All');

    const [currentPage, setCurrentPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState('');

    const [moderatorName, setModeratorName] = useState('');
    const [moderatorEmail, setModeratorEmail] = useState('');
    const [moderatorPassword, setModeratorPassword] = useState('');
    const [moderatorMessage, setModeratorMessage] = useState('');
    const [moderatorMessageType, setModeratorMessageType] = useState('');

    const usersPerPage = 5;
    const currentUser = readStorage('portalUser', null);

    // ==========================================
    // LOAD DASHBOARD DATA
    // ==========================================

    const loadDashboardData = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const [
                usersResponse,
                analyticsResponse,
                allRecipesResponse,
                categoriesResponse
            ] = await Promise.all([
                getAllUsers(),
                getAdminAnalytics(),
                getAllAdminRecipes(),
                getCategories()
            ]);

            const loadedUsers = Array.isArray(usersResponse)
                ? usersResponse
                : [];

            const allRecipes = Array.isArray(allRecipesResponse)
                ? allRecipesResponse
                : [];

            const categories = Array.isArray(categoriesResponse)
                ? categoriesResponse
                : [];

            const categoryMap = new Map(
                categories.map(category => [
                    category.id,
                    category.name
                ])
            );

            const userMap = new Map(
                loadedUsers.map(user => [
                    user.id,
                    user.display_name
                ])
            );

            const formattedRecipes = allRecipes
                .filter(recipe => recipe.status !== 'archived')
                .map(recipe => ({
                    id: recipe.id,
                    name: recipe.title,
                    image_url: recipe.image_url || '',
                    category:
                        categoryMap.get(recipe.category_id) ||
                        `Category ${recipe.category_id}`,
                    submittedBy:
                        userMap.get(recipe.author_id) ||
                        `User ${recipe.author_id}`,
                    status:
                        recipe.status === 'published'
                            ? 'Approved'
                            : recipe.status === 'pending'
                                ? 'Pending'
                                : recipe.status === 'rejected'
                                    ? 'Rejected'
                                    : recipe.status === 'draft'
                                        ? 'Draft'
                                        : recipe.status
                }));

            setUsers(loadedUsers);
            setRecipes(formattedRecipes);

            // LIVE BACKEND ANALYTICS
            const reportData = analyticsResponse?.reportData || {};

            setStats({
                total_users: reportData.totalUsers ?? loadedUsers.length,
                total_recipes: reportData.totalRecipes ?? allRecipes.length,
                pending_recipes: reportData.pending ?? 0,
                approved_recipes: reportData.approved ?? 0,
                rejected_recipes: reportData.rejected ?? 0
            });

        } catch (err) {
            setError(
                err.message ||
                'Unable to load dashboard information from the backend.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDashboardData();
    }, [loadDashboardData]);

    // ==========================================
    // CHECK CURRENT ADMIN
    // ==========================================

    function isCurrentAdmin(user) {
        return (
            user.email?.toLowerCase() ===
            currentUser?.email?.toLowerCase()
        );
    }

    // ==========================================
    // CREATE MODERATOR
    // ==========================================

    async function handleCreateModerator(event) {
        event.preventDefault();

        if (
            !moderatorName.trim() ||
            !moderatorEmail.trim() ||
            !moderatorPassword
        ) {
            setModeratorMessageType('error');
            setModeratorMessage('Please fill in all moderator details.');
            return;
        }

        try {
            setActionLoading(true);
            setModeratorMessage('');
            setModeratorMessageType('');

            await createModerator({
                display_name: moderatorName.trim(),
                email: moderatorEmail.trim(),
                password: moderatorPassword
            });

            setModeratorName('');
            setModeratorEmail('');
            setModeratorPassword('');

            setModeratorMessageType('success');
            setModeratorMessage('Moderator created successfully!');

            await loadDashboardData();

        } catch (err) {
            setModeratorMessageType('error');
            setModeratorMessage(
                err.message || 'Unable to create moderator.'
            );
        } finally {
            setActionLoading(false);
        }
    }

    // ==========================================
    // CHANGE RECIPE IMAGE
    // ==========================================

    async function handleChangeRecipeImage(event, recipe) {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {
            window.alert(
                'Only JPG, PNG and WEBP images are allowed.'
            );
            event.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            window.alert('Image size must be less than 5 MB.');
            event.target.value = '';
            return;
        }

        try {
            setActionLoading(true);

            const uploadResponse = await uploadRecipeImage(file);

            if (!uploadResponse?.image_url) {
                throw new Error(
                    'Image upload failed. No image URL received.'
                );
            }

            await apiRequest(`/recipes/admin/${recipe.id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    image_url: uploadResponse.image_url
                })
            });

            setRecipes(previousRecipes =>
                previousRecipes.map(item =>
                    item.id === recipe.id
                        ? {
                            ...item,
                            image_url: uploadResponse.image_url
                        }
                        : item
                )
            );

            window.dispatchEvent(
                new Event('recipe-image-updated')
            );

            window.alert(
                `Image updated successfully for ${recipe.name}!`
            );

        } catch (err) {
            window.alert(
                err.message || 'Unable to update recipe image.'
            );
        } finally {
            setActionLoading(false);
            event.target.value = '';
        }
    }

    // ==========================================
    // FILTER USERS
    // ==========================================

    const filteredUsers = users.filter(user => {
        const search = searchUser.toLowerCase();

        const matchesSearch =
            (user.display_name || '').toLowerCase().includes(search) ||
            (user.email || '').toLowerCase().includes(search);

        const matchesRole =
            roleFilter === 'All' ||
            (user.role || 'user').toLowerCase() === roleFilter.toLowerCase();

        const matchesStatus =
            statusFilter === 'All' ||
            (user.status?.toLowerCase() === 'active'
                ? 'Active'
                : 'Inactive') === statusFilter;

        return matchesSearch && matchesRole && matchesStatus;
    });

    const totalPages = Math.max(
        1,
        Math.ceil(filteredUsers.length / usersPerPage)
    );

    const displayedUsers = filteredUsers.slice(
        (currentPage - 1) * usersPerPage,
        currentPage * usersPerPage
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchUser, roleFilter, statusFilter]);

    // ==========================================
    // FILTER RECIPES
    // ==========================================

    const filteredRecipes = recipes.filter(recipe => {
        const search = recipeSearch.toLowerCase();

        const matchesSearch =
            (recipe.name || '').toLowerCase().includes(search) ||
            (recipe.submittedBy || '').toLowerCase().includes(search);

        const matchesStatus =
            recipeFilter === 'All' || recipe.status === recipeFilter;

        return matchesSearch && matchesStatus;
    });

    // ==========================================
    // EXPORT HELPERS
    // ==========================================

    function getExportDate() {
        return new Date().toISOString().slice(0, 10);
    }

    function getExportTimestamp() {
        return new Date().toLocaleString();
    }

    // ==========================================
    // EXPORT USERS TO EXCEL
    // ==========================================

    function exportUsersExcel() {
        if (!filteredUsers.length) {
            window.alert('No users available to export.');
            return;
        }

        const userRows = filteredUsers.map(user => ({
            ID: user.id,
            Name: user.display_name || 'Unnamed',
            Email: user.email || '',
            Role: user.role || 'user',
            Status: formatUserStatus(user.status)
        }));

        const summaryRows = [
            { Detail: 'Report', Value: 'Registered Users' },
            { Detail: 'Generated At', Value: getExportTimestamp() },
            { Detail: 'Search', Value: searchUser || 'All' },
            { Detail: 'Role Filter', Value: roleFilter },
            { Detail: 'Status Filter', Value: statusFilter },
            { Detail: 'Exported Users', Value: filteredUsers.length }
        ];

        const workbook = XLSX.utils.book_new();

        const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
        const usersSheet = XLSX.utils.json_to_sheet(userRows);

        XLSX.utils.book_append_sheet(
            workbook,
            summarySheet,
            'Overview'
        );

        XLSX.utils.book_append_sheet(
            workbook,
            usersSheet,
            'Registered Users'
        );

        XLSX.writeFile(
            workbook,
            `Admin_Users_Report_${getExportDate()}.xlsx`
        );
    }

    // ==========================================
    // EXPORT USERS TO PDF
    // ==========================================

    function exportUsersPDF() {
        if (!filteredUsers.length) {
            window.alert('No users available to export.');
            return;
        }

        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.text('Registered Users Report', 14, 18);

        doc.setFontSize(9);
        doc.text(`Generated: ${getExportTimestamp()}`, 14, 26);
        doc.text(`Search: ${searchUser || 'All'}`, 14, 32);
        doc.text(`Role: ${roleFilter}`, 14, 38);
        doc.text(`Status: ${statusFilter}`, 14, 44);
        doc.text(`Total users: ${filteredUsers.length}`, 14, 50);

        autoTable(doc, {
            startY: 57,
            head: [[
                'ID',
                'Name',
                'Email',
                'Role',
                'Status'
            ]],
            body: filteredUsers.map(user => [
                user.id,
                user.display_name || 'Unnamed',
                user.email || '',
                user.role || 'user',
                formatUserStatus(user.status)
            ]),
            styles: {
                fontSize: 8,
                cellPadding: 3,
                overflow: 'linebreak'
            },
            headStyles: {
                fillColor: [190, 91, 43]
            },
            margin: {
                left: 14,
                right: 14
            }
        });

        doc.save(
            `Admin_Users_Report_${getExportDate()}.pdf`
        );
    }

    // ==========================================
    // EXPORT RECIPES TO EXCEL
    // ==========================================

    function exportRecipesExcel() {
        if (!filteredRecipes.length) {
            window.alert('No recipes available to export.');
            return;
        }

        const recipeRows = filteredRecipes.map(recipe => ({
            ID: recipe.id,
            'Recipe Name': recipe.name || '',
            Category: recipe.category || '',
            'Submitted By': recipe.submittedBy || '',
            Status: recipe.status || '',
            'Image URL': recipe.image_url || ''
        }));

        const statusCounts = filteredRecipes.reduce(
            (counts, recipe) => {
                const status = recipe.status || 'Unknown';
                counts[status] = (counts[status] || 0) + 1;
                return counts;
            },
            {}
        );

        const summaryRows = [
            { Detail: 'Report', Value: 'Recipe Management' },
            { Detail: 'Generated At', Value: getExportTimestamp() },
            { Detail: 'Search', Value: recipeSearch || 'All' },
            { Detail: 'Status Filter', Value: recipeFilter },
            { Detail: 'Exported Recipes', Value: filteredRecipes.length },
            ...Object.entries(statusCounts).map(([status, count]) => ({
                Detail: `${status} Recipes`,
                Value: count
            }))
        ];

        const workbook = XLSX.utils.book_new();

        const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
        const recipesSheet = XLSX.utils.json_to_sheet(recipeRows);

        XLSX.utils.book_append_sheet(
            workbook,
            summarySheet,
            'Overview'
        );

        XLSX.utils.book_append_sheet(
            workbook,
            recipesSheet,
            'Recipes'
        );

        XLSX.writeFile(
            workbook,
            `Admin_Recipes_Report_${getExportDate()}.xlsx`
        );
    }

    // ==========================================
    // EXPORT RECIPES TO PDF
    // ==========================================

    function exportRecipesPDF() {
        if (!filteredRecipes.length) {
            window.alert('No recipes available to export.');
            return;
        }

        const doc = new jsPDF({
            orientation: 'landscape',
            unit: 'mm',
            format: 'a4'
        });

        const statusCounts = filteredRecipes.reduce(
            (counts, recipe) => {
                const status = recipe.status || 'Unknown';
                counts[status] = (counts[status] || 0) + 1;
                return counts;
            },
            {}
        );

        doc.setFontSize(18);
        doc.text('Recipe Management Report', 14, 18);

        doc.setFontSize(9);
        doc.text(`Generated: ${getExportTimestamp()}`, 14, 26);
        doc.text(`Search: ${recipeSearch || 'All'}`, 14, 32);
        doc.text(`Status Filter: ${recipeFilter}`, 14, 38);
        doc.text(`Total recipes: ${filteredRecipes.length}`, 14, 44);

        const statusSummary = Object.entries(statusCounts)
            .map(([status, count]) => `${status}: ${count}`)
            .join(' | ');

        doc.text(
            `Status Summary: ${statusSummary || 'No records'}`,
            14,
            50
        );

        autoTable(doc, {
            startY: 57,
            head: [[
                'ID',
                'Recipe Name',
                'Category',
                'Submitted By',
                'Status',
                'Image URL'
            ]],
            body: filteredRecipes.map(recipe => [
                recipe.id,
                recipe.name || '',
                recipe.category || '',
                recipe.submittedBy || '',
                recipe.status || '',
                recipe.image_url || ''
            ]),
            styles: {
                fontSize: 8,
                cellPadding: 3,
                overflow: 'linebreak'
            },
            headStyles: {
                fillColor: [190, 91, 43]
            },
            columnStyles: {
                5: {
                    cellWidth: 55
                }
            },
            margin: {
                left: 14,
                right: 14
            }
        });

        doc.save(
            `Admin_Recipes_Report_${getExportDate()}.pdf`
        );
    }

    // ==========================================
    // ACTIVATE / DEACTIVATE USER
    // ==========================================

    async function toggleUserStatus(id) {
        const selectedUser = users.find(user => user.id === id);
        if (!selectedUser) return;

        if (isCurrentAdmin(selectedUser)) {
            window.alert('You cannot deactivate your own Admin account.');
            return;
        }

        const newStatus =
            selectedUser.status?.toLowerCase() === 'active'
                ? 'inactive'
                : 'active';

        try {
            setActionLoading(true);
            await updateUserStatus(id, newStatus);
            await loadDashboardData();

            window.alert(
                `User ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully.`
            );
        } catch (err) {
            window.alert(err.message || 'Unable to update user.');
        } finally {
            setActionLoading(false);
        }
    }

    // ==========================================
    // DELETE USER
    // ==========================================

    async function handleDeleteUser(id) {
        const selectedUser = users.find(user => user.id === id);
        if (!selectedUser) return;

        if (isCurrentAdmin(selectedUser)) {
            window.alert('You cannot delete your own Admin account.');
            return;
        }

        if (!window.confirm('Are you sure you want to delete this user?')) {
            return;
        }

        try {
            setActionLoading(true);
            await deleteUser(id);
            await loadDashboardData();
            window.alert('User deleted successfully.');
        } catch (err) {
            window.alert(err.message || 'Unable to delete user.');
        } finally {
            setActionLoading(false);
        }
    }

    // ==========================================
    // APPROVE RECIPE
    // ==========================================

    async function handleApproveRecipe(id) {
        if (!window.confirm('Approve this recipe?')) return;

        try {
            setActionLoading(true);
            await approveRecipe(id);
            await loadDashboardData();
            window.alert('Recipe approved successfully.');
        } catch (err) {
            window.alert(err.message || 'Unable to approve recipe.');
        } finally {
            setActionLoading(false);
        }
    }

    // ==========================================
    // REJECT RECIPE
    // ==========================================

    async function handleRejectRecipe(id) {
        const reason = window.prompt(
            'Enter the reason for rejecting this recipe:'
        );

        if (reason === null) return;

        if (!reason.trim()) {
            window.alert('A rejection reason is required.');
            return;
        }

        try {
            setActionLoading(true);
            await rejectRecipe(id, reason.trim());
            await loadDashboardData();
            window.alert('Recipe rejected successfully.');
        } catch (err) {
            window.alert(err.message || 'Unable to reject recipe.');
        } finally {
            setActionLoading(false);
        }
    }

    // ==========================================
    // ARCHIVE RECIPE
    // ==========================================

    async function handleDeleteRecipe(id) {
        if (!window.confirm('Are you sure you want to archive this recipe?')) {
            return;
        }

        try {
            setActionLoading(true);
            await deleteRecipe(id);
            await loadDashboardData();
            window.alert('Recipe archived successfully.');
        } catch (err) {
            window.alert(err.message || 'Unable to archive recipe.');
        } finally {
            setActionLoading(false);
        }
    }

    // ==========================================
    // FORMAT USER STATUS
    // ==========================================

    function formatUserStatus(status) {
        return status?.toLowerCase() === 'active'
            ? 'Active'
            : 'Inactive';
    }

    // ==========================================
    // TAB NAVIGATION
    // ==========================================

    function showUsers() {
        setActiveTab('users');
        setSearchUser('');
        setRoleFilter('All');
        setStatusFilter('All');
    }

    function showRecipes(filter = 'All') {
        setActiveTab('recipes');
        setRecipeFilter(filter);
        setRecipeSearch('');
    }

    // ==========================================
    // UI
    // ==========================================

    return (
        <main className="admin-dashboard">

            {/* HERO SECTION */}
            <section className="admin-hero">
                <div className="admin-hero-image">
                    <img
                        src={recipeHero}
                        alt="Fresh food ingredients and recipes"
                    />
                </div>

                <div className="admin-hero-overlay"></div>

                <div className="hero-content">
                    <span className="hero-label">ADMIN PANEL</span>
                    <h1>Welcome to Admin Dashboard</h1>
                    <p>
                        Manage users, recipes and keep your portal
                        running smoothly.
                    </p>
                    <div className="hero-line"></div>
                </div>
            </section>

            {/* STATISTICS */}
            <section className="admin-stats">
                <article className="admin-stat-card users-card">
                    <div className="stat-icon">
                        <span>U</span>
                    </div>
                    <div className="stat-info">
                        <h2>{loading ? '...' : stats.total_users}</h2>
                        <p>Total Users</p>
                        <span>Registered users</span>
                    </div>
                    <span className="stat-arrow">→</span>
                </article>

                <article className="admin-stat-card recipes-card">
                    <div className="stat-icon">
                        <span>R</span>
                    </div>
                    <div className="stat-info">
                        <h2>{loading ? '...' : stats.total_recipes}</h2>
                        <p>Total Recipes</p>
                        <span>All submitted recipes</span>
                    </div>
                    <span className="stat-arrow">→</span>
                </article>

                <article className="admin-stat-card pending-card">
                    <div className="stat-icon">
                        <span>P</span>
                    </div>
                    <div className="stat-info">
                        <h2>{loading ? '...' : stats.pending_recipes}</h2>
                        <p>Pending Recipes</p>
                        <span>Awaiting approval</span>
                    </div>
                    <span className="stat-arrow">→</span>
                </article>

                <article className="admin-stat-card approved-card">
                    <div className="stat-icon">
                        <span>A</span>
                    </div>
                    <div className="stat-info">
                        <h2>{loading ? '...' : stats.approved_recipes}</h2>
                        <p>Approved Recipes</p>
                        <span>Live on platform</span>
                    </div>
                    <span className="stat-arrow">→</span>
                </article>
            </section>

            {error && (
                <p className="admin-empty" role="alert">
                    {error}
                    <button type="button" onClick={loadDashboardData}>
                        Retry
                    </button>
                </p>
            )}

            {/* DASHBOARD CONTENT AND SIDEBAR */}
            <div className="admin-content-layout">

                <section className="admin-management">

                    <div className="management-intro">
                        <span className="management-eyebrow">
                            ADMIN MANAGEMENT
                        </span>
                        <h2>Manage Your Platform</h2>
                        <p>
                            Handle users, moderate recipes and keep
                            content quality high.
                        </p>
                    </div>

                    <div className="admin-tabs">
                        <button
                            type="button"
                            className={activeTab === 'users' ? 'active-tab' : ''}
                            onClick={showUsers}
                        >
                            Users
                        </button>

                        <button
                            type="button"
                            className={activeTab === 'recipes' ? 'active-tab' : ''}
                            onClick={() => showRecipes()}
                        >
                            Recipes
                        </button>
                    </div>

                    {/* =====================================
                        USERS TAB
                    ===================================== */}

                    {activeTab === 'users' && (
                        <div className="admin-table-section">

                            <section className="create-moderator-panel">
                                <div className="create-moderator-heading">
                                    <div className="create-moderator-icon">+</div>
                                    <div>
                                        <h2>Create Moderator</h2>
                                        <p>
                                            Add a new moderator to help manage
                                            the platform.
                                        </p>
                                    </div>
                                </div>

                                <form
                                    className="create-moderator-form"
                                    onSubmit={handleCreateModerator}
                                >
                                    <div className="moderator-input-group">
                                        <label htmlFor="moderatorName">
                                            Full Name *
                                        </label>
                                        <input
                                            id="moderatorName"
                                            type="text"
                                            placeholder="Enter full name"
                                            value={moderatorName}
                                            onChange={e => setModeratorName(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="moderator-input-group">
                                        <label htmlFor="moderatorEmail">
                                            Email Address *
                                        </label>
                                        <input
                                            id="moderatorEmail"
                                            type="email"
                                            placeholder="Enter email address"
                                            value={moderatorEmail}
                                            onChange={e => setModeratorEmail(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="moderator-input-group">
                                        <label htmlFor="moderatorPassword">
                                            Password *
                                        </label>
                                        <input
                                            id="moderatorPassword"
                                            type="password"
                                            placeholder="Enter password"
                                            value={moderatorPassword}
                                            onChange={e => setModeratorPassword(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="create-moderator-actions">
                                        <button
                                            type="submit"
                                            className="create-moderator-btn"
                                            disabled={actionLoading}
                                        >
                                            {actionLoading
                                                ? 'Creating...'
                                                : 'Create Moderator'}
                                        </button>
                                    </div>
                                </form>

                                {moderatorMessage && (
                                    <div
                                        className={`moderator-form-message ${moderatorMessageType}`}
                                        role="alert"
                                    >
                                        {moderatorMessage}
                                    </div>
                                )}
                            </section>

                            <div className="section-toolbar">
                                <div className="section-heading">
                                    <h2>Registered Users</h2>
                                    <p>
                                        Search, filter and manage user accounts.
                                    </p>
                                </div>

                                <div className="admin-user-filters">
                                    <label className="admin-search-box">
                                        <span>⌕</span>
                                        <input
                                            type="search"
                                            placeholder="Search users..."
                                            value={searchUser}
                                            onChange={event => setSearchUser(event.target.value)}
                                        />
                                    </label>

                                    <select
                                        value={roleFilter}
                                        onChange={event => setRoleFilter(event.target.value)}
                                    >
                                        <option value="All">All Roles</option>
                                        <option value="user">User</option>
                                        <option value="moderator">Moderator</option>
                                        <option value="admin">Admin</option>
                                    </select>

                                    <select
                                        value={statusFilter}
                                        onChange={event => setStatusFilter(event.target.value)}
                                    >
                                        <option value="All">All Status</option>
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>

                                {/* USER EXPORT BUTTONS */}
                                <div className="admin-export-actions">
                                    <button
                                        type="button"
                                        className="admin-export-btn excel-export-btn"
                                        onClick={exportUsersExcel}
                                        disabled={loading || filteredUsers.length === 0}
                                    >
                                        Export Excel
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-export-btn pdf-export-btn"
                                        onClick={exportUsersPDF}
                                        disabled={loading || filteredUsers.length === 0}
                                    >
                                        Export PDF
                                    </button>
                                </div>
                            </div>

                            <div className="admin-table-wrapper">
                                <table className="admin-table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>User</th>
                                            <th>Email</th>
                                            <th>Role</th>
                                            <th>Status</th>
                                            <th className="actions-column">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {displayedUsers.map(user => {
                                            const status = formatUserStatus(user.status);
                                            const role = user.role || 'user';
                                            const isAdmin = isCurrentAdmin(user);

                                            return (
                                                <tr key={user.id}>
                                                    <td>{user.id}</td>
                                                    <td>
                                                        <div className="user-name-cell">
                                                            <span className="user-avatar">
                                                                {(user.display_name || 'U')
                                                                    .charAt(0)
                                                                    .toUpperCase()}
                                                            </span>
                                                            <span>
                                                                {user.display_name || 'Unnamed'}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td>{user.email}</td>
                                                    <td>
                                                        <span className={`role-badge ${role.toLowerCase()}`}>
                                                            {role.charAt(0).toUpperCase() + role.slice(1)}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className={`admin-status ${status.toLowerCase()}`}>
                                                            {status}
                                                        </span>
                                                    </td>
                                                    <td className="actions-cell">
                                                        <div className="admin-action-buttons">
                                                            <button
                                                                type="button"
                                                                className="toggle-user-btn"
                                                                disabled={isAdmin || actionLoading}
                                                                onClick={() => toggleUserStatus(user.id)}
                                                            >
                                                                {status === 'Active'
                                                                    ? 'Deactivate'
                                                                    : 'Activate'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="delete-admin-btn"
                                                                disabled={isAdmin || actionLoading}
                                                                onClick={() => handleDeleteUser(user.id)}
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>

                                {loading && (
                                    <p className="admin-empty">
                                        Loading users from MySQL...
                                    </p>
                                )}

                                {!loading && filteredUsers.length === 0 && (
                                    <p className="admin-empty">
                                        No users found.
                                    </p>
                                )}
                            </div>

                            <div className="admin-pagination">
                                <p>
                                    Showing {filteredUsers.length === 0
                                        ? 0
                                        : (currentPage - 1) * usersPerPage + 1}
                                    –{Math.min(
                                        currentPage * usersPerPage,
                                        filteredUsers.length
                                    )} of {filteredUsers.length} users
                                </p>

                                <div className="pagination-buttons">
                                    <button
                                        type="button"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(1)}
                                    >
                                        «
                                    </button>

                                    <button
                                        type="button"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(page => page - 1)}
                                    >
                                        ‹
                                    </button>

                                    {Array.from(
                                        { length: totalPages },
                                        (_, index) => index + 1
                                    ).map(page => (
                                        <button
                                            type="button"
                                            key={page}
                                            className={currentPage === page ? 'current-page' : ''}
                                            onClick={() => setCurrentPage(page)}
                                        >
                                            {page}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(page => page + 1)}
                                    >
                                        ›
                                    </button>

                                    <button
                                        type="button"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(totalPages)}
                                    >
                                        »
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* =====================================
                        RECIPES TAB
                    ===================================== */}

                    {activeTab === 'recipes' && (
                        <div className="admin-table-section">
                            <div className="section-toolbar">
                                <div className="section-heading">
                                    <h2>Manage Recipes</h2>
                                    <p>
                                        Review, approve and manage submitted recipes.
                                    </p>
                                </div>

                                <div className="admin-user-filters recipe-filters">
                                    <label className="admin-search-box">
                                        <span>⌕</span>
                                        <input
                                            type="search"
                                            placeholder="Search recipes..."
                                            value={recipeSearch}
                                            onChange={event => setRecipeSearch(event.target.value)}
                                        />
                                    </label>

                                    <select
                                        value={recipeFilter}
                                        onChange={event => setRecipeFilter(event.target.value)}
                                    >
                                        <option value="All">All Status</option>
                                        <option value="Pending">Pending</option>
                                        <option value="Approved">Approved</option>
                                        <option value="Rejected">Rejected</option>
                                        <option value="Draft">Draft</option>
                                    </select>
                                </div>

                                {/* RECIPE EXPORT BUTTONS */}
                                <div className="admin-export-actions">
                                    <button
                                        type="button"
                                        className="admin-export-btn excel-export-btn"
                                        onClick={exportRecipesExcel}
                                        disabled={loading || filteredRecipes.length === 0}
                                    >
                                        Export Excel
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-export-btn pdf-export-btn"
                                        onClick={exportRecipesPDF}
                                        disabled={loading || filteredRecipes.length === 0}
                                    >
                                        Export PDF
                                    </button>
                                </div>
                            </div>

                            <div className="admin-table-wrapper">
                                <table className="admin-table recipe-admin-table">
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Image</th>
                                            <th>Recipe Name</th>
                                            <th>Category</th>
                                            <th>Submitted By</th>
                                            <th>Status</th>
                                            <th className="actions-column">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredRecipes.map(recipe => (
                                            <tr key={recipe.id}>
                                                <td>{recipe.id}</td>

                                                <td>
                                                    {recipe.image_url ? (
                                                        <img
                                                            src={getImageUrl(recipe.image_url)}
                                                            alt={recipe.name}
                                                            className="admin-recipe-thumbnail"
                                                        />
                                                    ) : (
                                                        <span className="admin-no-recipe-image">
                                                            No image
                                                        </span>
                                                    )}
                                                </td>

                                                <td>
                                                    <strong className="recipe-name">
                                                        {recipe.name}
                                                    </strong>
                                                </td>

                                                <td>{recipe.category}</td>
                                                <td>{recipe.submittedBy}</td>

                                                <td>
                                                    <span className={`admin-status ${recipe.status.toLowerCase()}`}>
                                                        {recipe.status}
                                                    </span>
                                                </td>

                                                <td className="actions-cell">
                                                    <div className="admin-action-buttons">

                                                        <label className="change-recipe-image-btn">
                                                            Change Image
                                                            <input
                                                                type="file"
                                                                accept="image/jpeg,image/png,image/webp"
                                                                hidden
                                                                disabled={actionLoading}
                                                                onChange={event =>
                                                                    handleChangeRecipeImage(event, recipe)
                                                                }
                                                            />
                                                        </label>

                                                        {recipe.status === 'Pending' && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="approve-admin-btn"
                                                                    disabled={actionLoading}
                                                                    onClick={() => handleApproveRecipe(recipe.id)}
                                                                >
                                                                    Approve
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="reject-admin-btn"
                                                                    disabled={actionLoading}
                                                                    onClick={() => handleRejectRecipe(recipe.id)}
                                                                >
                                                                    Reject
                                                                </button>
                                                            </>
                                                        )}

                                                        <button
                                                            type="button"
                                                            className="delete-admin-btn"
                                                            disabled={actionLoading}
                                                            onClick={() => handleDeleteRecipe(recipe.id)}
                                                        >
                                                            Archive
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                {loading && (
                                    <p className="admin-empty">
                                        Loading recipes from MySQL...
                                    </p>
                                )}

                                {!loading && filteredRecipes.length === 0 && (
                                    <p className="admin-empty">
                                        No recipes found.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </section>

                {/* RIGHT SIDEBAR */}
                <aside className="admin-sidebar">

                    <section className="quick-actions-panel">
                        <div className="quick-actions-heading">
                            <span className="quick-actions-icon">+</span>
                            <h2>Quick Actions</h2>
                        </div>

                        <button
                            type="button"
                            className="quick-action-item"
                            onClick={() => showRecipes()}
                        >
                            <span className="quick-action-symbol">R</span>
                            <span>View All Recipes</span>
                            <span className="quick-action-arrow">→</span>
                        </button>

                        <button
                            type="button"
                            className="quick-action-item"
                            onClick={() => showUsers()}
                        >
                            <span className="quick-action-symbol">U</span>
                            <span>Manage Users</span>
                            <span className="quick-action-arrow">→</span>
                        </button>

                        <button
                            type="button"
                            className="quick-action-item"
                            onClick={() => showRecipes('Pending')}
                        >
                            <span className="quick-action-symbol">P</span>
                            <span>Review Pending Recipes</span>
                            <span className="quick-action-arrow">→</span>
                        </button>

                        <button
                            type="button"
                            className="quick-action-item"
                            onClick={() => {
                                setActiveTab('users');
                                setModeratorMessage('');
                                document.getElementById('moderatorName')?.focus();
                            }}
                        >
                            <span className="quick-action-symbol">M</span>
                            <span>Create Moderator</span>
                            <span className="quick-action-arrow">→</span>
                        </button>
                    </section>

                    <section className="admin-promo-card">
                        <img
                            src={dashboardImage}
                            alt="Recipe inspiration"
                        />
                        <div className="admin-promo-overlay">
                            <span>RECIPE PORTAL</span>
                            <h2>Good Food<br />Good Mood</h2>
                            <p>
                                Keep your food community growing.
                            </p>
                        </div>
                    </section>

                </aside>
            </div>
        </main>
    );
}

export default AdminDashboard;
