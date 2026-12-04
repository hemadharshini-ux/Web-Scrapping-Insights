# 📚 BookInsights – Web Scraping & Insights Dashboard

## 📌 About the Project

BookInsights is a web-based data collection and visualization project developed using Python and Flask. It uses web scraping techniques to collect book information from the Books to Scrape website and transforms the collected data into meaningful insights through an interactive dashboard.

The project helps users explore book details, analyze pricing and ratings, check availability, and understand data patterns through visualizations.

## ✨ Features

- **Dashboard Overview** – Displays total books, average price, average rating, and available books.
- **Web Scraping** – Automatically collects book information from the website.
- **Collected Data** – Displays book titles, prices, ratings, availability, and URLs.
- **Search Books** – Search for books using their titles.
- **Export CSV** – Download the collected book dataset.
- **Data Analytics** – Analyze price distribution, rating distribution, and book availability.
- **Data Visualization** – Interactive charts using Chart.js.
- **Insights** – Generates useful summaries from the collected dataset.

## 🛠️ Technologies Used

| Technology    | Purpose                      |
| ------------- | ---------------------------- |
| Python        | Backend programming          |
| Flask         | Web application framework    |
| BeautifulSoup | Web scraping                 |
| Pandas        | Data processing and analysis |
| HTML          | Webpage structure            |
| CSS           | Dashboard styling            |
| JavaScript    | Interactive functionality    |
| Chart.js      | Data visualization           |

## 📂 Project Structure

```text
Web-Scraping-Insights/
│
├── app.py
├── scraper.py
├── requirements.txt
│
├── data/
│   └── books_data.csv
│
├── templates/
│   ├── base.html
│   ├── index.html
│   ├── scraper.html
│   ├── collected_data.html
│   ├── analytics.html
│   └── insights.html
│
└── static/
    ├── style.css
    └── script.js
```

## ⚙️ Installation and Setup

**1. Clone the repository**

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

**2. Navigate to the project folder**

```bash
cd Web-Scraping-Insights
```

**3. Install the required libraries**

```bash
pip install -r requirements.txt
```

**4. Run the application**

```bash
py app.py
```

**5. Open in your browser**

```text
http://127.0.0.1:5000/
```

## 🎯 Project Objective

The objective of BookInsights is to understand web scraping, automate data collection, perform data analysis, and present useful information through an interactive web dashboard.

## 👩‍💻 Developed By

**Hemadharshini A**

