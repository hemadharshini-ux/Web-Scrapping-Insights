
/* =====================================================
   WEB SCRAPING INSIGHTS
   Complete JavaScript
===================================================== */

let allBooks = [];
let chartInstances = {};

/* -------------------------------
   HELPER FUNCTIONS
-------------------------------- */

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}

function getNumber(value) {
    if (value === null || value === undefined) return 0;

    const number = parseFloat(
        String(value).replace(/[^0-9.-]/g, "")
    );

    return Number.isFinite(number) ? number : 0;
}

function formatPrice(value) {
    return "£" + getNumber(value).toFixed(2);
}

function getRatingNumber(rating) {
    if (typeof rating === "number") return rating;

    const ratings = {
        "One": 1,
        "Two": 2,
        "Three": 3,
        "Four": 4,
        "Five": 5
    };

    return ratings[String(rating).trim()] || getNumber(rating);
}

function getBookTitle(book) {
    return book.Book_Title || book.title || book.name || "Untitled";
}

function getBookPrice(book) {
    return getNumber(book.Price ?? book.price);
}

function getBookRating(book) {
    return getRatingNumber(book.Rating ?? book.rating);
}

function getAvailability(book) {
    return book.Availability || book.availability || "Unknown";
}

/* -------------------------------
   LOAD BOOK DATA
-------------------------------- */

async function loadBooks() {
    try {
        const response = await fetch("/api/books");

        if (!response.ok) {
            throw new Error("Unable to load book data");
        }

        const result = await response.json();

        allBooks = Array.isArray(result)
            ? result
            : (result.books || result.data || []);

        updateDashboard();
        displayBooks(allBooks);
        createDashboardCharts();
        createInsights();

        console.log("Book data loaded:", allBooks.length);

    } catch (error) {
        console.error("Book loading error:", error);
        showMessage("Unable to load book data. Check your Flask server.");
    }
}

/* -------------------------------
   DASHBOARD CARDS
-------------------------------- */

function updateDashboard() {
    const total = allBooks.length;

    const validPrices = allBooks
        .map(getBookPrice)
        .filter(price => price > 0);

    const validRatings = allBooks
        .map(getBookRating)
        .filter(rating => rating > 0);

    const averagePrice = validPrices.length
        ? validPrices.reduce((a, b) => a + b, 0) / validPrices.length
        : 0;

    const averageRating = validRatings.length
        ? validRatings.reduce((a, b) => a + b, 0) / validRatings.length
        : 0;

    const availableBooks = allBooks.filter(book =>
        /in stock|available/i.test(getAvailability(book))
    ).length;

    setText("totalBooks", total);
    setText("averagePrice", formatPrice(averagePrice));
    setText("averageRating", averageRating.toFixed(1) + " / 5");
    setText("availableBooks", availableBooks);
}

/* -------------------------------
   DISPLAY COLLECTED BOOKS
-------------------------------- */

function displayBooks(books) {
    const table = getElement("bookTable");

    if (!table) return;

    table.innerHTML = "";

    if (!books.length) {
        table.innerHTML = `
            <tr>
                <td colspan="5">No book records found.</td>
            </tr>
        `;
        return;
    }

    books.forEach(book => {
        const row = document.createElement("tr");

        const title = getBookTitle(book);
        const price = formatPrice(getBookPrice(book));
        const rating = getBookRating(book);
        const availability = getAvailability(book);

        row.innerHTML = `
            <td>${escapeHTML(title)}</td>
            <td>${price}</td>
            <td>${rating} / 5</td>
            <td>${escapeHTML(availability)}</td>
            <td>
                <a href="${safeURL(book.Book_URL || book.url)}"
                   target="_blank"
                   rel="noopener noreferrer">
                   View Book
                </a>
            </td>
        `;

        table.appendChild(row);
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function safeURL(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:"
            ? escapeHTML(url.href)
            : "#";
    } catch {
        return "#";
    }
}

/* -------------------------------
   CHART CREATION
-------------------------------- */

function createChart(canvasId, type, labels, datasets, options = {}) {
    const canvas = getElement(canvasId);

    if (!canvas || typeof Chart === "undefined") return;

    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }

    chartInstances[canvasId] = new Chart(canvas, {
        type: type,
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true
                }
            },
            ...options
        }
    });
}

/* -------------------------------
   DASHBOARD CHARTS
-------------------------------- */

