
import './ReviewReports.css';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';

import { recipes as recipeImageLibrary } from '../data/recipes';

import {
    getReviewReports,
    updateReportStatus,
    setReviewVisibility
} from '../services/portalApi';

/* =====================================
   HELPER FUNCTIONS
===================================== */

function normalizeName(name) {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
}

function getRecipe(report) {
    const recipeId = report.static_recipe_id ?? report.recipe_id;

    return recipeImageLibrary.find(recipe => {
        const ids = [recipe.id, recipe._id, recipe.recipeId]
            .filter(id => id !== undefined && id !== null);

        const matchesId = ids.some(
            id => String(id) === String(recipeId)
        );

        const matchesName =
            report.recipe_name &&
            normalizeName(recipe.name) === normalizeName(report.recipe_name);

        return matchesId || matchesName;
    });
}

function formatReportStatus(status) {
    const normalized = String(status || 'pending').toLowerCase();

    if (normalized === 'resolved' || normalized === 'reviewed') {
        return 'Reviewed';
    }

    if (normalized === 'dismissed') {
        return 'Dismissed';
    }

    return 'Pending';
}

function formatReportDate(date) {
    if (!date) return 'Date unavailable';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return 'Date unavailable';
    }

    return parsedDate.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric'
    });
}

/* =====================================
   MAIN COMPONENT
===================================== */

