
import './Reports.css';
import { useState, useEffect } from 'react';

import {
    getReports,
    resolveReport
} from '../services/portalApi';

import reportsHeroImage from '../assets/reports-hero.png';

const moderationColors = ['#319967', '#f5a000', '#ed4949'];

const categoryColors = [
    '#f47721',
    '#ffbd42',
    '#7899a8',
    '#648eae',
    '#399b70'
];

// SVG icons - no emojis
function ReportIcon({ type }) {
    const common = {
        width: 29,
        height: 29,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true
    };

    const icons = {
        users: <>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>,
        active: <>
            <circle cx="12" cy="8" r="4" />
            <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
            <path d="m16 11 2 2 4-4" />
        </>,
        inactive: <>
            <circle cx="12" cy="8" r="4" />
            <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
            <path d="m17 5 4 4m0-4-4 4" />
        </>,
        recipes: <>
            <path d="M4 10h16l-1.5 10h-13L4 10Z" />
            <path d="M12 3v2M7 5l1 2M17 5l-1 2M2 10h20" />
        </>,
        reviews: <>
            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
        </>,
        rating: <>
            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
        </>,
        featured: <>
            <path d="M8 21h8M12 17v4M5 4h14l-1 9H6L5 4Z" />
            <path d="M5 7H2v3a4 4 0 0 0 4 4M19 7h3v3a4 4 0 0 1-4 4" />
            <path d="M9 4V2h6v2" />
        </>
    };

    return <svg {...common}>{icons[type]}</svg>;
}

function createPieGradient(items, colors) {
    const total = items.reduce((sum, item) => sum + item.count, 0);

    if (!total) {
        return 'conic-gradient(#eee8e2 0deg 360deg)';
    }

    let angle = 0;

    const segments = items.map((item, index) => {
        const nextAngle = angle + (item.count / total) * 360;

        const segment =
            `${colors[index % colors.length]} ${angle}deg ${nextAngle}deg`;

        angle = nextAngle;
        return segment;
    });

    return `conic-gradient(${segments.join(', ')})`;
}