function createDashboardCharts() {
    const priceGroups = {
        "£0–£20": 0,
        "£20–£40": 0,
        "£40–£60": 0,
        "£60–£80": 0,
        "£80+": 0
    };

    allBooks.forEach(book => {
        const price = getBookPrice(book);

        if (price < 20) priceGroups["£0–£20"]++;
        else if (price < 40) priceGroups["£20–£40"]++;
        else if (price < 60) priceGroups["£40–£60"]++;
        else if (price < 80) priceGroups["£60–£80"]++;
        else priceGroups["£80+"]++;
    });

    createChart(
        "priceChart",
        "bar",
        Object.keys(priceGroups),
        [{
            label: "Number of Books",
            data: Object.values(priceGroups),
            backgroundColor: "#9146d8",
            borderRadius: 7
        }]
    );

    const ratingGroups = [0, 0, 0, 0, 0];

    allBooks.forEach(book => {
        const rating = Math.round(getBookRating(book));

        if (rating >= 1 && rating <= 5) {
            ratingGroups[rating - 1]++;
        }
    });

    createChart(
        "ratingChart",
        "doughnut",
        ["1 Star", "2 Stars", "3 Stars", "4 Stars", "5 Stars"],
        [{
            data: ratingGroups,
            backgroundColor: [
                "#f87171",
                "#fb923c",
                "#facc15",
                "#60a5fa",
                "#a855f7"
            ]
        }]
    );
}

/* -------------------------------
   SEARCH BOOKS
-------------------------------- */

function searchBooks() {
    const input = getElement("searchInput");

    if (!input) return;

    const searchText = input.value.toLowerCase();

    const filteredBooks = allBooks.filter(book =>
        getBookTitle(book).toLowerCase().includes(searchText)
    );

    displayBooks(filteredBooks);
}

/* -------------------------------
   EXPORT CSV
-------------------------------- */

function exportData() {
    if (!allBooks.length) {
        alert("No data available to export.");
        return;
    }

    const headers = [
        "Book_Title",
        "Price",
        "Rating",
        "Availability",
        "Book_URL"
    ];

    const rows = allBooks.map(book => [
        getBookTitle(book),
        getBookPrice(book),
        getBookRating(book),
        getAvailability(book),
        book.Book_URL || book.url || ""
    ]);

    const csv = [
        headers,
        ...rows
    ].map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(",")
    ).join("\n");

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;"
    });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.href = url;
    link.download = "web_scraping_insights_data.csv";
    link.click();

    URL.revokeObjectURL(url);
}

/* -------------------------------
   START WEB SCRAPING
-------------------------------- */

async function startScraping() {
    const button = getElement("scrapeButton");

    try {
        if (button) {
            button.disabled = true;
            button.textContent = "Scraping...";
        }

        const response = await fetch("/run-scraper", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Scraping failed");
        }

        alert(result.message || "Scraping completed successfully!");

        await loadBooks();

    } catch (error) {
        console.error("Scraping error:", error);
        alert("Scraping failed: " + error.message);

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Start Scraping";
        }
    }
}

/* -------------------------------
   DASHBOARD INSIGHTS
-------------------------------- */

function createInsights() {
    if (!allBooks.length) return;

    const prices = allBooks.map(getBookPrice);
    const ratings = allBooks.map(getBookRating);

    const averagePrice = prices.reduce((a, b) => a + b, 0) / prices.length;

    const averageRating = ratings.reduce((a, b) => a + b, 0) / ratings.length;

    const expensiveBook = allBooks.reduce((highest, current) =>
        getBookPrice(current) > getBookPrice(highest)
            ? current
            : highest
    );

    const cheapestBook = allBooks.reduce((lowest, current) =>
        getBookPrice(current) < getBookPrice(lowest)
            ? current
            : lowest
    );

    const available = allBooks.filter(book =>
        /in stock|available/i.test(getAvailability(book))
    ).length;

    setText(
        "priceInsight",
        `Average book price is ${formatPrice(averagePrice)}.`
    );

    setText(
        "ratingInsight",
        `Average customer rating is ${averageRating.toFixed(1)} out of 5.`
    );

    setText(
        "availabilityInsight",
        `${available} books are currently marked as available.`
    );

    setText(
        "expensiveInsight",
        `Most expensive book: ${getBookTitle(expensiveBook)} (${formatPrice(getBookPrice(expensiveBook))}).`
    );

    setText(
        "cheapestInsight",
        `Lowest priced book: ${getBookTitle(cheapestBook)} (${formatPrice(getBookPrice(cheapestBook))}).`
    );
}

