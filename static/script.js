
/* =========================================
   BOOKINSIGHTS - COMPLETE JAVASCRIPT
========================================= */

let allBooks = [];

const chartInstances = {};


/* =========================================
   COMMON HELPER FUNCTIONS
========================================= */

function getNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : NaN;
}

function formatPrice(value) {
    const number = getNumber(value);
    return Number.isFinite(number) ? "£" + number.toFixed(2) : "N/A";
}

function createChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }

    chartInstances[canvasId] = new Chart(canvas, config);
}


/* =========================================
   LOAD BOOK DATASET
========================================= */

async function loadBooks() {
    try {
        console.log("Loading book dataset...");

        const response = await fetch("/api/books");
        const data = await response.json();

        console.log("Book API response:", data);

        if (!response.ok) {
            throw new Error(data.error || data.message || "Unable to load books.");
        }

        allBooks = data.books || [];

        console.log("Total books loaded:", allBooks.length);

        // Dashboard cards
        const total = document.getElementById("totalBooks");
        if (total) {
            total.textContent = data.total;
        }

        const price = document.getElementById("averagePrice");
        if (price) {
            price.textContent = formatPrice(data.average_price);
        }

        const rating = document.getElementById("averageRating");
        if (rating) {
            rating.textContent =
                Number(data.average_rating).toFixed(1) + " / 5";
        }

        const available = document.getElementById("availableBooks");
        if (available) {
            available.textContent = data.available;
        }

        // Other page features
        displayBooks(allBooks);
        createPriceChart(allBooks);
        createRatingChart(allBooks);
        createInsights(allBooks);

    } catch (error) {
        console.error("Book loading error:", error);
    }
}


/* =========================================
   DISPLAY COLLECTED BOOKS
========================================= */

function displayBooks(books) {
    const table = document.getElementById("bookTable");

    if (!table) {
        return;
    }

    table.innerHTML = "";

    if (!books || books.length === 0) {
        table.innerHTML =
            '<tr><td colspan="5">No book records found.</td></tr>';
        return;
    }

    books.forEach(book => {
        const row = document.createElement("tr");

        const values = [
            book.Book_Title || "Unknown",
            formatPrice(book.Price),
            (book.Rating ?? "N/A") + " / 5",
            book.Availability || "Unknown"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const urlCell = document.createElement("td");

        if (book.Book_URL) {
            const link = document.createElement("a");

            link.href = book.Book_URL;
            link.textContent = "View Book";
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            urlCell.appendChild(link);
        } else {
            urlCell.textContent = "Not available";
        }

        row.appendChild(urlCell);
        table.appendChild(row);
    });
}


/* =========================================
   DASHBOARD PRICE DISTRIBUTION CHART
========================================= */

function createPriceChart(books) {
    const prices = books
        .map(book => getNumber(book.Price))
        .filter(Number.isFinite);

    const ranges = [
        { label: "£0-10", min: 0, max: 10 },
        { label: "£10-20", min: 10, max: 20 },
        { label: "£20-30", min: 20, max: 30 },
        { label: "£30-40", min: 30, max: 40 },
        { label: "£40-50", min: 40, max: 50 },
        { label: "£50-60", min: 50, max: 60 },
        { label: "£60+", min: 60, max: Infinity }
    ];

    const counts = ranges.map(range =>
        prices.filter(price =>
            price >= range.min && price < range.max
        ).length
    );

    createChart("priceChart", {
        type: "bar",
        data: {
            labels: ranges.map(range => range.label),
            datasets: [{
                label: "Number of Books",
                data: counts,
                backgroundColor: "#9253c9",
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Number of Books"
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: "Price Range"
                    }
                }
            }
        }
    });
}


/* =========================================
   DASHBOARD RATING DISTRIBUTION CHART
========================================= */