function Reports() {
    // Dashboard statistics
    const [reportData] = useState({
        totalUsers: 25,
        activeUsers: 20,
        inactiveUsers: 5,
        totalRecipes: 18,
        totalReviews: 32,
        averageRating: 4.3,
        approved: 10,
        pending: 5,
        rejected: 3,
        featuredRecipes: 4
    });

    // Category statistics
    const [categoryData] = useState([
        { name: 'Indian', count: 8 },
        { name: 'Desserts', count: 4 },
        { name: 'Chinese', count: 3 },
        { name: 'Italian', count: 2 },
        { name: 'Healthy', count: 1 }
    ]);

    // Recent activities
    const [activities] = useState([
        {
            id: 1,
            activity: 'New recipe submitted',
            recipe: 'Vegetable Biryani',
            user: 'Rahul',
            date: '2026-11-11',
            status: 'Pending'
        },
        {
            id: 2,
            activity: 'Recipe approved',
            recipe: 'Chocolate Cake',
            user: 'Priya',
            date: '2026-11-10',
            status: 'Approved'
        },
        {
            id: 3,
            activity: 'New review added',
            recipe: 'Masala Dosa',
            user: 'Arun',
            date: '2026-11-10',
            status: 'Completed'
        },
        {
            id: 4,
            activity: 'Recipe rejected',
            recipe: 'Fruit Salad',
            user: 'Sneha',
            date: '2026-11-09',
            status: 'Rejected'
        }
    ]);

    // API reports
    const [contentReports, setContentReports] = useState([]);
    const [reportsLoading, setReportsLoading] = useState(true);
    const [reportsError, setReportsError] = useState('');
    const [resolvingId, setResolvingId] = useState(null);

    // Date filter
    const [dateFilter, setDateFilter] = useState('all');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    useEffect(() => {
        loadContentReports();
    }, []);

    async function loadContentReports() {
        try {
            setReportsLoading(true);
            setReportsError('');

            const data = await getReports();

            setContentReports(
                Array.isArray(data) ? data : data?.items || []
            );
        } catch (error) {
            setReportsError(
                error.message || 'Failed to load reports'
            );
        } finally {
            setReportsLoading(false);
        }
    }

    async function handleResolveReport(reportId) {
        try {
            setResolvingId(reportId);
            setReportsError('');

            await resolveReport(reportId);
            await loadContentReports();
        } catch (error) {
            setReportsError(
                error.message || 'Failed to resolve report'
            );
        } finally {
            setResolvingId(null);
        }
    }

    const totalStatuses =
        reportData.approved +
        reportData.pending +
        reportData.rejected;

    const moderationData = [
        { title: 'Approved', count: reportData.approved },
        { title: 'Pending', count: reportData.pending },
        { title: 'Rejected', count: reportData.rejected }
    ];

    const categoryTotal = categoryData.reduce(
        (sum, category) => sum + category.count,
        0
    );

    function calculatePercentage(count, total) {
        return total ? Math.round((count / total) * 100) : 0;
    }

    function formatDate(date) {
        if (!date) return 'N/A';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return 'N/A';

        return parsedDate.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    // Activity date filtering
    const filteredActivities = activities.filter((item) => {
        const activityDate = item.date;

        if (dateFilter === 'all') return true;

        if (dateFilter === 'custom') {
            if (startDate && activityDate < startDate) return false;
            if (endDate && activityDate > endDate) return false;
            return true;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const start = new Date(today);

        start.setDate(
            today.getDate() - (Number(dateFilter) - 1)
        );

        const toDateString = (date) => [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0')
        ].join('-');

        return (
            activityDate >= toDateString(start) &&
            activityDate <= toDateString(today)
        );
    });

    function getReportType(report) {
        if (report.review_id != null) return 'Review Report';
        if (report.recipe_id != null) return 'Recipe Report';
        if (report.static_recipe_id != null) return 'Static Recipe';
        return 'Unknown';
    }

    function getReportedItem(report) {
        if (report.review_id != null) {
            return `Review #${report.review_id}`;
        }

        if (report.recipe_id != null) {
            return `Recipe #${report.recipe_id}`;
        }

        if (report.static_recipe_id != null) {
            return `Static Recipe #${report.static_recipe_id}`;
        }

        return 'Unknown';
    }

    // All seven summary cards, including their actual values
    const summaryCards = [
        {
            title: 'Total Users',
            value: reportData.totalUsers,
            subtitle: 'Registered users',
            icon: 'users'
        },
        {
            title: 'Active Users',
            value: reportData.activeUsers,
            subtitle: 'Currently active',
            icon: 'active'
        },
        {
            title: 'Inactive Users',
            value: reportData.inactiveUsers,
            subtitle: 'Inactive accounts',
            icon: 'inactive'
        },
        {
            title: 'Total Recipes',
            value: reportData.totalRecipes,
            subtitle: 'Recipes submitted',
            icon: 'recipes'
        },
        {
            title: 'Total Reviews',
            value: reportData.totalReviews,
            subtitle: 'Community reviews',
            icon: 'reviews'
        },
        {
            title: 'Average Rating',
            value: `${reportData.averageRating}/5`,
            subtitle: 'Overall rating',
            icon: 'rating'
        },
        {
            title: 'Featured Recipes',
            value: reportData.featuredRecipes,
            subtitle: 'Highlighted recipes',
            icon: 'featured'
        }
    ];

    return (
        <main className="reports-page">

            {/* HERO BANNER */}
            <section className="reports-hero">
                <img
                    className="reports-hero-image"
                    src={reportsHeroImage}
                    alt="Delicious food and recipes"
                />

                <div className="reports-hero-overlay"></div>

                <div className="reports-hero-content">
                    <span className="reports-hero-label">
                        ADMIN ANALYTICS / REPORTS
                    </span>

                    <h1>Reports &amp; Analytics</h1>

                    <p>
                        Track performance, monitor portal activity
                        and understand your recipe community.
                    </p>

                    <div className="reports-hero-line"></div>
                </div>
            </section>

            {/* OVERVIEW */}
            <section className="reports-overview">
                <div className="reports-section-heading">
                    <span className="reports-eyebrow">OVERVIEW</span>

                    <h2>Portal Performance</h2>

                    <p>
                        A complete overview of your platform statistics.
                    </p>
                </div>

                {/* SEVEN SUMMARY CARDS */}
                <div className="report-summary">
                    {summaryCards.map((card, index) => (
                        <article className="report-card" key={card.title}>
                            <div className="report-card-icon">
                                <ReportIcon type={card.icon} />
                            </div>

                            <div className="report-card-content">
                                <span className="report-card-number">
                                    {String(index + 1).padStart(2, '0')}
                                </span>

                                <h3>{card.title}</h3>

                                <h2>{card.value}</h2>

                                <p>{card.subtitle}</p>
                            </div>

                            <div className="report-card-bottom"></div>
                        </article>
                    ))}
                </div>
            </section>

            {/* CHARTS */}
            <section className="reports-chart-grid">

                {/* MODERATION CHART */}
                <article className="report-section chart-section">
                    <div className="report-section-heading">
                        <div>
                            <span className="reports-eyebrow">
                                RECIPE MANAGEMENT
                            </span>

                            <h2>Recipe Moderation Statistics</h2>

                            <p>
                                Track the approval status of submitted recipes.
                            </p>
                        </div>

                        <div className="report-total-badge">
                            <strong>{totalStatuses}</strong>
                            <span>Total Submissions</span>
                        </div>
                    </div>

                    <div className="pie-chart-layout">
                        <div className="pie-chart">
                            <div
                                className="pie-chart-circle"
                                style={{
                                    background: createPieGradient(
                                        moderationData,
                                        moderationColors
                                    )
                                }}
                            >
                                <div className="pie-chart-center">
                                    <strong>{totalStatuses}</strong>
                                    <span>Submissions</span>
                                </div>
                            </div>
                        </div>

                        <div className="pie-chart-legend">
                            {moderationData.map((item, index) => (
                                <div className="pie-legend-item" key={item.title}>
                                    <div className="pie-legend-left">
                                        <span
                                            className="pie-legend-dot"
                                            style={{
                                                backgroundColor: moderationColors[index]
                                            }}
                                        ></span>

                                        <span>{item.title}</span>
                                    </div>

                                    <div className="pie-legend-values">
                                        <strong>{item.count}</strong>

                                        <span>
                                            {calculatePercentage(
                                                item.count,
                                                totalStatuses
                                            )}%
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </article>

                {/* CATEGORY CHART */}
                <article className="report-section chart-section">
                    <div className="report-section-heading">
                        <div>
                            <span className="reports-eyebrow">
                                CONTENT DISTRIBUTION
                            </span>

                            <h2>Recipes by Category</h2>

                            <p>
                                Explore how recipes are distributed across categories.
                            </p>
                        </div>

                        <div className="report-total-badge">
                            <strong>{reportData.totalRecipes}</strong>
                            <span>Total Recipes</span>
                        </div>
                    </div>

                    <div className="pie-chart-layout">
                        <div className="pie-chart">
                            <div
                                className="pie-chart-circle"
                                style={{
                                    background: createPieGradient(
                                        categoryData,
                                        categoryColors
                                    )
                                }}
                            >
                                <div className="pie-chart-center">
                                    <strong>{categoryTotal}</strong>
                                    <span>Total Recipes</span>
                                </div>
                            </div>
                        </div>

                        <div className="pie-chart-legend">
                            {categoryData.map((category, index) => (
                                <div
                                    className="pie-legend-item"
                                    key={category.name}
                                >
                                    <div className="pie-legend-left">
                                        <span
                                            className="pie-legend-dot"
                                            style={{
                                                backgroundColor: categoryColors[index]
                                            }}
                                        ></span>

                                        <span>{category.name}</span>
                                    </div>

                                    <div className="pie-legend-values">
                                        <strong>{category.count}</strong>

                                        <span>
                                            {calculatePercentage(
                                                category.count,
                                                categoryTotal
                                            )}%
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </article>
            </section>

            {/* RECENT ACTIVITY AND CONTENT REPORTS */}
            <section className="reports-bottom-grid">

                {/* RECENT ACTIVITY */}
                <article className="report-section activity-section">
                    <div className="report-section-heading activity-header">
                        <div>
                            <span className="reports-eyebrow">
                                LATEST UPDATES
                            </span>

                            <h2>Recent Portal Activity</h2>

                            <p>
                                Monitor the latest actions across your portal.
                            </p>
                        </div>

                        <select
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                        >
                            <option value="all">All Time</option>
                            <option value="7">Last 7 Days</option>
                            <option value="30">Last 30 Days</option>
                            <option value="90">Last 3 Months</option>
                            <option value="custom">Custom Date Range</option>
                        </select>
                    </div>

                    {dateFilter === 'custom' && (
                        <div className="custom-date-filter">
                            <label>
                                Start Date
                                <input
                                    type="date"
                                    value={startDate}
                                    max={endDate || undefined}
                                    onChange={(e) => setStartDate(e.target.value)}
                                />
                            </label>

                            <label>
                                End Date
                                <input
                                    type="date"
                                    value={endDate}
                                    min={startDate || undefined}
                                    onChange={(e) => setEndDate(e.target.value)}
                                />
                            </label>
                        </div>
                    )}

                    <div className="activity-table-wrapper">
                        <table className="activity-table">
                            <thead>
                                <tr>
                                    <th>Activity</th>
                                    <th>Recipe</th>
                                    <th>User</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredActivities.map((item) => (
                                    <tr key={item.id}>
                                        <td className="activity-name">
                                            {item.activity}
                                        </td>

                                        <td>{item.recipe}</td>
                                        <td>{item.user}</td>
                                        <td>{formatDate(item.date)}</td>

                                        <td>
                                            <span className={`admin-status ${item.status.toLowerCase()}`}>
                                                {item.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {filteredActivities.length === 0 && (
                            <p className="admin-empty">
                                No activities found for this period.
                            </p>
                        )}
                    </div>

                    <div className="activity-footer">
                        Showing {filteredActivities.length} activities
                    </div>
                </article>

                {/* CONTENT REPORTS */}
                <article className="report-section content-reports-section">
                    <div className="report-section-heading">
                        <div>
                            <span className="reports-eyebrow">
                                ADMIN MODERATION
                            </span>

                            <h2>Content Reports</h2>

                            <p>
                                Manage reports submitted against recipes and reviews.
                            </p>
                        </div>

                        <div className="report-total-badge">
                            <strong>{contentReports.length}</strong>
                            <span>Total Reports</span>
                        </div>
                    </div>

                    {reportsLoading && (
                        <p className="admin-empty">
                            Loading content reports...
                        </p>
                    )}

                    {reportsError && (
                        <p className="admin-empty">
                            {reportsError}
                        </p>
                    )}

                    {!reportsLoading && !reportsError && (
                        <div className="activity-table-wrapper">
                            <table className="activity-table content-reports-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Type</th>
                                        <th>Reported Item</th>
                                        <th>Reporter</th>
                                        <th>Reason</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {contentReports.map((report) => (
                                        <tr key={report.id}>
                                            <td>#{report.id}</td>
                                            <td>{getReportType(report)}</td>
                                            <td>{getReportedItem(report)}</td>
                                            <td>User {report.reporter_id}</td>
                                            <td>{report.reason}</td>
                                            <td>{formatDate(report.created_at)}</td>

                                            <td>
                                                <span className={`admin-status ${report.status?.toLowerCase()}`}>
                                                    {report.status}
                                                </span>
                                            </td>

                                            <td>
                                                {report.status?.toLowerCase() !== 'resolved' ? (
                                                    <button
                                                        type="button"
                                                        className="resolve-report-btn"
                                                        onClick={() => handleResolveReport(report.id)}
                                                        disabled={resolvingId === report.id}
                                                    >
                                                        {resolvingId === report.id
                                                            ? 'Resolving...'
                                                            : 'Resolve'}
                                                    </button>
                                                ) : (
                                                    <span className="resolved-label">
                                                        Resolved
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {contentReports.length === 0 && (
                                <p className="admin-empty">
                                    No content reports found.
                                </p>
                            )}
                        </div>
                    )}

                    <div className="activity-footer">
                        Showing {contentReports.length} content reports
                    </div>
                </article>
            </section>

            {/* FOOTER */}
            <div className="reports-bottom">
                <span></span>
                <p>Insights that help your recipe community grow</p>
                <span></span>
            </div>

        </main>
    );
}

export default Reports;
