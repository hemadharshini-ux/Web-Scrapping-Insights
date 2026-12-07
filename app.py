
from flask import Flask, render_template, jsonify
from scraper import scrape_books
import pandas as pd
import os

app = Flask(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

# Support both your existing root CSV and the data folder CSV
ROOT_CSV = os.path.join(BASE_DIR, "books_data.csv")
DATA_CSV = os.path.join(DATA_DIR, "books_data.csv")

REQUIRED_COLUMNS = [
    "Book_Title",
    "Price",
    "Rating",
    "Availability",
    "Book_URL"
]

RATING_MAP = {
    "one": 1,
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5
}


# =====================================
# DATASET LOCATION
# =====================================

def get_csv_file():
    if os.path.exists(DATA_CSV):
        return DATA_CSV

    if os.path.exists(ROOT_CSV):
        return ROOT_CSV

    return DATA_CSV


# =====================================
# LOAD DATASET
# =====================================

def load_data():
    csv_file = get_csv_file()

    if not os.path.exists(csv_file):
        return pd.DataFrame(columns=REQUIRED_COLUMNS)

    df = pd.read_csv(csv_file)

    missing = [
        col for col in REQUIRED_COLUMNS
        if col not in df.columns
    ]

    if missing:
        raise ValueError(
            "Missing CSV columns: " + ", ".join(missing)
        )

    return df


# =====================================
# DATA CLEANING HELPERS
# =====================================

def numeric_prices(df):
    return pd.to_numeric(
        df["Price"].astype(str).str.replace(
            r"[^0-9.-]", "", regex=True
        ),
        errors="coerce"
    )


def numeric_ratings(df):
    ratings = df["Rating"].astype(str).str.strip()

    converted = ratings.str.lower().map(RATING_MAP)

    numeric = pd.to_numeric(ratings, errors="coerce")

    return converted.fillna(numeric)


def json_safe_dataframe(df):
    return df.astype(object).where(pd.notna(df), None)


# =====================================
# WEBSITE PAGES
# =====================================

@app.route("/")
def home():
    return render_template("index.html")


@app.route("/scraper")
def scraper_page():
    return render_template("scraper.html")


@app.route("/collected-data")
def collected_data():
    return render_template("collected_data.html")


@app.route("/analytics")
def analytics():
    return render_template("analytics.html")


@app.route("/insights")
def insights():
    return render_template("insights.html")


# =====================================
# BOOK DATA API
# =====================================

@app.route("/api/books")
def get_books():
    try:
        df = load_data()

        if df.empty:
            return jsonify({
                "success": False,
                "message": "Dataset is empty or missing.",
                "total": 0,
                "books": []
            }), 200

        prices = numeric_prices(df)
        ratings = numeric_ratings(df)

        availability = (
            df["Availability"]
            .fillna("")
            .astype(str)
        )

        available = availability.str.contains(
            "in stock",
            case=False,
            na=False
        ).sum()

        clean_df = json_safe_dataframe(df)

        return jsonify({
            "success": True,
            "total": int(len(df)),
            "average_price": round(float(prices.mean()), 2)
            if prices.notna().any() else 0,
            "average_rating": round(float(ratings.mean()), 2)
            if ratings.notna().any() else 0,
            "available": int(available),
            "books": clean_df.to_dict(orient="records")
        })

    except Exception as error:
        app.logger.exception("Book API error")

        return jsonify({
            "success": False,
            "error": str(error),
            "books": []
        }), 500


# =====================================
# RUN WEB SCRAPER
# =====================================

@app.route("/run-scraper", methods=["POST"])
def run_scraper():
    try:
        os.makedirs(DATA_DIR, exist_ok=True)

        result = scrape_books()

        # If scraper returns a DataFrame, save it
        if isinstance(result, pd.DataFrame):

            if result.empty:
                raise ValueError(
                    "The scraper collected no books."
                )

            missing = [
                col for col in REQUIRED_COLUMNS
                if col not in result.columns
            ]

            if missing:
                raise ValueError(
                    "Scraper output is missing columns: "
                    + ", ".join(missing)
                )

            result.to_csv(get_csv_file(), index=False)

        df = load_data()

        if df.empty:
            raise ValueError(
                "No books were saved. Check scraper.py and its CSV path."
            )

        return jsonify({
            "success": True,
            "message": (
                f"Successfully collected {len(df)} books!"
            ),
            "total": int(len(df))
        })

    except Exception as error:
        app.logger.exception("Scraper error")

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500


# =====================================
# ANALYTICS API
# =====================================

@app.route("/api/eda")
def get_eda():
    try:
        df = load_data()

        if df.empty:
            return jsonify({
                "success": False,
                "error": "Dataset is empty or missing."
            }), 200

        prices = numeric_prices(df).dropna()
        ratings = numeric_ratings(df).dropna()

        # ---------------------------------
        # PRICE DISTRIBUTION
        # ---------------------------------

        price_labels = [
            "£0-10",
            "£10-20",
            "£20-30",
            "£30-40",
            "£40-50",
            "£50-60",
            "£60+"
        ]

        price_groups = pd.cut(
            prices,
            bins=[
                0, 10, 20, 30, 40, 50, 60,
                float("inf")
            ],
            labels=price_labels,
            right=False
        )

        price_distribution = (
            price_groups.value_counts(sort=False)
            .reindex(price_labels, fill_value=0)
            .astype(int)
            .tolist()
        )

        # ---------------------------------
        # RATING DISTRIBUTION
        # ---------------------------------

        rating_labels = [
            "1 Star",
            "2 Stars",
            "3 Stars",
            "4 Stars",
            "5 Stars"
        ]

        rating_distribution = [
            int((ratings == value).sum())
            for value in range(1, 6)
        ]

        # ---------------------------------
        # AVAILABILITY
        # ---------------------------------

        availability = (
            df["Availability"]
            .fillna("")
            .astype(str)
        )

        in_stock = availability.str.contains(
            "in stock",
            case=False,
            na=False
        )

        out_stock = availability.str.contains(
            "out of stock",
            case=False,
            na=False
        )

        availability_data = {
            "In Stock": int(in_stock.sum()),
            "Out of Stock": int(out_stock.sum())
        }

        # ---------------------------------
        # OUTLIERS
        # ---------------------------------

        if len(prices) > 0:
            q1 = float(prices.quantile(0.25))
            q3 = float(prices.quantile(0.75))

            iqr = q3 - q1

            lower_limit = q1 - 1.5 * iqr
            upper_limit = q3 + 1.5 * iqr

            outliers = prices[
                (prices < lower_limit) |
                (prices > upper_limit)
            ]

        else:
            lower_limit = 0
            upper_limit = 0
            outliers = pd.Series(dtype=float)

        # ---------------------------------
        # DATA QUALITY
        # ---------------------------------

        missing_values = int(
            df[REQUIRED_COLUMNS].isna().sum().sum()
        )

        missing_by_column = {
            col: int(df[col].isna().sum())
            for col in REQUIRED_COLUMNS
        }

        duplicate_rows = int(df.duplicated().sum())

        data_quality = (
            "Good"
            if missing_values == 0 and duplicate_rows == 0
            else "Needs cleaning"
        )

        # ---------------------------------
        # STATISTICS
        # ---------------------------------

        statistics = {
            "count": int(len(df)),
            "total_records": int(len(df)),

            "average_price": round(
                float(prices.mean()), 2
            ) if len(prices) else 0,

            "median_price": round(
                float(prices.median()), 2
            ) if len(prices) else 0,

            "minimum_price": round(
                float(prices.min()), 2
            ) if len(prices) else 0,

            "maximum_price": round(
                float(prices.max()), 2
            ) if len(prices) else 0,

            "price_std": round(
                float(prices.std()), 2
            ) if len(prices) > 1 else 0,

            "average_rating": round(
                float(ratings.mean()), 2
            ) if len(ratings) else 0,

            "median_rating": round(
                float(ratings.median()), 2
            ) if len(ratings) else 0,

            "outlier_count": int(len(outliers)),
            "duplicate_count": duplicate_rows,
            "columns": df.columns.tolist(),
            "missing_values": missing_by_column,
            "data_quality": data_quality
        }

        # ---------------------------------
        # SCATTER PLOT DATA
        # ---------------------------------

        scatter_data = []

        for price, rating in zip(
            numeric_prices(df),
            numeric_ratings(df)
        ):
            if pd.notna(price) and pd.notna(rating):
                scatter_data.append({
                    "price": float(price),
                    "rating": float(rating)
                })

        # ---------------------------------
        # FINAL ANALYTICS RESPONSE
        # ---------------------------------

        return jsonify({
            "success": True,
            "statistics": statistics,

            "columns": df.columns.tolist(),

            "missing_values": missing_values,
            "missing_by_column": missing_by_column,

            "duplicate_rows": duplicate_rows,

            "outlier_count": int(len(outliers)),

            "outlier_lower_limit": round(
                lower_limit, 2
            ),

            "outlier_upper_limit": round(
                upper_limit, 2
            ),

            "price_labels": price_labels,
            "price_distribution": price_distribution,

            "rating_labels": rating_labels,
            "rating_distribution": rating_distribution,

            "availability": availability_data,

            "scatter": scatter_data
        })

    except Exception as error:
        app.logger.exception("Analytics API error")

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# =====================================
# RUN APPLICATION
# =====================================

if __name__ == "__main__":

    print("================================")
    print("WEB SCRAPING INSIGHTS")
    print("================================")

    print("Dataset location:", get_csv_file())
    print("Dataset exists:", os.path.exists(get_csv_file()))

    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False
    )
