# SpendSense — Smart Expense Tracker & Insights

A clean, browser-based expense tracker built with **HTML, CSS, and vanilla JavaScript**.  
SpendSense helps you record daily expenses, set a monthly budget, and understand spending patterns through a simple analytics dashboard.

Built as a portfolio project that reflects my background in **data analytics** and my work as a **Software Intern at Siasys**.

## Why this project
I wanted to build something practical that combines two things I enjoy:
- **Software development:** building a usable, responsive product with clean UI and real features.
- **Data analytics:** turning raw expense data into useful insights (category breakdowns, monthly trends, budget pace).

## Features
- **Add / edit / delete expenses** (full CRUD)
- **Monthly budget tracking** with progress bar and remaining balance
- **Analytics dashboard**
  - Total spent (all-time)
  - This month’s spending
  - Average spend per day (this month)
  - Top spending category
- **Charts (Chart.js)**
  - Spending by category (doughnut chart)
  - Monthly spending trend (last 6 months)
- **Quick insights** (top category share, biggest expense, budget pace)
- **Search, filter & sort**
  - Search by description/notes/category/payment
  - Filter by month and category
  - Sort by newest/oldest/amount
- **CSV export & import** (easy data backup and portability)
- **Local persistence** using `localStorage` (no backend needed)
- **Responsive UI** for desktop, tablet, and mobile

## Tech stack
- **HTML5** — structure and semantic layout
- **CSS3** — custom responsive styling (no framework)
- **JavaScript (Vanilla)** — app logic, DOM rendering, storage, CSV handling
- **Chart.js** — charts for category and trend visualization
- **localStorage** — client-side data persistence

## Project structure
```text
expense-tracker/
├── index.html    # App layout and UI structure
├── styles.css    # Styling and responsive design
├── app.js        # App logic (CRUD, charts, filters, CSV, insights)
└── README.md     # Project documentation
```

## Getting started
No installation or build step required.

1. Download/clone this repository.
2. Open `index.html` in your browser.

That’s it — the app runs locally.

> Tip: Use the **“Load sample data”** button to quickly see the dashboard with demo transactions.

## How to use
1. **Set a monthly budget** from the sidebar (click the budget amount).
2. **Add an expense** using the form (description, amount, date, category, payment method).
3. **Review insights & charts** to understand where your money goes.
4. **Filter/search** transactions to find specific records.
5. **Export CSV** for backup, or **Import CSV** to restore/add data.

## CSV format
When exporting, SpendSense generates a CSV with these columns:

`Date, Description, Category, Payment Method, Amount (INR), Notes`

You can also import a CSV with the same structure (the importer also supports common header variations).

## What I practiced in this project
- Building a complete front-end app without frameworks
- Managing UI state and rendering dynamic data
- Implementing CRUD with persistent local storage
- Turning transactional data into analytics/insights
- Working with charts and user-friendly data visualization
- Handling CSV export/import and basic input validation

## Future improvements
- Dark mode
- Custom categories
- Recurring expenses
- Monthly comparison (this month vs last month)
- Backend sync (auth + database) for multi-device use

## Author
**Mitali**  
Software Intern @ Siasys | Data Analytics background

---
If you found this useful, feel free to star the repo.
