import './Reports.css';
import { useState, useEffect } from 'react';

import {
    getReports,
    resolveReport
} from '../services/portalApi';

// Hero image
import reportsHeroImage from '../assets/reports-hero.jpg';

const moderationColors = ['#219568', '#e8a000', '#d9364c'];
const categoryColors = ['#d85a1b', '#e8a23a', '#6d91bd', '#9875bd', '#4b9b78'];

function createPieGradient(items, colors) {
    const total = items.reduce((sum, item) => sum + item.count, 0);

    if (!total) {
        return 'conic-gradient(#eee8e2 0deg 360deg)';
    }

    let currentAngle = 0;

    const segments = items.map((item, index) => {
        const nextAngle = currentAngle + (item.count / total) * 360;

        const segment = `${colors[index % colors.length]} ${currentAngle}deg ${nextAngle}deg`;

        currentAngle = nextAngle;

        return segment;
    });

    return `conic-gradient(${segments.join(', ')})`;
}

function Reports() {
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

    const [categoryData] = useState([
        { name: 'Indian', count: 8 },
        { name: 'Desserts', count: 4 },
        { name: 'Chinese', count: 3 },
        { name: 'Italian', count: 2 },
        { name: 'Healthy', count: 1 }
    ]);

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

    // BACKEND CONTENT REPORTS
    const [contentReports, setContentReports] = useState([]);
    const [reportsLoading, setReportsLoading] = useState(true);
    const [reportsError, setReportsError] = useState('');
    const [resolvingId, setResolvingId] = useState(null);

    useEffect(() => {
        loadContentReports();
    }, []);

    async function loadContentReports() {
        try {
            setReportsLoading(true);
            setReportsError('');

            const data = await getReports();

            setContentReports(
                Array.isArray(data)
                    ? data
                    : data?.items || []
            );
        } catch (error) {
            setReportsError(
                error.message || 'Failed to load reports'
            );
        } finally {
            setReportsLoading(false);
        }
    }

    // RESOLVE CONTENT REPORT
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

    // DATE FILTER STATES
    const [dateFilter, setDateFilter] = useState('all');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // TOTAL MODERATION STATUSES
    const totalStatuses =
        reportData.approved +
        reportData.pending +
        reportData.rejected;

    const userCountValid =
        reportData.activeUsers + reportData.inactiveUsers ===
        reportData.totalUsers;

    // MODERATION CHART DATA
    const moderationData = [
        {
            title: 'Approved Recipes',
            count: reportData.approved,
            color: moderationColors[0]
        },
        {
            title: 'Pending Recipes',
            count: reportData.pending,
            color: moderationColors[1]
        },
        {
            title: 'Rejected Recipes',
            count: reportData.rejected,
            color: moderationColors[2]
        }
    ];

    // CATEGORY CHART DATA
    const categoryChartData = categoryData.map((category, index) => ({
        ...category,
        color: categoryColors[index % categoryColors.length]
    }));

    // CALCULATE PERCENTAGE
    function calculatePercentage(count, total) {
        if (total === 0) return 0;

        return Math.round((count / total) * 100);
    }

    // FILTER ACTIVITIES BY DATE
    const filteredActivities = activities.filter((item) => {
        const activityDate = item.date;

        if (dateFilter === 'all') {
            return true;
        }

        if (dateFilter === 'custom') {
            if (!startDate && !endDate) return true;

            if (startDate && activityDate < startDate) {
                return false;
            }

            if (endDate && activityDate > endDate) {
                return false;
            }

            return true;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const days = Number(dateFilter);
        const start = new Date(today);

        start.setDate(today.getDate() - (days - 1));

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

    // FORMAT DATE
    function formatDate(date) {
        if (!date) return 'N/A';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'N/A';
        }

        return parsedDate.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }

    // GET REPORT TYPE
    function getReportType(report) {
        if (report.review_id != null) {
            return 'Review Report';
        }

        if (report.recipe_id != null) {
            return 'Recipe Report';
        }

        if (report.static_recipe_id != null) {
            return 'Static Recipe Report';
        }

        return 'Unknown Report';
    }

    // GET REPORTED ITEM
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

    // SUMMARY CARDS
    const summaryCards = [
        {
            title: 'Total Users',
            value: reportData.totalUsers,
            subtitle: 'Registered users',
            type: 'users'
        },
        {
            title: 'Active Users',
            value: reportData.activeUsers,
            subtitle: 'Currently active',
            type: 'active'
        },
        {
            title: 'Inactive Users',
            value: reportData.inactiveUsers,
            subtitle: 'Inactive accounts',
            type: 'inactive'
        },
        {
            title: 'Total Recipes',
            value: reportData.totalRecipes,
            subtitle: 'Recipes submitted',
            type: 'recipes'
        },
        {
            title: 'Total Reviews',
            value: reportData.totalReviews,
            subtitle: 'Community reviews',
            type: 'reviews'
        },
        {
            title: 'Average Rating',
            value: `${reportData.averageRating}/5`,
            subtitle: 'Overall recipe rating',
            type: 'rating'
        },
        {
            title: 'Featured Recipes',
            value: reportData.featuredRecipes,
            subtitle: 'Highlighted recipes',
            type: 'featured'
        }
    ];

    return (
        <div className="reports-page">

            {/* HERO BANNER */}
            <section className="reports-hero">

                <div className="reports-hero-image">
                    <img
                        src={reportsHeroImage}
                        alt="Fresh food and delicious recipes"
                    />
                </div>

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

            {/* PAGE INTRODUCTION */}
            <div className="reports-section-heading">

                <div>
                    <span className="reports-eyebrow">
                        OVERVIEW
                    </span>

                    <h2>Portal Performance</h2>

                    <p>
                        A complete overview of your platform statistics.
                    </p>
                </div>

            </div>

            {!userCountValid && (
                <p className="admin-empty">
                    User statistics do not match the total user count.
                </p>
            )}

            {/* SUMMARY CARDS */}
            <section className="report-summary">

                {summaryCards.map((card, index) => (
                    <div
                        className={`report-card report-card-${card.type}`}
                        key={card.type}
                    >

                        <div className="report-card-top">

                            <span className="report-card-number">
                                {String(index + 1).padStart(2, '0')}
                            </span>

                            <span className="report-card-dot"></span>

                        </div>

                        <div className="report-card-content">

                            <h3>{card.title}</h3>

                            <h2>{card.value}</h2>

                            <p>{card.subtitle}</p>

                        </div>

                        <div className="report-card-bottom"></div>

                    </div>
                ))}

            </section>

            {/* MODERATION STATISTICS - PIE CHART */}
            <section className="report-section">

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

                    <div className="pie-chart moderation-pie-chart">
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

                        {moderationData.map((item) => (
                            <div
                                className="pie-legend-item"
                                key={item.title}
                            >

                                <div className="pie-legend-left">

                                    <span
                                        className="pie-legend-dot"
                                        style={{
                                            backgroundColor: item.color
                                        }}
                                    ></span>

                                    <span className="pie-legend-name">
                                        {item.title}
                                    </span>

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

            </section>

            {/* CATEGORY STATISTICS - PIE CHART */}
            <section className="report-section">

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

                    <div className="pie-chart category-pie-chart">
                        <div
                            className="pie-chart-circle"
                            style={{
                                background: createPieGradient(
                                    categoryChartData,
                                    categoryColors
                                )
                            }}
                        >
                            <div className="pie-chart-center">
                                <strong>{reportData.totalRecipes}</strong>
                                <span>Total Recipes</span>
                            </div>
                        </div>
                    </div>

                    <div className="pie-chart-legend">

                        {categoryChartData.map((category) => (
                            <div
                                className="pie-legend-item"
                                key={category.name}
                            >

                                <div className="pie-legend-left">

                                    <span
                                        className="pie-legend-dot"
                                        style={{
                                            backgroundColor: category.color
                                        }}
                                    ></span>

                                    <span className="pie-legend-name">
                                        {category.name}
                                    </span>

                                </div>

                                <div className="pie-legend-values">
                                    <strong>{category.count}</strong>

                                    <span>
                                        {calculatePercentage(
                                            category.count,
                                            reportData.totalRecipes
                                        )}%
                                    </span>
                                </div>

                            </div>
                        ))}

                    </div>

                </div>

            </section>

            {/* RECENT ACTIVITY */}
            <section className="report-section activity-section">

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
                                        <span
                                            className={`admin-status ${item.status.toLowerCase()}`}
                                        >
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

            </section>

            {/* BACKEND CONTENT REPORTS */}
            <section className="report-section">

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

                        <table className="activity-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Type</th>
                                    <th>Reported Item</th>
                                    <th>Reporter</th>
                                    <th>Reason</th>
                                    <th>Details</th>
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

                                        <td>{report.details || 'N/A'}</td>

                                        <td>{formatDate(report.created_at)}</td>

                                        <td>
                                            <span
                                                className={`admin-status ${report.status?.toLowerCase()}`}
                                            >
                                                {report.status}
                                            </span>
                                        </td>

                                        <td>
                                            {report.status?.toLowerCase() !== 'resolved' ? (
                                                <button
                                                    type="button"
                                                    className="resolve-report-btn"
                                                    onClick={() =>
                                                        handleResolveReport(report.id)
                                                    }
                                                    disabled={
                                                        resolvingId === report.id
                                                    }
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

            </section>

            {/* BOTTOM DECORATION */}
            <div className="reports-bottom">
                <span>
                    Insights that help your recipe community grow
                </span>
            </div>

        </div>
    );
}

export default Reports;