function createRatingChart(books) {
    const labels = [
        "1 Star",
        "2 Stars",
        "3 Stars",
        "4 Stars",
        "5 Stars"
    ];

    const counts = [1, 2, 3, 4, 5].map(value =>
        books.filter(book =>
            getNumber(book.Rating) === value
        ).length
    );

    createChart("ratingChart", {
        type: "doughnut",
        data: {
            labels: labels,
            datasets: [{
                data: counts,
                backgroundColor: [
                    "#fca5a5",
                    "#fdba74",
                    "#facc15",
                    "#c084fc",
                    "#ec4899"
                ],
                borderWidth: 2,
                borderColor: "#ffffff"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}


/* =========================================
   AUTOMATIC BOOK INSIGHTS
========================================= */

function createInsights(books) {
    if (!books || books.length === 0) {
        return;
    }

    const prices = books
        .map(book => getNumber(book.Price))
        .filter(Number.isFinite);

    const ratings = books
        .map(book => getNumber(book.Rating))
        .filter(Number.isFinite);

    const averagePrice = prices.length
        ? prices.reduce((a, b) => a + b, 0) / prices.length
        : 0;

    const averageRating = ratings.length
        ? ratings.reduce((a, b) => a + b, 0) / ratings.length
        : 0;

    const validBooks = books.filter(book =>
        Number.isFinite(getNumber(book.Price))
    );

    const cheapest = validBooks.length
        ? validBooks.reduce((a, b) =>
            getNumber(a.Price) < getNumber(b.Price) ? a : b
        )
        : null;

    const expensive = validBooks.length
        ? validBooks.reduce((a, b) =>
            getNumber(a.Price) > getNumber(b.Price) ? a : b
        )
        : null;

    const available = books.filter(book =>
        String(book.Availability || "")
            .toLowerCase()
            .includes("in stock")
    ).length;

    const priceInsight = document.getElementById("priceInsight");

    if (priceInsight) {
        priceInsight.textContent =
            `Average book price is £${averagePrice.toFixed(2)}. ` +
            (cheapest
                ? `The lowest-priced book is "${cheapest.Book_Title}" at ${formatPrice(cheapest.Price)}.`
                : "");
    }

    const ratingInsight = document.getElementById("ratingInsight");

    if (ratingInsight) {
        ratingInsight.textContent =
            `The average book rating is ${averageRating.toFixed(2)} out of 5.`;
    }

    const availabilityInsight =
        document.getElementById("availabilityInsight");

    if (availabilityInsight) {
        availabilityInsight.textContent =
            `${available} out of ${books.length} books are marked as in stock.`;
    }

    const expensiveInsight =
        document.getElementById("expensiveInsight");

    if (expensiveInsight) {
        expensiveInsight.textContent = expensive
            ? `The highest-priced book is "${expensive.Book_Title}" at ${formatPrice(expensive.Price)}.`
            : "No price information available.";
    }
}


/* =========================================
   SEARCH BOOKS
========================================= */

function searchBooks() {
    const input = document.getElementById("searchInput");

    if (!input) {
        return;
    }

    const filter = input.value.toLowerCase().trim();

    const filteredBooks = allBooks.filter(book =>
        String(book.Book_Title || "")
            .toLowerCase()
            .includes(filter)
    );

    displayBooks(filteredBooks);
}


/* =========================================
   EXPORT DATA TO CSV
========================================= */

function exportData() {
    if (!allBooks.length) {
        alert("No book data available.");
        return;
    }

    const headers = [
        "Book_Title",
        "Price",
        "Rating",
        "Availability",
        "Book_URL"
    ];

    const csvRows = [
        headers.join(","),
        ...allBooks.map(book =>
            headers.map(header =>
                '"' + String(book[header] ?? "").replace(/"/g, '""') + '"'
            ).join(",")
        )
    ];

    const csv = csvRows.join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "books_data.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}


/* =========================================
   RUN WEB SCRAPER
========================================= */

async function startScraping() {
    const button = document.getElementById("scrapeBtn");
    const message = document.getElementById("scrapeMessage");

    if (button) {
        button.disabled = true;
    }

    if (message) {
        message.textContent = "Scraping books. Please wait...";
    }

    try {
        const response = await fetch("/run-scraper", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Scraping failed.");
        }

        if (message) {
            message.textContent = result.message;
        }

        await loadBooks();
        await loadEDA();

    } catch (error) {
        console.error("Scraper error:", error);

        if (message) {
            message.textContent = error.message;
        }
    } finally {
        if (button) {
            button.disabled = false;
        }
    }
}


/* =========================================
   ANALYTICS - LOAD EDA DATA
========================================= */

async function loadEDA() {
    const totalElement = document.getElementById("edaTotal");

    // Only run on the Analytics page
    if (!totalElement) {
        return;
    }

    try {
        console.log("Loading analytics...");

        const response = await fetch("/api/eda");
        const data = await response.json();

        console.log("Analytics API response:", data);

        if (!response.ok) {
            throw new Error(data.error || "Unable to load analytics.");
        }

        const stats = data.statistics || {};

        totalElement.textContent = stats.count ?? 0;

        const median = document.getElementById("medianPrice");
        if (median) {
            median.textContent = formatPrice(stats.median_price);
        }

        const outliers = document.getElementById("outlierCount");
        if (outliers) {
            outliers.textContent = data.outlier_count ?? 0;
        }

        const duplicates = document.getElementById("duplicateCount");
        if (duplicates) {
            duplicates.textContent = data.duplicate_rows ?? 0;
        }

        // Dataset columns
        const columns = document.getElementById("datasetColumns");
        if (columns) {
            columns.textContent =
                "Dataset columns: " + (data.columns || []).join(", ");
        }

        // Missing values
        const missing = document.getElementById("missingValues");
        if (missing) {
            missing.textContent =
                "Total missing values: " + (data.missing_values ?? 0);
        }

        // Data quality
        const quality = document.getElementById("dataQuality");

        if (quality) {
            quality.textContent =
                `Duplicate rows: ${data.duplicate_rows ?? 0} | ` +
                `Outliers: ${data.outlier_count ?? 0}`;
        }

        // Statistics table
        const statisticsTable =
            document.getElementById("statisticsTable");

        if (statisticsTable) {
            const rows = [
                ["Count", stats.count, "-"],
                ["Average", formatPrice(stats.average_price), stats.average_rating],
                ["Median", formatPrice(stats.median_price), stats.median_rating],
                ["Minimum", formatPrice(stats.minimum_price), "-"],
                ["Maximum", formatPrice(stats.maximum_price), "-"],
                ["Standard Deviation", formatPrice(stats.price_std), "-"]
            ];

            statisticsTable.innerHTML = "";

            rows.forEach(rowData => {
                const row = document.createElement("tr");

                rowData.forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value ?? "-";
                    row.appendChild(cell);
                });

                statisticsTable.appendChild(row);
            });
        }

        createEDACharts(data);

    } catch (error) {
        console.error("Analytics loading error:", error);

        const quality = document.getElementById("dataQuality");

        if (quality) {
            quality.textContent = "Error loading analytics: " + error.message;
        }
    }
}


/* =========================================
   ANALYTICS CHARTS
========================================= */

function createEDACharts(data) {

    // Price Distribution
    createChart("edaPriceChart", {
        type: "bar",
        data: {
            labels: data.price_labels || [],
            datasets: [{
                label: "Number of Books",
                data: data.price_distribution || [],
                backgroundColor: "#9253c9",
                borderRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });


    // Rating Distribution
    createChart("edaRatingChart", {
        type: "bar",
        data: {
            labels: data.rating_labels || [],
            datasets: [{
                label: "Number of Books",
                data: data.rating_distribution || [],
                backgroundColor: [
                    "#fca5a5",
                    "#fdba74",
                    "#facc15",
                    "#c084fc",
                    "#ec4899"
                ],
                borderRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });


    // Book Availability
    const availability = data.availability || {};

    createChart("availabilityChart", {
        type: "bar",
        data: {
            labels: ["In Stock", "Out of Stock"],
            datasets: [{
                label: "Number of Books",
                data: [
                    availability["In Stock"] || 0,
                    availability["Out of Stock"] || 0
                ],
                backgroundColor: ["#a855f7", "#ec4899"],
                borderRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });


    // Price vs Rating Scatter Plot
    const scatterPoints = (data.scatter || [])
        .map(item => ({
            x: getNumber(item.price),
            y: getNumber(item.rating)
        }))
        .filter(item =>
            Number.isFinite(item.x) &&
            Number.isFinite(item.y)
        );

    createChart("scatterChart", {
        type: "scatter",
        data: {
            datasets: [{
                label: "Books",
                data: scatterPoints,
                backgroundColor: "#a855f7",
                pointRadius: 4,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true }
            },
            scales: {
                x: {
                    type: "linear",
                    title: {
                        display: true,
                        text: "Book Price (£)"
                    }
                },
                y: {
                    min: 0,
                    max: 5,
                    ticks: {
                        stepSize: 1
                    },
                    title: {
                        display: true,
                        text: "Book Rating"
                    }
                }
            }
        }
    });
}


/* =========================================
   CURRENT DATE
========================================= */

function displayCurrentDate() {
    const dateElement = document.getElementById("currentDate");

    if (dateElement) {
        dateElement.textContent =
            new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
    }
}


/* =========================================
   PAGE INITIALIZATION
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    console.log("BookInsights JavaScript loaded successfully.");

    displayCurrentDate();

    // Load book dataset
    loadBooks();

    // Load analytics only on Analytics page
    loadEDA();

});