/* -------------------------------
   ANALYTICS PAGE
-------------------------------- */

async function loadEDA() {
    if (!getElement("edaTotal")) return;

    try {
        const response = await fetch("/api/eda");

        if (!response.ok) {
            throw new Error("Unable to load analytics");
        }

        const data = await response.json();

        const stats = data.statistics || data;

        setText("edaTotal", stats.total_records ?? allBooks.length);
        setText("medianPrice", formatPrice(stats.median_price ?? 0));
        setText("outlierCount", stats.outlier_count ?? 0);
        setText("duplicateCount", stats.duplicate_count ?? 0);

        setText(
            "datasetColumns",
            "Dataset columns: " + (stats.columns || []).join(", ")
        );

        setText(
            "missingValues",
            "Missing values: " + JSON.stringify(stats.missing_values || {})
        );

        setText(
            "dataQuality",
            stats.data_quality || "Analytics loaded successfully."
        );

        createEDACharts();

    } catch (error) {
        console.error("Analytics error:", error);
        setText("dataQuality", "Unable to load analytics data.");
    }
}

/* -------------------------------
   ANALYTICS CHARTS
-------------------------------- */

function createEDACharts() {
    const prices = allBooks.map(getBookPrice).filter(price => price > 0);

    const ratings = allBooks.map(getBookRating).filter(rating => rating > 0);

    const priceRanges = {
        "£0–£20": 0,
        "£20–£40": 0,
        "£40–£60": 0,
        "£60–£80": 0,
        "£80+": 0
    };

    prices.forEach(price => {
        if (price < 20) priceRanges["£0–£20"]++;
        else if (price < 40) priceRanges["£20–£40"]++;
        else if (price < 60) priceRanges["£40–£60"]++;
        else if (price < 80) priceRanges["£60–£80"]++;
        else priceRanges["£80+"]++;
    });

    createChart(
        "edaPriceChart",
        "bar",
        Object.keys(priceRanges),
        [{
            label: "Books by Price Range",
            data: Object.values(priceRanges),
            backgroundColor: "#9146d8"
        }]
    );

    const ratingCounts = [0, 0, 0, 0, 0];

    ratings.forEach(rating => {
        const rounded = Math.round(rating);

        if (rounded >= 1 && rounded <= 5) {
            ratingCounts[rounded - 1]++;
        }
    });

    createChart(
        "edaRatingChart",
        "bar",
        ["1 Star", "2 Stars", "3 Stars", "4 Stars", "5 Stars"],
        [{
            label: "Rating Distribution",
            data: ratingCounts,
            backgroundColor: "#d946a8"
        }]
    );

    const availabilityCounts = {};

    allBooks.forEach(book => {
        const status = getAvailability(book);
        availabilityCounts[status] =
            (availabilityCounts[status] || 0) + 1;
    });

    createChart(
        "availabilityChart",
        "doughnut",
        Object.keys(availabilityCounts),
        [{
            data: Object.values(availabilityCounts),
            backgroundColor: [
                "#9146d8",
                "#d946a8",
                "#60a5fa",
                "#fbbf24"
            ]
        }]
    );

    const scatterData = allBooks.map(book => ({
        x: getBookPrice(book),
        y: getBookRating(book)
    })).filter(point => point.x > 0 && point.y > 0);

    createChart(
        "scatterChart",
        "scatter",
        [],
        [{
            label: "Price vs Rating",
            data: scatterData,
            backgroundColor: "#9146d8"
        }],
        {
            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Book Price (£)"
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: "Book Rating"
                    },
                    min: 0,
                    max: 5
                }
            }
        }
    );
}

/* -------------------------------
   NOTIFICATION
-------------------------------- */

function showMessage(message) {
    console.log(message);

    const messageElement = getElement("message");

    if (messageElement) {
        messageElement.textContent = message;
    }
}

/* -------------------------------
   CURRENT DATE
-------------------------------- */

function displayCurrentDate() {
    const dateElement = getElement("currentDate");

    if (dateElement) {
        dateElement.textContent =
            new Date().toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
    }
}

/* -------------------------------
   PAGE INITIALIZATION
-------------------------------- */

document.addEventListener("DOMContentLoaded", function () {
    displayCurrentDate();

    loadBooks().then(() => {
        loadEDA();
    });

    const searchInput = getElement("searchInput");

    if (searchInput) {
        searchInput.addEventListener("input", searchBooks);
    }
});

