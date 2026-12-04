
import requests
import pandas as pd
import os
import time

from bs4 import BeautifulSoup
from urllib.parse import urljoin


# WEBSITE URL

BASE_URL = "https://books.toscrape.com/"

# CSV FILE LOCATION

DATA_FOLDER = "data"
CSV_FILE = os.path.join(DATA_FOLDER, "books_data.csv")


# RATING CONVERSION

RATING_MAP = {
    "One": 1,
    "Two": 2,
    "Three": 3,
    "Four": 4,
    "Five": 5
}


# SCRAPE BOOK DATA

def scrape_books():

    print("\nStarting Web Scraping...")
    print("Website:", BASE_URL)

    os.makedirs(DATA_FOLDER, exist_ok=True)

    all_books = []

    current_url = BASE_URL

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"
    }

    page_number = 1

    try:

        while current_url:

            print(f"Scraping page {page_number}...")

            response = requests.get(
                current_url,
                headers=headers,
                timeout=20
            )

            response.raise_for_status()

            soup = BeautifulSoup(
                response.text,
                "html.parser"
            )

            books = soup.select("article.product_pod")

            if not books:
                print("No books found on this page.")
                break

            for book in books:

                # BOOK TITLE

                title = book.h3.a.get("title", "").strip()

                # BOOK PRICE

                price_element = book.select_one(".price_color")

                price = 0.0

                if price_element:

                    price_text = price_element.text.strip()

                    price = float(
                        price_text.replace("£", "").replace("Â", "")
                    )

                # BOOK RATING

                rating_element = book.select_one(".star-rating")

                rating = 0

                if rating_element:

                    rating_class = rating_element.get("class", [])

                    for value in rating_class:

                        if value in RATING_MAP:

                            rating = RATING_MAP[value]
                            break

                # AVAILABILITY

                availability_element = book.select_one(
                    ".availability"
                )

                availability = ""

                if availability_element:

                    availability = " ".join(
                        availability_element.stripped_strings
                    )

                # BOOK URL

                book_link = book.h3.a.get("href", "")

                book_url = urljoin(
                    current_url,
                    book_link
                )

                # STORE BOOK DETAILS

                all_books.append({

                    "Book_Title": title,

                    "Price": price,

                    "Rating": rating,

                    "Availability": availability,

                    "Book_URL": book_url

                })

            # NEXT PAGE

            next_page = soup.select_one(
                "li.next a"
            )

            if next_page:

                next_link = next_page.get("href")

                current_url = urljoin(
                    current_url,
                    next_link
                )

                page_number += 1

                time.sleep(0.3)

            else:

                current_url = None


        # SAVE DATA INTO CSV

        if all_books:

            df = pd.DataFrame(all_books)

            df.to_csv(
                CSV_FILE,
                index=False,
                encoding="utf-8-sig"
            )

            print("\nScraping Completed Successfully!")

            print("Total Books Collected:", len(df))

            print("CSV File Saved:", CSV_FILE)

            return df

        else:

            print("No book data collected.")

            return pd.DataFrame()


    except requests.exceptions.RequestException as error:

        print("Website connection error:", error)

        return pd.DataFrame()

    except Exception as error:

        print("Scraping error:", error)

        return pd.DataFrame()


# RUN SCRAPER DIRECTLY

if __name__ == "__main__":

    data = scrape_books()

    if not data.empty:

        print("\nFirst 5 Book Records:")

        print(data.head().to_string(index=False))