function ReviewReports() {
    const { user } = useAuth();

    const userRole = String(user?.role || '').toLowerCase();
    const isAdmin = userRole === 'admin';

    /* ROLE-BASED PAGE CONTENT */

    const pageContent = isAdmin
        ? {
            heroLabel: 'ADMIN REPORT MANAGEMENT',
            heroTitle: 'Review Reports Management',
            heroDescription:
                'Monitor reported reviews, manage community feedback and maintain quality standards across your recipe portal.',
            overviewLabel: 'REPORT OVERVIEW',
            overviewTitle: 'Review Reports Overview',
            overviewDescription:
                'Monitor reported reviews and track their resolution status across your recipe community.',
            moderationLabel: 'REPORT MANAGEMENT',
            moderationDescription:
                'Manage reported reviews, update report statuses and control review visibility.',
            footerText:
                'Maintaining quality and trust across your recipe portal'
        }
        : {
            heroLabel: 'MODERATION CENTER',
            heroTitle: 'Review Moderation',
            heroDescription:
                'Investigate reported reviews, address community concerns and help keep your recipe portal safe and respectful.',
            overviewLabel: 'MODERATION OVERVIEW',
            overviewTitle: 'Moderation Statistics',
            overviewDescription:
                'Track pending reports, completed reviews and dismissed reports.',
            moderationLabel: 'REVIEW MODERATION',
            moderationDescription:
                'Examine reported reviews and take appropriate moderation actions.',
            footerText:
                'Helping keep your recipe community safe and enjoyable'
        };

    const [reports, setReports] = useState([]);
    const [filterStatus, setFilterStatus] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [updatingId, setUpdatingId] = useState(null);

    /* =====================================
       LOAD REPORTS
    ===================================== */

    useEffect(() => {
        loadReports();
    }, []);

    async function loadReports() {
        try {
            setLoading(true);
            setError('');

            const response = await getReviewReports();

            const backendReports = Array.isArray(response)
                ? response
                : [];

            const formattedReports = backendReports.map(report => ({
                ...report,
                id: report.id,
                recipeId: report.static_recipe_id ?? report.recipe_id,
                recipeName: report.recipe_name || '',
                reviewId: report.review_id,
                reviewName: report.review_name || 'Unknown',
                reviewComment: report.review_comment || '',
                reviewRating: report.review_rating ?? 0,
                reportedBy: report.reported_by || 'Unknown',
                reason: report.reason || 'Not specified',
                details: report.details || '',
                status: formatReportStatus(report.status),
                reviewHidden: report.review_status === 'hidden',
                date: formatReportDate(report.date)
            }));

            setReports(formattedReports);

        } catch (err) {
            console.error('Unable to load review reports:', err);

            setError(
                err.message || 'Unable to load reports. Please try again.'
            );

        } finally {
            setLoading(false);
        }
    }

    /* =====================================
       UPDATE REPORT STATUS
    ===================================== */

    async function updateReportStatusHandler(reportId, status) {
        try {
            setUpdatingId(reportId);

            await updateReportStatus(reportId, status.toLowerCase());

            setReports(previous =>
                previous.map(report =>
                    String(report.id) === String(reportId)
                        ? { ...report, status }
                        : report
                )
            );

            alert(`Report marked as ${status} successfully!`);

        } catch (err) {
            console.error('Unable to update report status:', err);
            alert(err.message || 'Unable to update report status.');

        } finally {
            setUpdatingId(null);
        }
    }

    /* =====================================
       HIDE OR RESTORE REVIEW
    ===================================== */

    async function updateReviewVisibility(report, shouldHide) {
        try {
            setUpdatingId(report.id);

            await setReviewVisibility(report.reviewId, shouldHide);

            setReports(previous =>
                previous.map(item =>
                    String(item.id) === String(report.id)
                        ? { ...item, reviewHidden: shouldHide }
                        : item
                )
            );

            alert(
                shouldHide
                    ? 'Review hidden successfully!'
                    : 'Review restored successfully!'
            );

        } catch (err) {
            console.error('Unable to update review visibility:', err);
            alert(err.message || 'Unable to update review visibility.');

        } finally {
            setUpdatingId(null);
        }
    }

    /* =====================================
       STATISTICS
    ===================================== */

    const pendingCount = reports.filter(
        report => report.status === 'Pending'
    ).length;

    const reviewedCount = reports.filter(
        report => report.status === 'Reviewed'
    ).length;

    const dismissedCount = reports.filter(
        report => report.status === 'Dismissed'
    ).length;

    /* =====================================
       FILTER AND SEARCH
    ===================================== */

    const filteredReports = useMemo(() => {
        const search = searchTerm.trim().toLowerCase();

        return reports.filter(report => {
            const matchesStatus =
                filterStatus === 'All' ||
                report.status === filterStatus;

            const recipe = getRecipe(report);

            const searchableText = [
                report.reviewName,
                report.reviewComment,
                report.reason,
                report.reportedBy,
                report.recipeId,
                report.recipeName,
                recipe?.name
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return matchesStatus && searchableText.includes(search);
        });

    }, [reports, filterStatus, searchTerm]);

    /* =====================================
       HERO IMAGE AND FILTER OPTIONS
    ===================================== */

    const heroRecipe = recipeImageLibrary.find(
        recipe => recipe?.image
    );

    const filterOptions = [
        'All',
        'Pending',
        'Reviewed',
        'Dismissed'
    ];

    /* =====================================
       PAGE DESIGN
    ===================================== */

    return (
        <main className="review-reports-page">

            {/* HERO BANNER */}

            <section className="reports-hero">

                {heroRecipe?.image && (
                    <img
                        className="reports-hero-image"
                        src={heroRecipe.image}
                        alt={heroRecipe.name || 'Featured food'}
                    />
                )}

                <div className="reports-hero-overlay"></div>

                <div className="reports-hero-content">

                    <span className="hero-label">
                        {pageContent.heroLabel}
                    </span>

                    <h1>{pageContent.heroTitle}</h1>

                    <p>
                        {pageContent.heroDescription}
                    </p>

                    <span className="hero-line"></span>

                </div>

            </section>

            {/* OVERVIEW */}

            <section className="reports-overview">

                <div className="overview-heading">

                    <span className="section-label">
                        {pageContent.overviewLabel}
                    </span>

                    <h2>{pageContent.overviewTitle}</h2>

                    <p>
                        {pageContent.overviewDescription}
                    </p>

                </div>

                {/* STATISTIC CARDS */}

                <div className="report-statistics">

                    <article className="report-stat-card total-stat">
                        <span>Total Reports</span>
                        <h3>{reports.length}</h3>
                        <p>All reported reviews</p>
                    </article>

                    <article className="report-stat-card pending-stat">
                        <span>Pending</span>
                        <h3>{pendingCount}</h3>
                        <p>Awaiting review</p>
                    </article>

                    <article className="report-stat-card reviewed-stat">
                        <span>Reviewed</span>
                        <h3>{reviewedCount}</h3>
                        <p>Successfully addressed</p>
                    </article>

                    <article className="report-stat-card dismissed-stat">
                        <span>Dismissed</span>
                        <h3>{dismissedCount}</h3>
                        <p>No action required</p>
                    </article>

                </div>

            </section>

            {/* REPORT MANAGEMENT */}

            <section className="reports-moderation">

                <div className="moderation-heading">

                    <div>

                        <span className="section-label">
                            {pageContent.moderationLabel}
                        </span>

                        <h2>Reported Reviews</h2>

                        <p>
                            {pageContent.moderationDescription}
                        </p>

                    </div>

                    <div className="reports-count">
                        {reports.length} Reports
                    </div>

                </div>

                {/* FILTERS AND SEARCH */}

                <div className="report-toolbar">

                    <div className="report-filter-tabs">

                        {filterOptions.map(option => (

                            <button
                                type="button"
                                key={option}
                                className={
                                    filterStatus === option
                                        ? 'filter-tab active'
                                        : 'filter-tab'
                                }
                                onClick={() => setFilterStatus(option)}
                            >
                                {option}
                            </button>

                        ))}

                    </div>

                    <div className="report-search">

                        <span className="search-symbol"></span>

                        <input
                            type="search"
                            placeholder="Search reports..."
                            value={searchTerm}
                            onChange={event =>
                                setSearchTerm(event.target.value)
                            }
                        />

                    </div>

                </div>

                {/* REPORT CARDS */}

                <div className="reports-list">

                    {loading ? (

                        <div className="no-reports">
                            <h3>Loading reports...</h3>
                            <p>Please wait while reports are fetched.</p>
                        </div>

                    ) : error ? (

                        <div className="no-reports">

                            <h3>Unable to load reports</h3>

                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={loadReports}
                            >
                                Try Again
                            </button>

                        </div>

                    ) : filteredReports.length === 0 ? (

                        <div className="no-reports">

                            <h3>No reports found</h3>

                            <p>
                                {searchTerm
                                    ? 'Try changing your search or filter.'
                                    : 'There are no reports in this category.'}
                            </p>

                        </div>

                    ) : (

                        filteredReports.map(report => {

                            const recipe = getRecipe(report);

                            const recipeName =
                                report.recipeName ||
                                recipe?.name ||
                                `Recipe #${report.recipeId}`;

                            const recipeImage = recipe?.image || '';

                            return (

                                <article
                                    className="reported-review-card"
                                    key={report.id}
                                >

                                    {/* RECIPE IMAGE */}

                                    <div className="report-recipe-image">

                                        {recipeImage ? (

                                            <img
                                                src={recipeImage}
                                                alt={recipeName}
                                            />

                                        ) : (

                                            <div className="image-placeholder">
                                                No Image
                                            </div>

                                        )}

                                    </div>

                                    {/* REVIEW INFORMATION */}

                                    <div className="report-details">

                                        <span className="report-eyebrow">
                                            REPORTED RECIPE REVIEW
                                        </span>

                                        <h3>{recipeName}</h3>

                                        <p className="review-author">
                                            Reviewed by:{' '}
                                            <strong>
                                                {report.reviewName}
                                            </strong>
                                        </p>

                                        <blockquote>
                                            “{report.reviewComment ||
                                                'No review comment provided.'}”
                                        </blockquote>

                                        <div className="report-meta">

                                            <span>
                                                Rating: {report.reviewRating} / 5
                                            </span>

                                            <span>
                                                Reported by: {report.reportedBy}
                                            </span>

                                            <span>
                                                {report.date}
                                            </span>

                                        </div>

                                    </div>

                                    {/* STATUS */}

                                    <div className="report-status-area">

                                        <span
                                            className={`report-status ${report.status.toLowerCase()}`}
                                        >
                                            {report.status}
                                        </span>

                                    </div>

                                    {/* REPORT REASON */}

                                    <div className="report-extra">

                                        <div className="report-extra-item">

                                            <span>REPORT REASON</span>

                                            <strong>
                                                {report.reason}
                                            </strong>

                                        </div>

                                        <div className="report-extra-item">

                                            <span>ADDITIONAL DETAILS</span>

                                            <strong>
                                                {report.details ||
                                                    'No additional details provided.'}
                                            </strong>

                                        </div>

                                        <div className="report-extra-item">

                                            <span>REVIEW VISIBILITY</span>

                                            <strong
                                                className={
                                                    report.reviewHidden
                                                        ? 'hidden-text'
                                                        : 'visible-text'
                                                }
                                            >
                                                {report.reviewHidden
                                                    ? 'Hidden'
                                                    : 'Visible'}
                                            </strong>

                                        </div>

                                    </div>

                                    {/* ACTION BUTTONS */}

                                    <div className="report-actions">

                                        {report.status === 'Pending' && (

                                            <>

                                                <button
                                                    type="button"
                                                    className="mark-reviewed-btn"
                                                    disabled={updatingId === report.id}
                                                    onClick={() =>
                                                        updateReportStatusHandler(
                                                            report.id,
                                                            'Reviewed'
                                                        )
                                                    }
                                                >
                                                    Review
                                                </button>

                                                <button
                                                    type="button"
                                                    className="dismiss-report-btn"
                                                    disabled={updatingId === report.id}
                                                    onClick={() =>
                                                        updateReportStatusHandler(
                                                            report.id,
                                                            'Dismissed'
                                                        )
                                                    }
                                                >
                                                    Dismiss
                                                </button>

                                            </>

                                        )}

                                        <button
                                            type="button"
                                            className={
                                                report.reviewHidden
                                                    ? 'restore-review-btn'
                                                    : 'hide-review-btn'
                                            }
                                            disabled={updatingId === report.id}
                                            onClick={() =>
                                                updateReviewVisibility(
                                                    report,
                                                    !report.reviewHidden
                                                )
                                            }
                                        >
                                            {report.reviewHidden
                                                ? 'Restore Review'
                                                : 'Hide Review'}
                                        </button>

                                    </div>

                                </article>

                            );

                        })

                    )}

                </div>

            </section>

            {/* FOOTER */}

            <footer className="reports-footer">

                <span></span>

                <p>
                    {pageContent.footerText}
                </p>

                <span></span>

            </footer>

        </main>
    );
}

export default ReviewReports;
