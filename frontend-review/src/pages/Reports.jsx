
import './Reports.css';
import { useState, useEffect } from 'react';

import {
    getReports,
    resolveReport,
    getAdminAnalytics
} from '../services/portalApi';

import reportsHeroImage from '../assets/reports-hero.png';

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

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
    const total = items.reduce(
        (sum, item) => sum + Number(item.count || 0),
        0
    );

    if (!total) {
        return 'conic-gradient(#eee8e2 0deg 360deg)';
    }

    let angle = 0;

    const segments = items.map((item, index) => {
        const nextAngle =
            angle + (Number(item.count || 0) / total) * 360;

        const segment =
            `${colors[index % colors.length]} ${angle}deg ${nextAngle}deg`;

        angle = nextAngle;
        return segment;
    });

    return `conic-gradient(${segments.join(', ')})`;
}

function Reports() {
    // LIVE ANALYTICS DATA
    const [reportData, setReportData] = useState({
        totalUsers: 0,
        activeUsers: 0,
        inactiveUsers: 0,
        totalRecipes: 0,
        totalReviews: 0,
        averageRating: 0,
        approved: 0,
        pending: 0,
        rejected: 0,
        featuredRecipes: 0
    });

    const [categoryData, setCategoryData] = useState([]);
    const [activities, setActivities] = useState([]);

    const [analyticsLoading, setAnalyticsLoading] = useState(true);
    const [analyticsError, setAnalyticsError] = useState('');

    // CONTENT REPORTS
    const [contentReports, setContentReports] = useState([]);
    const [reportsLoading, setReportsLoading] = useState(true);
    const [reportsError, setReportsError] = useState('');
    const [resolvingId, setResolvingId] = useState(null);

    // DATE FILTER
    const [dateFilter, setDateFilter] = useState('all');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // LOAD DATA
    useEffect(() => {
        loadAnalytics();
        loadContentReports();
    }, []);

    // LOAD ADMIN ANALYTICS
    async function loadAnalytics() {
        try {
            setAnalyticsLoading(true);
            setAnalyticsError('');

            const data = await getAdminAnalytics();

            setReportData(data?.reportData || {
                totalUsers: 0,
                activeUsers: 0,
                inactiveUsers: 0,
                totalRecipes: 0,
                totalReviews: 0,
                averageRating: 0,
                approved: 0,
                pending: 0,
                rejected: 0,
                featuredRecipes: 0
            });

            setCategoryData(
                Array.isArray(data?.categoryData)
                    ? data.categoryData
                    : []
            );

            setActivities(
                Array.isArray(data?.activities)
                    ? data.activities
                    : []
            );
        } catch (error) {
            setAnalyticsError(
                error.message || 'Failed to load analytics'
            );
        } finally {
            setAnalyticsLoading(false);
        }
    }

    // LOAD CONTENT REPORTS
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

    // CHART DATA
    const totalStatuses =
        Number(reportData.approved || 0) +
        Number(reportData.pending || 0) +
        Number(reportData.rejected || 0);

    const moderationData = [
        { title: 'Approved', count: Number(reportData.approved || 0) },
        { title: 'Pending', count: Number(reportData.pending || 0) },
        { title: 'Rejected', count: Number(reportData.rejected || 0) }
    ];

    const categoryTotal = categoryData.reduce(
        (sum, category) => sum + Number(category.count || 0),
        0
    );

    // HELPER FUNCTIONS
    function calculatePercentage(count, total) {
        return total
            ? Math.round((count / total) * 100)
            : 0;
    }

    function formatDate(date) {
        if (!date) return 'N/A';

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return 'N/A';
        }

        return parsedDate.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }

    // ACTIVITY DATE FILTERING
    const filteredActivities = activities.filter((item) => {
        const activityDate = item.date;

        if (!activityDate) return dateFilter === 'all';

        if (dateFilter === 'all') return true;

        if (dateFilter === 'custom') {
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

    // CONTENT REPORT HELPERS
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

    // EXPORT DATE
    function getExportDate() {
        return new Date().toLocaleString('en-IN');
    }

    // EXCEL EXPORT
    function exportExcel() {
        try {
            const workbook = XLSX.utils.book_new();

            // OVERVIEW SHEET
            const overviewRows = [
                ['Recipe Portal - Reports & Analytics'],
                ['Generated On', getExportDate()],
                [],
                ['Metric', 'Value'],
                ['Total Users', reportData.totalUsers],
                ['Active Users', reportData.activeUsers],
                ['Inactive Users', reportData.inactiveUsers],
                ['Total Recipes', reportData.totalRecipes],
                ['Total Reviews', reportData.totalReviews],
                ['Average Rating', reportData.averageRating],
                ['Featured Recipes', reportData.featuredRecipes],
                ['Total Moderation Submissions', totalStatuses]
            ];

            const overviewSheet = XLSX.utils.aoa_to_sheet(overviewRows);
            overviewSheet['!cols'] = [
                { wch: 34 },
                { wch: 22 }
            ];

            XLSX.utils.book_append_sheet(
                workbook,
                overviewSheet,
                'Overview'
            );

            // MODERATION SHEET
            const moderationRows = [
                ['Status', 'Count', 'Percentage']
            ];

            moderationData.forEach((item) => {
                moderationRows.push([
                    item.title,
                    item.count,
                    `${calculatePercentage(item.count, totalStatuses)}%`
                ]);
            });

            const moderationSheet =
                XLSX.utils.aoa_to_sheet(moderationRows);

            moderationSheet['!cols'] = [
                { wch: 20 },
                { wch: 15 },
                { wch: 18 }
            ];

            XLSX.utils.book_append_sheet(
                workbook,
                moderationSheet,
                'Moderation'
            );

            // CATEGORIES SHEET
            const categoryRows = [
                ['Category', 'Recipe Count', 'Percentage']
            ];

            categoryData.forEach((category) => {
                categoryRows.push([
                    category.name,
                    Number(category.count || 0),
                    `${calculatePercentage(category.count, categoryTotal)}%`
                ]);
            });

            const categorySheet =
                XLSX.utils.aoa_to_sheet(categoryRows);

            categorySheet['!cols'] = [
                { wch: 25 },
                { wch: 18 },
                { wch: 18 }
            ];

            XLSX.utils.book_append_sheet(
                workbook,
                categorySheet,
                'Categories'
            );

            // RECENT ACTIVITY SHEET
            const activityRows = [
                ['Activity', 'User', 'Date', 'Details']
            ];

            filteredActivities.forEach((item) => {
                activityRows.push([
                    item.activity || 'N/A',
                    item.user || 'N/A',
                    formatDate(item.date),
                    item.details || 'N/A'
                ]);
            });

            const activitySheet =
                XLSX.utils.aoa_to_sheet(activityRows);

            activitySheet['!cols'] = [
                { wch: 28 },
                { wch: 22 },
                { wch: 18 },
                { wch: 45 }
            ];

            XLSX.utils.book_append_sheet(
                workbook,
                activitySheet,
                'Recent Activity'
            );

            // CONTENT REPORTS SHEET
            const contentReportRows = [
                [
                    'Report ID',
                    'Type',
                    'Reported Item',
                    'Reporter ID',
                    'Reason',
                    'Date',
                    'Status'
                ]
            ];

            contentReports.forEach((report) => {
                contentReportRows.push([
                    report.id,
                    getReportType(report),
                    getReportedItem(report),
                    report.reporter_id ?? 'N/A',
                    report.reason || 'N/A',
                    formatDate(report.created_at),
                    report.status || 'N/A'
                ]);
            });

            const contentReportSheet =
                XLSX.utils.aoa_to_sheet(contentReportRows);

            contentReportSheet['!cols'] = [
                { wch: 13 },
                { wch: 20 },
                { wch: 22 },
                { wch: 16 },
                { wch: 25 },
                { wch: 18 },
                { wch: 18 }
            ];

            XLSX.utils.book_append_sheet(
                workbook,
                contentReportSheet,
                'Content Reports'
            );

            XLSX.writeFile(
                workbook,
                'Recipe_Portal_Reports_Analytics.xlsx'
            );
        } catch (error) {
            console.error('Excel export failed:', error);
            window.alert('Unable to export Excel file. Please try again.');
        }
    }

    // PDF EXPORT
    function exportPDF() {
        try {
            const doc = new jsPDF({
                orientation: 'landscape',
                unit: 'mm',
                format: 'a4'
            });

            const pageWidth = doc.internal.pageSize.getWidth();

            // PDF TITLE
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(20);
            doc.setTextColor(91, 48, 29);

            doc.text(
                'Recipe Portal - Reports & Analytics',
                14,
                18
            );

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(110, 100, 90);

            doc.text(
                `Generated On: ${getExportDate()}`,
                14,
                25
            );

            // OVERVIEW TABLE
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(13);
            doc.setTextColor(91, 48, 29);

            doc.text('Portal Performance Overview', 14, 36);

            autoTable(doc, {
                startY: 41,
                head: [['Metric', 'Value']],
                body: [
                    ['Total Users', reportData.totalUsers],
                    ['Active Users', reportData.activeUsers],
                    ['Inactive Users', reportData.inactiveUsers],
                    ['Total Recipes', reportData.totalRecipes],
                    ['Total Reviews', reportData.totalReviews],
                    ['Average Rating', `${reportData.averageRating}/5`],
                    ['Featured Recipes', reportData.featuredRecipes]
                ],
                theme: 'grid',
                headStyles: {
                    fillColor: [91, 48, 29],
                    textColor: [255, 255, 255]
                },
                styles: {
                    fontSize: 9,
                    cellPadding: 3
                },
                margin: { left: 14, right: 14 }
            });

            // MODERATION TABLE
            let currentY = doc.lastAutoTable.finalY + 12;

            doc.setFontSize(13);
            doc.setTextColor(91, 48, 29);
            doc.text('Recipe Moderation Statistics', 14, currentY);

            autoTable(doc, {
                startY: currentY + 5,
                head: [['Status', 'Count', 'Percentage']],
                body: moderationData.map((item) => [
                    item.title,
                    item.count,
                    `${calculatePercentage(item.count, totalStatuses)}%`
                ]),
                theme: 'grid',
                headStyles: {
                    fillColor: [91, 48, 29],
                    textColor: [255, 255, 255]
                },
                styles: {
                    fontSize: 9,
                    cellPadding: 3
                },
                margin: { left: 14, right: 14 }
            });

            // CATEGORY TABLE
            currentY = doc.lastAutoTable.finalY + 12;

            doc.setFontSize(13);
            doc.setTextColor(91, 48, 29);
            doc.text('Recipes by Category', 14, currentY);

            autoTable(doc, {
                startY: currentY + 5,
                head: [['Category', 'Recipe Count', 'Percentage']],
                body: categoryData.map((category) => [
                    category.name,
                    Number(category.count || 0),
                    `${calculatePercentage(category.count, categoryTotal)}%`
                ]),
                theme: 'grid',
                headStyles: {
                    fillColor: [91, 48, 29],
                    textColor: [255, 255, 255]
                },
                styles: {
                    fontSize: 9,
                    cellPadding: 3
                },
                margin: { left: 14, right: 14 }
            });

            // RECENT ACTIVITY TABLE
            doc.addPage();

            doc.setFontSize(15);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(91, 48, 29);
            doc.text('Recent Portal Activity', 14, 18);

            autoTable(doc, {
                startY: 24,
                head: [['Activity', 'User', 'Date', 'Details']],
                body: filteredActivities.map((item) => [
                    item.activity || 'N/A',
                    item.user || 'N/A',
                    formatDate(item.date),
                    item.details || 'N/A'
                ]),
                theme: 'grid',
                headStyles: {
                    fillColor: [91, 48, 29],
                    textColor: [255, 255, 255]
                },
                styles: {
                    fontSize: 8,
                    cellPadding: 3,
                    overflow: 'linebreak'
                },
                columnStyles: {
                    0: { cellWidth: 48 },
                    1: { cellWidth: 40 },
                    2: { cellWidth: 30 },
                    3: { cellWidth: 'auto' }
                },
                margin: { left: 14, right: 14 }
            });

            // CONTENT REPORTS TABLE
            doc.addPage();

            doc.setFontSize(15);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(91, 48, 29);
            doc.text('Content Reports', 14, 18);

            autoTable(doc, {
                startY: 24,
                head: [[
                    'ID',
                    'Type',
                    'Reported Item',
                    'Reporter',
                    'Reason',
                    'Date',
                    'Status'
                ]],
                body: contentReports.map((report) => [
                    report.id,
                    getReportType(report),
                    getReportedItem(report),
                    report.reporter_id ?? 'N/A',
                    report.reason || 'N/A',
                    formatDate(report.created_at),
                    report.status || 'N/A'
                ]),
                theme: 'grid',
                headStyles: {
                    fillColor: [91, 48, 29],
                    textColor: [255, 255, 255]
                },
                styles: {
                    fontSize: 8,
                    cellPadding: 3,
                    overflow: 'linebreak'
                },
                margin: { left: 14, right: 14 }
            });

            // PAGE NUMBERS
            const pageCount = doc.internal.getNumberOfPages();

            for (let page = 1; page <= pageCount; page++) {
                doc.setPage(page);

                doc.setFontSize(8);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(120, 110, 100);

                doc.text(
                    `Recipe Portal | Page ${page} of ${pageCount}`,
                    pageWidth - 14,
                    doc.internal.pageSize.getHeight() - 8,
                    { align: 'right' }
                );
            }

            doc.save('Recipe_Portal_Reports_Analytics.pdf');
        } catch (error) {
            console.error('PDF export failed:', error);
            window.alert('Unable to export PDF file. Please try again.');
        }
    }

    // SUMMARY CARDS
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
            subtitle: 'Deleted accounts',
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
            subtitle: 'Active community reviews',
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

    const exportDisabled =
        analyticsLoading || reportsLoading ||
        Boolean(analyticsError) || Boolean(reportsError);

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

            {/* EXPORT ACTIONS */}
            <section className="reports-export-actions">
                <button
                    type="button"
                    className="reports-export-btn reports-export-excel"
                    onClick={exportExcel}
                    disabled={exportDisabled}
                >
                    Export Excel
                </button>

                <button
                    type="button"
                    className="reports-export-btn reports-export-pdf"
                    onClick={exportPDF}
                    disabled={exportDisabled}
                >
                    Export PDF
                </button>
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

                {analyticsLoading && (
                    <p className="admin-empty">
                        Loading analytics...
                    </p>
                )}

                {analyticsError && (
                    <p className="admin-empty">
                        {analyticsError}
                    </p>
                )}

                {!analyticsLoading && !analyticsError && (
                    <div className="report-summary">
                        {summaryCards.map((card, index) => (
                            <article
                                className="report-card"
                                key={card.title}
                            >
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
                )}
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

                    {analyticsLoading ? (
                        <p className="admin-empty">
                            Loading moderation statistics...
                        </p>
                    ) : (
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
                                    <div
                                        className="pie-legend-item"
                                        key={item.title}
                                    >
                                        <div className="pie-legend-left">
                                            <span
                                                className="pie-legend-dot"
                                                style={{
                                                    backgroundColor:
                                                        moderationColors[index]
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
                    )}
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

                    {analyticsLoading ? (
                        <p className="admin-empty">
                            Loading category statistics...
                        </p>
                    ) : (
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
                                                    backgroundColor:
                                                        categoryColors[
                                                            index % categoryColors.length
                                                        ]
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

                                {categoryData.length === 0 && (
                                    <p className="admin-empty">
                                        No category data available.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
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
                                    <th>User</th>
                                    <th>Date</th>
                                    <th>Details</th>
                                </tr>
                            </thead>

                            <tbody>
                                {!analyticsLoading && !analyticsError &&
                                    filteredActivities.map((item) => (
                                        <tr key={item.id}>
                                            <td className="activity-name">
                                                {item.activity}
                                            </td>

                                            <td>{item.user}</td>
                                            <td>{formatDate(item.date)}</td>

                                            <td>
                                                {item.details || 'N/A'}
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>

                        {analyticsLoading && (
                            <p className="admin-empty">
                                Loading recent activities...
                            </p>
                        )}

                        {!analyticsLoading &&
                            !analyticsError &&
                            filteredActivities.length === 0 && (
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
                                    {contentReports.map((report) => {
                                        const status =
                                            report.status?.toLowerCase();

                                        return (
                                            <tr key={report.id}>
                                                <td>#{report.id}</td>

                                                <td>{getReportType(report)}</td>

                                                <td>{getReportedItem(report)}</td>

                                                <td>User {report.reporter_id}</td>

                                                <td>{report.reason}</td>

                                                <td>
                                                    {formatDate(report.created_at)}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`admin-status ${status || ''}`}
                                                    >
                                                        {report.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    {status === 'resolved' ? (
                                                        <span className="resolved-label">
                                                            Resolved
                                                        </span>
                                                    ) : status === 'dismissed' ? (
                                                        <span className="resolved-label">
                                                            Dismissed
                                                        </span>
                                                    ) : (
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
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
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

                <p>
                    Insights that help your recipe community grow
                </p>

                <span></span>
            </div>
        </main>
    );
}

export default Reports;
